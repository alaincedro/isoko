import { windowCond } from '@/lib/onlineWindow';
import { payNowOn } from '@/lib/foodOrders';
import { FOOD, protectMode } from '@/lib/config';
import { getFavIds } from '@/lib/queries';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { ListingCard } from '@/components/ListingCard';
import { ProductCard, cardBiz, sectorTint } from '@/components/ProductCard';
import { allCats, catIcon, catLabel, hasTool, loadCatalog, spaceOf } from '@/lib/catalog';
import { MenuOrder } from '@/components/MenuOrder';
import { deliversTo, foodOf, hoursLabel, openState } from '@/lib/food';
import { productPhotos } from '@/lib/business';
import { rwf } from '@/lib/util';
import { getUser } from '@/lib/session';
import { liveCond } from '@/lib/listings';
import { initials } from '@/lib/business';

export const dynamic = 'force-dynamic';
type SP = { cat?: string; order?: string; add?: string };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [b] = await db.select({ name: schema.businesses.name, about: schema.businesses.about }).from(schema.businesses).where(eq(schema.businesses.slug, slug)).limit(1);
  return b ? { title: `${b.name} on IsokoX`, description: b.about.slice(0, 160) } : {};
}

export default async function Storefront({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  await loadCatalog();
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const B = schema.businesses, P = schema.products;
  const b = await db.query.businesses.findFirst({ where: eq(B.slug, slug), with: { owner: { columns: { suspended: true } } } });
  const user = await getUser();
  const isOwner = !!user && user.id === b?.ownerId;
  if (!b || ((b.status !== 'APPROVED' || b.owner?.suspended) && !isOwner && user?.role !== 'STAFF')) notFound();
  const isPublic = b.status === 'APPROVED';
  if (isPublic && !isOwner) await db.update(B).set({ views: sql`${B.views} + 1` }).where(eq(B.id, b.id));

  const favs = await getFavIds(user?.role === 'STAFF' ? null : user?.id);
  const all = await db.select().from(P).where(and(eq(P.businessId, b.id), eq(P.status, 'LIVE'), windowCond(P.onlineFrom, P.onlineUntil)));
  // This store's sub-categories, in the site's category order (a business can list in any category).
  const catCounts = allCats().flatMap((c) => c.subs.filter((s) => s.active).map((s) => s.name)).filter((n, i, a) => a.indexOf(n) === i).map((c) => [c, all.filter((p) => p.category === c).length] as const).filter(([, n]) => n > 0);
  const shown = await db.select().from(P).where(and(eq(P.businessId, b.id), eq(P.status, 'LIVE'), windowCond(P.onlineFrom, P.onlineUntil), sp.cat ? eq(P.category, sp.cat) : undefined, undefined)).orderBy(desc(P.featured), desc(P.views));
  const listings = b.ownerId ? await db.query.listings.findMany({ where: and(liveCond(), eq(schema.listings.ownerId, b.ownerId)), with: { photos: { limit: 1 } }, limit: 8 }) : [];
  // Restaurants (menu tool): a menu with a basket instead of the product grid.
  const menu = hasTool(b.sector, 'menu');
  const food = menu ? foodOf(b) : null, openNow = food ? openState(food) : null;
  const menuSections = menu ? catCounts.map(([c]) => c) : [];
  const menuItems = menu ? all.sort((x, y) => Number(y.featured) - Number(x.featured) || x.title.localeCompare(y.title)).map((p) => ({ ref: p.ref, title: p.title, desc: p.description, price: p.price, photo: productPhotos(p)[0] ?? null, soldOut: p.stock === 'out_of_stock', section: p.category })) : [];
  const noun = b.businessType === 'cooperative' ? 'cooperative' : b.businessType === 'sole' ? 'business' : 'company';
  const href = (over: Partial<SP>) => { const q = new URLSearchParams(Object.entries({ ...sp, ...over }).filter(([, v]) => v) as [string, string][]); const s = q.toString(); return `/b/${b.slug}${s ? '?' + s : ''}#products`; };
  const chip = (on: boolean) => 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold min-h-[40px] no-underline whitespace-nowrap ' + (on ? 'bg-ink text-white' : 'border border-line hover:border-ink');

  return (
    <Shell staffView active="Businesses" space={spaceOf(b.sector)}><main>
      {!isPublic && <div className="bg-[#FFF1D6] text-[#5C3A00] text-sm text-center px-5 py-3">Preview. This page is not public yet: {b.status === 'PENDING' ? 'your application is under review.' : 'see My business for what is needed.'}</div>}
      <div className="max-w-[1280px] mx-auto md:px-10 md:pt-6">
        <div className="relative h-[160px] md:h-[260px] md:rounded-3xl overflow-hidden" style={{ background: `linear-gradient(120deg, ${sectorTint(b.sector)}, #fff)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {b.coverUrl ? <img src={b.coverUrl} alt="" className="w-full h-full object-cover" /> : <Icon name={catIcon(b.sector)} size={180} sw={0.6} className="absolute right-8 -bottom-6 opacity-[0.12]" />}
        </div>
      </div>
      <section className="max-w-[1280px] mx-auto px-5 md:px-10">
        <div className="flex flex-wrap items-start gap-x-5 gap-y-3 md:px-8">
          <div className="w-24 h-24 md:w-28 md:h-28 -mt-12 md:-mt-14 relative z-10 rounded-2xl bg-white border-4 border-white shadow-card overflow-hidden grid place-items-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {b.logoUrl ? <img src={b.logoUrl} alt={`${b.name} logo`} className="w-full h-full object-cover" /> : <span className="text-3xl font-bold text-ink/70">{initials(b.name)}</span>}
          </div>
          <div className="flex-1 min-w-[240px] pt-3">
            <h1 className="text-[28px] md:text-[34px] font-bold tracking-tight leading-tight">{b.name}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-1.5 text-[15px] text-[#484848]">
              {b.verified && <span className="chip chip-live inline-flex items-center gap-1"><Icon name="shield" size={13} sw={2.4} />Verified business</span>}
              {b.plan === 'pro' && <span className="chip chip-brand">Pro seller</span>}
              <span>{catLabel(b.sector)}</span><span aria-hidden>·</span><span>{b.district}</span><span aria-hidden>·</span><span>On IsokoX since {b.createdAt.getFullYear()}</span>
            </div>
          </div>
          {/* Hotels while bookings are paid on IsokoX: guests pick a room and book or message about it (Booking.com
              shows a property's phone only after booking). Direct Call / WhatsApp would bypass the protection. */}
          {isPublic && hasTool(b.sector, 'stays') && protectMode() === 'live' ? <div className="flex flex-col gap-1.5 pt-3 w-full sm:w-auto sm:items-end">
            <div className="flex gap-2 w-full sm:w-auto"><a href="#products" className="btn btn-primary flex-1 sm:flex-none"><Icon name="bed" size={18} stroke="#fff" sw={2} />See rooms and book</a>
              {isOwner && <Link href="/account?tab=business" className="btn btn-soft">Manage</Link>}</div>
            <span className="text-xs text-mute">Questions? Use &ldquo;Message the hotel&rdquo; on any room. Contact details show once you&apos;ve booked.</span>
          </div> : isPublic && <div className="flex gap-2 pt-3 w-full sm:w-auto">
            <a href={`/api/contact/business/${b.slug}?type=call`} className="btn btn-primary flex-1 sm:flex-none"><Icon name="phone" size={18} stroke="#fff" sw={2} />Call</a>
            <a href={`/api/contact/business/${b.slug}?type=whatsapp`} className="btn btn-outline flex-1 sm:flex-none"><Icon name="chat" size={18} sw={2} />WhatsApp</a>
            {isOwner && <Link href="/account?tab=business" className="btn btn-soft">Manage</Link>}
          </div>}
        </div>

        {menu ? (
          <MenuOrder payNow={payNowOn(b) && user?.role !== 'STAFF'} loggedIn={!!user} phone={user?.phone ?? ''} acceptMinutes={FOOD.acceptMinutes} slug={b.slug} name={b.name} items={menuItems} sections={menuSections} s={{ pickup: food!.pickup, delivery: food!.delivery && food!.districts.length > 0, districts: food!.districts, fee: food!.fee, mins: food!.mins, minOrder: food!.minOrder }}
            open={isPublic && openNow!.open} openLabel={isPublic ? openNow!.label : 'Ordering opens when your page is public'} notice={sp.order} add={sp.add}>
            <div className="card p-6"><h2 className="text-lg font-semibold mb-3">Ordering</h2>
              <ul className="flex flex-col gap-2.5 text-sm">
                <li className="flex gap-3"><Icon name="clock" size={18} className="shrink-0 mt-0.5" />{hoursLabel(food!)}</li>
                {food!.pickup && <li className="flex gap-3"><Icon name="shop" size={18} className="shrink-0 mt-0.5" />Pickup{b.address ? ` at ${b.address}` : ''}</li>}
                {deliversTo(food!) && <li className="flex gap-3"><Icon name="pin" size={18} className="shrink-0 mt-0.5" />Delivers to {food!.districts.join(', ')}{food!.fee ? ` · ${rwf(food!.fee)}` : ''}{food!.mins ? ` · about ${food!.mins} min` : ''}</li>}
                {food!.minOrder ? <li className="flex gap-3"><Icon name="wallet" size={18} className="shrink-0 mt-0.5" />Minimum order {rwf(food!.minOrder)}</li> : null}
              </ul></div>

            <div className="card p-6"><h2 className="text-lg font-semibold mb-2">About</h2><p className="text-[15px] leading-relaxed text-[#484848] whitespace-pre-line">{b.about || 'No description yet.'}</p>
              <dl className="mt-5 flex flex-col gap-3 text-sm">
                {b.address && <div className="flex gap-3"><Icon name="pin" size={18} className="shrink-0 mt-0.5" /><dd>{b.address}, {b.district}</dd></div>}
                {b.hours && <div className="flex gap-3"><Icon name="clock" size={18} className="shrink-0 mt-0.5" /><dd>{b.hours}</dd></div>}
              </dl></div>
            {b.verified && <div className="card p-6 flex gap-4"><Icon name="shield" size={28} sw={1.5} className="shrink-0 text-[#0B5D33]" /><div className="text-sm leading-relaxed"><div className="font-semibold text-[15px] mb-1">Registration checked by IsokoX</div>Our team checked this {noun}&apos;s registration documents and confirmed its phone number{b.reviewedAt ? ` (${b.reviewedAt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })})` : ''}. IsokoX does not hold payments: agree the price and delivery directly, and pay on delivery where possible.</div></div>}
          </MenuOrder>
        ) : (
        <div className="grid lg:grid-cols-[1fr_320px] gap-10 mt-10">
          <div id="products" className="min-w-0 scroll-mt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><h2 className="text-[22px] font-semibold tracking-tight">Products and services <span className="text-mute font-normal">({all.length})</span></h2>
              <form action="/search" className="flex gap-2 flex-1 sm:flex-none"><input type="hidden" name="store" value={b.slug} />
                <div className="flex items-center gap-2 border border-line rounded-full px-4 min-h-[44px] flex-1 sm:w-[260px] focus-within:ring-2 focus-within:ring-ink"><Icon name="search" size={16} sw={2} /><input name="q" placeholder={`Search ${b.name}`} aria-label="Search this store" className="w-full outline-none text-sm bg-transparent" /></div>
                <button className="sr-only">Search</button></form></div>
            {catCounts.length > 1 && <div className="flex gap-2 overflow-x-auto pb-1 mb-6 -mx-5 px-5 md:mx-0 md:px-0"><Link href={href({ cat: undefined })} className={chip(!sp.cat)}>All</Link>{catCounts.map(([c, n]) => <Link key={c} href={href({ cat: c })} className={chip(sp.cat === c)}>{c} <span className="opacity-60">{n}</span></Link>)}</div>}
            {shown.length === 0 ? <div className="card p-12 text-center text-mute">{all.length ? 'No products in this category.' : isOwner ? <>You have no products yet. <Link href="/account/business/products/new" className="font-semibold underline text-ink">Add your first product</Link></> : 'No products listed yet.'}</div>
              : <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-4 gap-y-7">{shown.map((p) => <ProductCard key={p.id} p={p} biz={cardBiz(b)} fav={favs.has(p.id)} />)}</div>}
            {listings.length > 0 && <div className="mt-14"><h2 className="text-[22px] font-semibold tracking-tight mb-1">Verified listings from {b.name}</h2><p className="text-sm text-mute mb-5">Properties and vehicles our team has visited.</p>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-6">{listings.map((l) => <ListingCard key={l.id} l={l} fav={favs.has(l.id)} />)}</div></div>}
          </div>

          <div className="flex flex-col gap-4 lg:sticky lg:top-4 self-start w-full">
            <div className="card p-6"><h2 className="text-lg font-semibold mb-2">About</h2><p className="text-[15px] leading-relaxed text-[#484848] whitespace-pre-line">{b.about || 'No description yet.'}</p>
              <dl className="mt-5 flex flex-col gap-3 text-sm">
                {b.address && <div className="flex gap-3"><Icon name="pin" size={18} className="shrink-0 mt-0.5" /><dd>{b.address}, {b.district}</dd></div>}
                {b.hours && <div className="flex gap-3"><Icon name="clock" size={18} className="shrink-0 mt-0.5" /><dd>{b.hours}</dd></div>}
              </dl></div>
            {b.verified && <div className="card p-6 flex gap-4"><Icon name="shield" size={28} sw={1.5} className="shrink-0 text-[#0B5D33]" /><div className="text-sm leading-relaxed"><div className="font-semibold text-[15px] mb-1">Registration checked by IsokoX</div>Our team checked this {noun}&apos;s registration documents and confirmed its phone number{b.reviewedAt ? ` (${b.reviewedAt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })})` : ''}. IsokoX does not hold payments: agree the price and delivery directly, and pay on delivery where possible.</div></div>}
          </div>
        </div>
        )}
      </section>
    </main></Shell>
  );
}
