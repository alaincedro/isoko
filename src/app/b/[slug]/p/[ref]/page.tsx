import Link from 'next/link';
import FavoriteButton from '@/components/FavoriteButton';
import { Crumbs } from '@/components/Crumbs';
import { guardOf, unlocked } from '@/lib/messages';
import { getFavIds } from '@/lib/queries';
import { notFound } from 'next/navigation';
import { and, desc, eq, ne, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { ProductCard, ProductThumb, cardBiz, moqLabel } from '@/components/ProductCard';
import { thumbUrl } from '@/components/ListingCard';
import { getUser } from '@/lib/session';
import { initials, liveProductCond, productPhotos, productSpecs } from '@/lib/business';
import { TrackView } from '@/components/RecentlyViewed';
import { STOCK_LABEL } from '@/lib/config';
import { catLabel, hasTool, loadCatalog, spaceOf } from '@/lib/catalog';
import { foodOf, openState } from '@/lib/food';
import { isNightlyStay } from '@/lib/stays';
import { inWindow } from '@/lib/onlineWindow';
import { StayAvailability, StayMobileBar, StayQuote, StayRatingLine, StayReviews, bookingOffer, loadStay, stayContactQs } from '@/components/StayDetails';
import { parseJson, rwf, unitLabel } from '@/lib/util';
import { OfferBox } from '@/components/OfferBox';
import { CompareButton } from '@/components/CompareButton';
import { SellerStats } from '@/components/SellerStats';
import { AuctionHistory, AuctionMobileBar, AuctionPanel, loadAuctionView } from '@/components/AuctionPanel';

export const dynamic = 'force-dynamic';
const COND: Record<string, string> = { new: 'New', used: 'Used', refurbished: 'Refurbished' };

export async function generateMetadata({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const p = await db.query.products.findFirst({ where: eq(schema.products.ref, ref), with: { business: { columns: { name: true } } } });
  return p ? { title: `${p.title} · ${p.business.name} on IsokoX`, description: p.description.slice(0, 160) } : {};
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string; ref: string }>; searchParams: Promise<{ i?: string; checkin?: string; checkout?: string; guests?: string; auction?: string }> }) {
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
  const tiers = p.price != null ? parseJson<number[][]>(p.tiers, []).filter((t) => t.length === 2) : [];
  const more = await db.select().from(P).where(and(eq(P.businessId, b.id), liveProductCond(), ne(P.id, p.id))).orderBy(desc(P.featured), desc(P.views)).limit(8);
  const similar = await db.query.products.findMany({ where: and(liveProductCond(), eq(P.category, p.category), ne(P.businessId, b.id)), with: { business: true }, orderBy: desc(P.views), limit: 4 });
  const stay = isNightlyStay(p.sector, p.priceUnit) ? await loadStay({ kind: 'product', id: p.id }, { price: p.price, unit: p.priceUnit, maxGuests: p.maxGuests, minNights: p.minNights }, sp) : null;
  const offer = stay && isPublic ? await bookingOffer('product', p.ref, stay, user?.id) : null;
  const auction = stay ? null : await loadAuctionView('product', p.id);
  const menuOpen = hasTool(b.sector, 'menu') ? openState(foodOf(b)) : null; // restaurants: order from the menu
  const tabOf = stay ? 'stays' : spaceOf(p.sector);
  const favs = user && user.role !== 'STAFF' && !isOwner ? await getFavIds(user.id) : null;
  // Hotel rooms booked through IsokoX and auctions: questions go through IsokoX Messages until the deal is paid.
  const guard = isPublic && b.ownerId ? await guardOf({ kind: 'product', id: p.id }) : null;
  const viaMessages = !!guard && !!b.ownerId && !(user && (await unlocked({ kind: 'product', id: p.id }, user.id, b.ownerId)));
  const askHref = `/messages/new?kind=product&id=${p.id}${stay ? stayContactQs(stay) : ''}`;
  const contact = (t: string) => `/api/contact/business/${b.slug}?type=${t}&p=${p.ref}${stay ? stayContactQs(stay) : ''}`;

  return (
    <Shell staffView active="Businesses" space={tabOf}>
      <main className="max-w-[1180px] mx-auto px-5 md:px-10 pt-4 pb-12">
        <Crumbs space={tabOf} items={[[catLabel(p.sector), `/search?space=${tabOf ?? ''}&category=${p.sector}`], [p.category, `/search?space=${tabOf ?? ''}&category=${p.sector}&sub=${encodeURIComponent(p.category)}`], [b.name, `/b/${b.slug}`]]} />
        {!isPublic && <div className="mb-4 note note-warning">{p.status === 'REMOVED' ? `Removed by IsokoX staff: ${p.removedReason ?? ''}` : p.status === 'HIDDEN' ? 'Hidden. Buyers cannot see this product.' : 'Your business page is not public yet.'} {isOwner && <Link href={`/account/business/products/${p.ref}`} className="underline font-semibold">Edit product</Link>}</div>}

        <div className="grid md:grid-cols-[1.1fr_1fr] gap-8 lg:gap-12 mt-2">
          <div>
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-surface-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photos[at] ? <a href={photos[at]} target="_blank" rel="noopener" aria-label="Open the full photo"><img src={photos[at]} alt={p.title} className="w-full h-full object-cover" /></a> : <ProductThumb p={p} size={110} />}
              {photos.length > 1 && <span className="absolute right-3 bottom-3 rounded-full bg-ink/75 text-white text-xs font-semibold px-2.5 py-1">{at + 1} / {photos.length}</span>}</div>
            {photos.length > 1 && <div className="flex gap-2 mt-3 overflow-x-auto">{photos.map((u, i) => (
              <Link key={u} href={`?i=${i}`} scroll={false} aria-label={`Photo ${i + 1}`} className={'w-[72px] h-[72px] shrink-0 rounded-xl overflow-hidden border-2 ' + (i === at ? 'border-ink' : 'border-transparent')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}<img src={u + (u.startsWith('/api/img/') ? '?s=sm' : '')} alt="" className="w-full h-full object-cover" /></Link>))}</div>}
          </div>

          <div className="flex flex-col gap-5">
            <div><div className="text-sm text-mute">{p.category}{p.brand ? ` · ${p.brand}` : ''}</div>
              <div className="flex flex-col items-start gap-3"><h1 className="text-[26px] md:text-[30px] font-semibold tracking-tight leading-tight mt-1">{p.title}</h1>
                {user?.role !== 'STAFF' && !isOwner && <div className="flex items-center gap-1 shrink-0"><CompareButton item={`product:${p.ref}`} /><span className="text-sm font-semibold hidden sm:inline ml-2">Save</span><FavoriteButton id={p.id} kind="product" initial={!!favs?.has(p.id)} /></div>}</div>{stay && <div className="text-body mt-1.5"><StayRatingLine kind="product" id={p.id} /></div>}</div>
            {auction ? <div className="pb-5 border-b border-line"><AuctionPanel a={auction} user={user} back={`/b/${b.slug}/p/${p.ref}`} notice={sp.auction === 'bin-gone' ? 'Buy It Now just closed: someone bid first. You can still bid.' : undefined} /></div>
              : stay ? <div className="pb-5 border-b border-line"><StayQuote s={stay} action={`/b/${b.slug}/p/${p.ref}`} offer={offer} /></div> : <>
            <div className="pb-5 border-b border-line"><span className="text-[30px] font-bold tracking-tight">{rwf(p.price)}</span> {p.price != null && <span className="text-base text-ink-soft">{unitLabel(p.priceUnit)}</span>}
              <div className="flex flex-wrap gap-2 mt-3">{p.priceUnit === 'service' && p.stock !== 'out_of_stock' ? <span className="chip chip-info">Service</span> : <span className={'chip ' + (p.stock === 'out_of_stock' ? 'chip-danger' : p.stock === 'made_to_order' ? 'chip-warning' : 'chip-success')}>{STOCK_LABEL[p.stock]}</span>}{moq && <span className="chip chip-neutral">{moq}</span>}<span className="chip chip-neutral">Ref {p.ref}</span></div>
              {tiers.length > 0 && <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] rounded-xl border border-line overflow-hidden">{[[p.minOrder && p.minOrder > 1 ? p.minOrder : 1, p.price], ...tiers].map(([q, pr], i, all) => (
                <div key={q} className={'px-4 py-3 ' + (i ? 'border-l border-line' : 'bg-surface-muted')}><div className="text-subhead font-bold">{rwf(pr)}</div><div className="text-xs text-mute">{all[i + 1] ? `${q}–${all[i + 1][0]! - 1}` : `${q}+`} {unitLabel(p.priceUnit).replace('/ ', '') || 'units'}</div></div>))}</div>}</div>
            </>}
            {menuOpen && isPublic && user?.role !== 'STAFF' && p.stock !== 'out_of_stock' && p.price ? <div className="flex flex-col gap-1.5">
              <Link href={`/b/${b.slug}?add=${p.ref}#menu`} className="btn btn-primary w-full"><Icon name="plus" size={18} sw={2.4} />Add to your order</Link>
              <span className={'text-sm font-semibold ' + (menuOpen.open ? 'text-success' : 'text-danger')}>{b.name} · {menuOpen.label}</span></div> : null}
            {isPublic && user?.role !== 'STAFF' && !isOwner && viaMessages ? <a href={askHref} className={'btn w-full ' + (auction ? 'btn-outline' : 'btn-primary')}><Icon name="chat" size={18} sw={2} />{guard === 'stay' ? 'Message the hotel' : 'Ask the seller a question'}</a>
              : isPublic && user?.role !== 'STAFF' ? <div className="flex flex-col gap-3">
              <a href={contact('whatsapp')} className={'btn flex-1 ' + (auction || menuOpen ? 'btn-outline' : 'btn-primary')}><Icon name="chat" size={18} sw={2} />Message on WhatsApp</a>
              <a href={contact('call')} className="btn btn-outline flex-1"><Icon name="phone" size={18} sw={2} />Call seller</a></div>
              : null}
            {isPublic && user?.role !== 'STAFF' && !isOwner && !auction && !stay && !menuOpen && p.price != null && p.stock !== 'out_of_stock' && <OfferBox kind="product" id={p.id} back={`/b/${b.slug}/p/${p.ref}`} price={p.price} bulk={!!p.minOrder || tiers.length > 0} />}
            <p className="text-sm text-mute -mt-2">{viaMessages ? 'Ask on IsokoX so your booking or purchase stays protected. Contact details unlock once it’s paid.' : stay ? 'Your WhatsApp message includes the room, its reference and your dates.' : 'Your WhatsApp message includes the product and reference, so the seller knows what you are asking about.'}</p>

            <Link href={`/b/${b.slug}`} className="card p-4 flex items-center gap-4 no-underline hover:border-ink transition">
              <div className="w-14 h-14 rounded-xl bg-surface-muted overflow-hidden grid place-items-center shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.logoUrl ? <img src={b.logoUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-bold text-lg text-ink/70">{initials(b.name)}</span>}</div>
              <div className="min-w-0 flex-1"><div className="font-semibold flex items-center gap-1.5">{b.name}{b.verified && <Icon name="shield" size={15} sw={2.2} className="text-success" />}</div>
                <div className="text-sm text-mute">{b.verified ? 'Verified business' : 'Business'} · {b.district}{b.hours ? ` · ${b.hours}` : ''}</div>{b.ownerId && <SellerStats userId={b.ownerId} className="mt-1" />}</div>
              <span className="text-sm font-semibold whitespace-nowrap">Visit store</span></Link>

            {specs.length > 0 && <div><h2 className="text-lg font-semibold mb-2">Details</h2>
              <dl className="border border-line rounded-xl divide-y divide-line">{specs.map(([k, v]) => <div key={k} className="grid grid-cols-[140px_1fr] gap-3 px-4 py-2.5 text-sm"><dt className="text-mute">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></div>}
            {p.description && <div><h2 className="text-lg font-semibold mb-2">Description</h2><p className="text-body leading-relaxed whitespace-pre-line">{p.description}</p></div>}
            {auction && <AuctionHistory a={auction} viewerId={user?.id} />}
          </div>
        </div>

        {auction && isPublic && <AuctionMobileBar a={auction} isSeller={isOwner} staff={user?.role === 'STAFF'} />}
        {stay && isPublic && <><StayAvailability s={stay} place={b.district} /><StayReviews kind="product" id={p.id} viewerId={user?.id} /><div className="h-20 md:hidden" /><StayMobileBar s={stay} href={viaMessages ? askHref : contact('whatsapp')} label="Message hotel" offer={offer} /></>}
        {more.length > 0 && <section className="pt-14"><div className="flex items-baseline justify-between gap-3 mb-5"><h2 className="text-heading font-semibold tracking-tight">More from {b.name}</h2><Link href={`/b/${b.slug}`} className="text-sm font-semibold underline">See all</Link></div>
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-x-4 gap-y-7">{more.map((x) => <ProductCard key={x.id} p={x} biz={cardBiz(b)} fav={!!favs?.has(x.id)} />)}</div></section>}
        {similar.length > 0 && <section className="pt-12"><h2 className="text-heading font-semibold tracking-tight mb-5">Similar from other businesses</h2>
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-x-4 gap-y-7">{similar.map(({ business, ...x }) => <ProductCard key={x.id} p={x} biz={cardBiz(business)} fav={!!favs?.has(x.id)} />)}</div></section>}
      {isPublic && <TrackView item={{ href: `/b/${b.slug}/p/${p.ref}`, title: p.title, img: photos[0] ? thumbUrl(photos[0]) : null, price: rwf(p.price), place: b.district, door: tabOf === 'stays' ? 'stays' : 'market' }} />}
      </main>
    </Shell>
  );
}
