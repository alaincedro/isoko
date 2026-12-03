import Link from 'next/link';
import { redirect } from 'next/navigation';
import { and, desc, eq, ne } from 'drizzle-orm';
import { Shell } from '@/components/Chrome';
import { HitCard, PER_ROW, ROW_ITEM, SearchPill, hitKey } from '@/components/Browse';
import { Carousel } from '@/components/Carousel';
import { HitThumb, hasPhoto } from '@/components/Landing';
import { Icon } from '@/components/Icon';
import { RecentlyViewed } from '@/components/RecentlyViewed';
import { Photo } from '@/components/ListingCard';
import { db, schema } from '@/lib/db';
import { getUser } from '@/lib/session';
import { getFavIds } from '@/lib/queries';
import { searchAll, type Hit } from '@/lib/search';
import { loadCatalog, spaceCats } from '@/lib/catalog';
import { DESTINATIONS, LISTING_STATUS, SPACES, protectMode, type Space } from '@/lib/config';
import { lastDoor } from '@/lib/space';
import { cardBiz } from '@/components/ProductCard';
import { rwf } from '@/lib/util';

/**
 * Home: a slim hallway (Trade Me). One search box, the two doors (Market and Stays), and a personal strip (recently
 * viewed, saved, your listings). Browsing happens behind the doors, on /market and /stays. The visitor's last door
 * (cookie) is shown first.
 */
