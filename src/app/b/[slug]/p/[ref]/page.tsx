import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, desc, eq, ne, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { ProductCard, ProductThumb, cardBiz, moqLabel } from '@/components/ProductCard';
import { getUser } from '@/lib/session';
import { initials, liveProductCond, productPhotos, productSpecs } from '@/lib/business';
import { STOCK_LABEL } from '@/lib/config';
import { loadCatalog, spaceOf } from '@/lib/catalog';
import { isNightlyStay } from '@/lib/stays';
import { inWindow } from '@/lib/onlineWindow';
import { StayAvailability, StayMobileBar, StayQuote, StayRatingLine, StayReviews, bookingOffer, loadStay, stayContactQs } from '@/components/StayDetails';
import { rwf, unitLabel } from '@/lib/util';

export const dynamic = 'force-dynamic';
const COND: Record<string, string> = { new: 'New', used: 'Used', refurbished: 'Refurbished' };

export async function generateMetadata({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const p = await db.query.products.findFirst({ where: eq(schema.products.ref, ref), with: { business: { columns: { name: true } } } });
  return p ? { title: `${p.title} · ${p.business.name} on Isoko`, description: p.description.slice(0, 160) } : {};
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string; ref: string }>; searchParams: Promise<{ i?: string; checkin?: string; checkout?: string; guests?: string }> }) {
  await loadCatalog();
  const [{ slug, ref }, sp] = await Promise.all([params, searchParams]);
  const P = schema.products;
  const row = await db.query.products.findFirst({ where: eq(P.ref, ref), with: { business: { with: { owner: { columns: { suspended: true } } } } } });
  const user = await getUser();
  if (!row || row.business.slug !== slug) notFound();
  const { business: b, ...p } = row; // keep the business row (phone, documents) out of child props
  const isOwner = user?.id === b.ownerId;
  const isPublic = p.status === 'LIVE' && inWindow(p) && b.status === 'APPROVED' && !b.owner?.suspended;
  if (!isPublic && !isOwner && user?.role !== 'STAFF') notFound();
  if (isPublic && !isOwner) await db.update(P).set({ views: sql`${P.views} + 1` }).where(eq(P.id, p.id));

  const photos = productPhotos(p); const at = Math.min(Math.max(0, Number(sp.i) || 0), Math.max(0, photos.length - 1));
  const specs: [string, string][] = [...(p.brand ? [['Brand', p.brand] as [string, string]] : []), ...(p.condition ? [['Condition', COND[p.condition] ?? p.condition] as [string, string]] : []), ...productSpecs(p)];
  const moq = moqLabel(p);
  const more = await db.select().from(P).where(and(eq(P.businessId, b.id), liveProductCond(), ne(P.id, p.id))).orderBy(desc(P.featured), desc(P.views)).limit(8);
  const similar = await db.query.products.findMany({ where: and(liveProductCond(), eq(P.category, p.category), ne(P.businessId, b.id)), with: { business: true }, orderBy: desc(P.views), limit: 4 });
  const stay = isNightlyStay(p.sector, p.priceUnit) ? await loadStay({ kind: 'product', id: p.id }, { price: p.price, unit: p.priceUnit, maxGuests: p.maxGuests, minNights: p.minNights }, sp) : null;
  const offer = stay && isPublic ? await bookingOffer('product', p.ref, stay, user?.id) : null;
  const contact = (t: string) => `/api/contact/business/${b.slug}?type=${t}&p=${p.ref}${stay ? stayContactQs(stay) : ''}`;

  return (
    <Shell active="Businesses" space={spaceOf(p.sector)}>
      <main className="max-w-[1180px] mx-auto px-5 md:px-10 pt-4 pb-12">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-mute min-h-[44px]">
          <Link href="/search?seller=business" className="no-underline hover:underline">Products</Link><Icon name="chevR" size={12} sw={2.4} />
          <Link href={`/search?category=${p.sector}&sub=${encodeURIComponent(p.category)}`} className="no-underline hover:underline">{p.category}</Link><Icon name="chevR" size={12} sw={2.4} />
          <Link href={`/b/${b.slug}`} className="no-underline hover:underline text-ink font-medium">{b.name}</Link></nav>
        {!isPublic && <div className="mb-4 rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm">{p.status === 'REMOVED' ? `Removed by Isoko staff: ${p.removedReason ?? ''}` : p.status === 'HIDDEN' ? 'Hidden. Buyers cannot see this product.' : 'Your business page is not public yet.'} {isOwner && <Link href={`/account/business/products/${p.ref}`} className="underline font-semibold">Edit product</Link>}</div>}

        <div className="grid md:grid-cols-[1.1fr_1fr] gap-8 lg:gap-12 mt-2">
          <div>
            <div className="aspect-square rounded-2xl overflow-hidden border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photos[at] ? <img src={photos[at]} alt={p.title} className="w-full h-full object-contain bg-white" /> : <ProductThumb p={p} size={110} />}</div>
            {photos.length > 1 && <div className="flex gap-2 mt-3 overflow-x-auto">{photos.map((u, i) => (
              <Link key={u} href={`?i=${i}`} scroll={false} aria-label={`Photo ${i + 1}`} className={'w-[72px] h-[72px] shrink-0 rounded-xl overflow-hidden border-2 ' + (i === at ? 'border-ink' : 'border-transparent')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}<img src={u + (u.startsWith('/api/img/') ? '?s=sm' : '')} alt="" className="w-full h-full object-cover" /></Link>))}</div>}
          </div>

          <div className="flex flex-col gap-5">
            <div><div className="text-sm text-mute">{p.category}{p.brand ? ` · ${p.brand}` : ''}</div>
              <h1 className="text-[26px] md:text-[30px] font-semibold tracking-tight leading-tight mt-1">{p.title}</h1>{stay && <div className="text-[15px] mt-1.5"><StayRatingLine kind="product" id={p.id} /></div>}</div>
            {stay ? <div className="pb-5 border-b border-line"><StayQuote s={stay} action={`/b/${b.slug}/p/${p.ref}`} offer={offer} /></div> : <>
            <div className="pb-5 border-b border-line"><span className="text-[30px] font-bold tracking-tight">{rwf(p.price)}</span> <span className="text-base text-[#484848]">{unitLabel(p.priceUnit)}</span>
              <div className="flex flex-wrap gap-2 mt-3"><span className={'chip ' + (p.stock === 'out_of_stock' ? 'chip-info' : p.stock === 'made_to_order' ? 'chip-pending' : 'chip-live')}>{STOCK_LABEL[p.stock]}</span>{moq && <span className="chip chip-off">{moq}</span>}<span className="chip chip-off">Ref {p.ref}</span></div></div>
            </>}
            {isPublic ? <div className="flex flex-col sm:flex-row gap-3">
              <a href={contact('whatsapp')} className="btn btn-primary flex-1"><Icon name="chat" size={18} stroke="#fff" sw={2} />Ask on WhatsApp</a>
              <a href={contact('call')} className="btn btn-outline flex-1"><Icon name="phone" size={18} sw={2} />Call seller</a></div>
              : null}
            <p className="text-sm text-mute -mt-2">{stay ? 'Your WhatsApp message includes the room, its reference and your dates.' : 'Your WhatsApp message includes the product and reference, so the seller knows what you are asking about.'}</p>

            <Link href={`/b/${b.slug}`} className="card p-4 flex items-center gap-4 no-underline hover:border-ink transition">
              <div className="w-14 h-14 rounded-xl bg-wash overflow-hidden grid place-items-center shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.logoUrl ? <img src={b.logoUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-bold text-lg text-ink/70">{initials(b.name)}</span>}</div>
              <div className="min-w-0 flex-1"><div className="font-semibold flex items-center gap-1.5">{b.name}{b.verified && <Icon name="shield" size={15} sw={2.2} className="text-[#0B5D33]" />}</div>
                <div className="text-sm text-mute">{b.verified ? 'Verified business' : 'Business'} · {b.district}{b.hours ? ` · ${b.hours}` : ''}</div></div>
              <span className="text-sm font-semibold whitespace-nowrap">Visit store</span></Link>

            {specs.length > 0 && <div><h2 className="text-lg font-semibold mb-2">Details</h2>
              <dl className="border border-line rounded-xl divide-y divide-line">{specs.map(([k, v]) => <div key={k} className="grid grid-cols-[140px_1fr] gap-3 px-4 py-2.5 text-sm"><dt className="text-mute">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></div>}
            {p.description && <div><h2 className="text-lg font-semibold mb-2">Description</h2><p className="text-[15px] leading-relaxed whitespace-pre-line">{p.description}</p></div>}
          </div>
        </div>

        {stay && isPublic && <><StayAvailability s={stay} place={b.district} /><StayReviews kind="product" id={p.id} viewerId={user?.id} /><div className="h-20 md:hidden" /><StayMobileBar s={stay} href={contact('whatsapp')} label="Message hotel" offer={offer} /></>}
        {more.length > 0 && <section className="pt-14"><div className="flex items-baseline justify-between gap-3 mb-5"><h2 className="text-[22px] font-semibold tracking-tight">More from {b.name}</h2><Link href={`/b/${b.slug}`} className="text-sm font-semibold underline">See all</Link></div>
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-x-4 gap-y-7">{more.map((x) => <ProductCard key={x.id} p={x} biz={cardBiz(b)} />)}</div></section>}
        {similar.length > 0 && <section className="pt-12"><h2 className="text-[22px] font-semibold tracking-tight mb-5">Similar from other businesses</h2>
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-x-4 gap-y-7">{similar.map(({ business, ...x }) => <ProductCard key={x.id} p={x} biz={cardBiz(business)} />)}</div></section>}
      </main>
    </Shell>
  );
}