export const dynamic = 'force-dynamic';
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const params = Object.entries(sp).filter(([, v]) => typeof v === 'string' && v) as [string, string][];
  // Old links: /?space=stays opens that door; anything else is a search.
  if (params.length === 1 && params[0][0] === 'space') { const d = SPACES.find((s) => s.key === params[0][1]); if (d) redirect(d.href); }
  if (params.length) redirect('/search?' + new URLSearchParams(params).toString());
  await loadCatalog();
  const user = await getUser();
  const last = await lastDoor();
  const doors = [...SPACES].sort((a, b) => Number(b.key === last) - Number(a.key === last));
  const [market, stays] = await Promise.all([searchAll({ space: 'market' }), searchAll({ space: 'stays' })]);
  // Door pictures: up to three items with real photos (looking a few pages deep), else the tinted placeholders.
  const pictures = async (space: Space, first: Awaited<ReturnType<typeof searchAll>>) => {
    const out = first.items.filter(hasPhoto);
    for (let page = 2; out.length < 3 && page <= Math.min(first.pages, 4); page++) out.push(...(await searchAll({ space, page: String(page) })).items.filter(hasPhoto));
    return [...out, ...first.items.filter((h) => !hasPhoto(h))].slice(0, 3);
  };
  const [marketPics, staysPics] = await Promise.all([pictures('market', market), pictures('stays', stays)]);
  const info: Record<Space, { total: number; items: Hit[]; noun: string; links: [string, string][] }> = {
    market: { total: market.total, items: marketPics, noun: 'listings and products', links: spaceCats('market').slice(0, 5).map((c) => [c.name, `/search?space=market&category=${c.slug}`]) },
    stays: { total: stays.total, items: staysPics, noun: 'places to stay', links: DESTINATIONS.slice(0, 4).map((d) => [d.label, `/search?space=stays&dest=${d.key}`]) },
  };

  // Personal strip: saved items and the visitor's own listings (recently viewed is read in the browser).
  const customer = user && user.role !== 'STAFF' ? user : null;
  const [favL, favP, mine, favIds] = customer ? await Promise.all([
    db.query.favorites.findMany({ where: eq(schema.favorites.userId, customer.id), with: { listing: { with: { photos: { limit: 1 } } } }, orderBy: desc(schema.favorites.createdAt), limit: PER_ROW }),
    db.select({ p: schema.products, b: schema.businesses }).from(schema.productFavorites).innerJoin(schema.products, eq(schema.products.id, schema.productFavorites.productId)).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(eq(schema.productFavorites.userId, customer.id)).orderBy(desc(schema.productFavorites.createdAt)).limit(PER_ROW),
    db.query.listings.findMany({ where: and(eq(schema.listings.ownerId, customer.id), ne(schema.listings.status, 'REMOVED')), with: { photos: { limit: 1 } }, orderBy: desc(schema.listings.createdAt), limit: PER_ROW }),
    getFavIds(customer.id),
  ]) : [[], [], [], new Set<string>()];
  const saved: Hit[] = [
    ...favL.filter((f) => f.listing && f.listing.status === 'LIVE').map((f) => ({ kind: 'listing' as const, l: f.listing!, at: 0, boost: 0, price: f.listing!.price })),
    ...favP.filter((r) => r.p.status === 'LIVE').map((r) => ({ kind: 'product' as const, p: r.p, biz: cardBiz(r.b), at: 0, boost: 0, price: r.p.price })),
  ].slice(0, PER_ROW);
  const wrap = 'max-w-[1440px] mx-auto px-4 md:px-10';
  const promises: [string, string][] = [['shield', 'Checked by our team'], ['chat', 'Deal directly, no commission for buyers'], protectMode() !== 'off' ? ['wallet', 'Payments held until handover'] : ['pin', 'Local help, Monday to Saturday']];

  return (
    <Shell search={false} doors={false}><main>
      <section aria-labelledby="hero" className="relative bg-primary-deep text-white">
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none"><div className="absolute -right-32 -top-40 w-[560px] h-[560px] rounded-full bg-primary/30 blur-3xl" /></div>
        <div className={wrap + ' relative py-10 md:py-16 flex flex-col gap-6'}>
          <h1 id="hero" className="display max-w-[900px]">Buy, sell, rent and stay <span className="text-primary">across Rwanda.</span></h1>
          <div className="text-ink max-w-[720px]"><SearchPill sp={{}} /></div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-body font-medium text-white/90">
            {promises.map(([i, l]) => <li key={l} className="flex items-center gap-2"><Icon name={i} size={18} sw={2} className="text-primary" />{l}</li>)}
          </ul>
        </div>
      </section>

      <section aria-label="Market and Stays" className={wrap + ' pt-8 md:pt-10 grid md:grid-cols-2 gap-4 md:gap-6'}>
        {doors.map((d) => { const x = info[d.key]; const thumbs = x.items; return (
          <article key={d.key} className="card p-5 md:p-7 flex flex-col gap-5">
            {thumbs.length > 0 && <div aria-hidden="true" className="grid grid-cols-3 gap-2">{thumbs.map((h) => <span key={hitKey(h)} className="aspect-[4/3] rounded-xl overflow-hidden block"><HitThumb h={h} /></span>)}</div>}
            <div>
              {d.key === last && <div className="eyebrow mb-1.5">Last visited</div>}
              <h2 className="section-title"><Link href={d.href} className="no-underline hover:underline flex items-center gap-2.5"><Icon name={d.icon} size={26} className="text-primary-deep" />{d.label}<Icon name="chevR" size={18} sw={2.4} /></Link></h2>
              <p className="text-body text-ink-soft mt-1">{d.blurb}. <span className="text-mute">{x.total.toLocaleString('en-US')} {x.noun}.</span></p>
            </div>
            <ul aria-label={d.key === 'stays' ? 'Popular destinations' : 'Popular categories'} className="flex flex-wrap gap-2 mt-auto">{x.links.map(([l, h]) => (
              <li key={h}><Link href={h} className="inline-flex items-center rounded-full border border-line px-4 min-h-[40px] text-sm font-medium no-underline hover:border-ink">{l}</Link></li>))}</ul>
          </article>); })}
      </section>

      <div className={wrap + ' pt-12 flex flex-col gap-12'}>
        <RecentlyViewed />
        {saved.length > 0 && <section aria-labelledby="saved">
          <div className="flex items-baseline justify-between gap-3 mb-4 md:pr-[88px]"><h2 id="saved" className="section-title">Saved</h2><Link href="/account?tab=favorites" className="text-sm font-semibold underline whitespace-nowrap min-h-[44px] flex items-center">See all saved</Link></div>
          <Carousel label="Saved">{saved.map((h) => <div key={hitKey(h)} role="listitem" className={ROW_ITEM}><HitCard h={h} favs={favIds} compact /></div>)}</Carousel>
        </section>}
        {mine.length > 0 && <section aria-labelledby="mine">
          <div className="flex items-baseline justify-between gap-3 mb-4 md:pr-[88px]"><h2 id="mine" className="section-title">Your listings</h2><Link href="/account?mode=hosting&tab=listings" className="text-sm font-semibold underline whitespace-nowrap min-h-[44px] flex items-center">Manage your listings</Link></div>
          <Carousel label="Your listings">{mine.map((l) => (
            <div key={l.id} role="listitem" className={ROW_ITEM}>
              <Link href={`/account/listings/${l.ref}`} className="flex flex-col gap-2 no-underline group">
                <span className="aspect-[20/19] rounded-[20px] overflow-hidden block"><Photo l={l} size={40} className="transition duration-300 group-hover:scale-[1.03]" /></span>
                <span className="text-small leading-4 font-semibold line-clamp-2 group-hover:underline">{l.title}</span>
                <span className="flex flex-wrap items-center gap-1.5 text-xs text-mute">{rwf(l.price)}<span className={`chip chip-${LISTING_STATUS[l.status]?.tone ?? 'neutral'}`}>{LISTING_STATUS[l.status]?.label ?? l.status}</span></span>
              </Link></div>))}
          </Carousel>
        </section>}
      </div>
    </main></Shell>
  );
}
