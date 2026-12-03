import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { and, desc, eq, inArray, notInArray } from 'drizzle-orm';
import { Shell } from '@/components/Chrome';
import { CategorySections, HitRow, SpaceSearch } from '@/components/Browse';
import { Icon } from '@/components/Icon';
import { RecentlyViewed } from '@/components/RecentlyViewed';
import { ListingCard } from '@/components/ListingCard';
import { db, schema } from '@/lib/db';
import { getUser } from '@/lib/session';
import { getFavIds } from '@/lib/queries';
import { liveCond, type SearchParams } from '@/lib/listings';
import { loadCatalog, spaceCats } from '@/lib/catalog';
import { SPACES, protectMode } from '@/lib/config';
import { getT } from '@/lib/i18n';

/**
 * Home page, organised like Amazon, eBay and Jiji: a short banner with the promises, popular categories, your rows,
 * deals and auctions, then one section per space (Stays with its dates search, Rent & buy, Shop), then the request
 * banner. The search box is in the header, as on every page. Any search or filter goes to /search.
 */
export const dynamic = 'force-dynamic';
export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = Object.entries(sp).filter(([, v]) => typeof v === 'string' && v) as [string, string][];
  if (params.length) redirect('/search?' + new URLSearchParams(params).toString()); // old links like /?space=stays
  await loadCatalog();
  const { t } = await getT();

  // "Inspired by your browsing" (Amazon): popular live listings in the categories this visitor viewed, minus what they saw.
  const user = await getUser();
  const viewer = user?.id ?? (await cookies()).get('isoko_vid')?.value;
  const seen = viewer ? await db.select({ id: schema.listingViews.listingId, cat: schema.listings.category }).from(schema.listingViews).innerJoin(schema.listings, eq(schema.listings.id, schema.listingViews.listingId)).where(eq(schema.listingViews.viewer, viewer)).orderBy(desc(schema.listingViews.createdAt)).limit(50) : [];
  const cats = [...new Set(seen.map((x) => x.cat))];
  const inspired = cats.length ? await db.query.listings.findMany({ where: and(liveCond(), inArray(schema.listings.category, cats), notInArray(schema.listings.id, seen.map((x) => x.id))), with: { photos: { limit: 1 } }, orderBy: [desc(schema.listings.views)], limit: 8 }) : [];
  const favs = inspired.length ? await getFavIds(user?.id) : new Set<string>();

  const promises: [string, string][] = [['shield', 'Listings and stores checked by our team'], ['chat', 'Deal directly, no commission for buyers'], protectMode() !== 'off' ? ['wallet', 'Payments held until handover'] : ['pin', 'Local help, Monday to Saturday']];
  // Popular categories (eBay): the first ones of each space in admin order, then "All categories".
  const popular = [...spaceCats('stays').slice(0, 1), ...spaceCats('rentbuy').slice(0, 4), ...spaceCats('shop').slice(0, 6)];
  const H2 = 'section-title';
  const wrap = 'max-w-[1440px] mx-auto px-4 md:px-10';

  return (
    <Shell><main>
      {/* Signature band (BRAND.md → colour proportions): deep green carries the brand, mint is the 10% accent. */}
      <section aria-labelledby="hero" className="relative overflow-hidden bg-primary-deep text-white">
        <div aria-hidden="true" className="absolute -right-32 -top-40 w-[560px] h-[560px] rounded-full bg-primary/30 blur-3xl" />
        <div className={wrap + ' relative py-10 md:py-16 flex flex-col gap-6'}>
          <h1 id="hero" className="display max-w-[820px]">Buy, sell and rent <span className="text-primary">across Rwanda.</span></h1>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-body font-medium text-white/90">
            {promises.map(([i, l]) => <li key={l} className="flex items-center gap-2"><Icon name={i} size={18} sw={2} className="text-primary" />{l}</li>)}
          </ul>
        </div>
      </section>

      <section aria-labelledby="popular" className={wrap + ' pt-10'}>
        <div className="flex items-baseline justify-between gap-3 mb-4"><h2 id="popular" className={H2}>Popular categories</h2><Link href="/categories" className="hidden md:inline text-sm font-semibold underline whitespace-nowrap">All categories</Link></div>
        <div className="-mx-4 px-4 md:mx-0 md:px-0 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {popular.map((c) => (
            <Link key={c.slug} href={`/search?space=${c.space}&category=${c.slug}`} className="shrink-0 w-[84px] md:w-[104px] flex flex-col items-center gap-2 rounded-2xl px-2 py-3 no-underline text-center hover:bg-surface-muted transition-colors group">
              <span className="w-14 h-14 rounded-full bg-surface-muted grid place-items-center group-hover:bg-primary-soft group-hover:text-primary-deep transition-colors"><Icon name={c.icon} size={24} /></span>
              <span className="text-small font-medium leading-tight">{c.name}</span>
            </Link>))}
        </div>
      </section>

      <RecentlyViewed />
      {inspired.length > 0 && <section aria-labelledby="inspired" className={wrap + ' pt-10'}>
        <h2 id="inspired" className={H2 + ' mb-4'}>Inspired by your browsing</h2>
        <div className="-mx-4 px-4 md:mx-0 md:px-0 grid grid-flow-col auto-cols-[160px] md:auto-cols-[200px] gap-4 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{inspired.map((x) => <div key={x.id} className="snap-start"><ListingCard l={x} fav={favs.has(x.id)} compact /></div>)}</div>
      </section>}

      <div className={wrap + ' pt-10 flex flex-col gap-14'}>
        <div className="flex flex-col gap-10">
          <HitRow id="deals" title="Deals" icon="zap" sub="Urgent sales and quick deals, for a limited time." href="/search?tag=deals" sp={{ tag: 'deals' }} />
          <HitRow id="ending" title={t('liveAuctions')} icon="gavel" sub={<>Bid now. Closing soonest first, or <Link href="/post?format=auction" className="underline font-medium text-ink">start your own</Link>.</>} href="/search?format=auction&sort=ending" sp={{ format: 'auction', sort: 'ending' }} />
        </div>
        {SPACES.map((s) => (
          <section key={s.key} aria-labelledby={`space-${s.key}`} className="flex flex-col gap-8 border-t border-line pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><h2 id={`space-${s.key}`} className="section-title md:text-title flex items-center gap-3"><Icon name={s.icon} size={28} className="text-primary-deep" />{s.label}</h2><p className="text-body text-mute mt-1">{s.blurb}</p></div>
              <Link href={`/search?space=${s.key}`} className="text-sm font-semibold underline whitespace-nowrap">See everything in {s.label}</Link>
            </div>
            {s.key === 'stays' && <div className="[&>*]:mx-0"><SpaceSearch sp={{}} space="stays" /></div>}
            <CategorySections space={s.key} auctions={false} />
          </section>))}
      </div>

      <section aria-labelledby="request" className={wrap + ' pt-16'}>
        <div className="relative overflow-hidden rounded-3xl bg-ink text-white px-7 py-10 md:px-14 md:py-14 flex flex-wrap items-center justify-between gap-8">
          <div aria-hidden="true" className="absolute -right-24 -top-24 w-[420px] h-[420px] rounded-full bg-primary/25 blur-3xl" />
          <div className="relative flex flex-col gap-3 max-w-[620px]">
            <h2 id="request" className="text-[28px] md:text-[40px] font-bold leading-[1.05]">Can’t find it? <span className="text-white/70">Tell us what you need.</span></h2>
            <p className="text-subhead leading-relaxed text-white/80">A place to stay for a group, a house, a plot, a car or a product in bulk: say where, when and your budget. We search our network and call you back within 24 hours.</p>
          </div>
          <Link href="/request" className="relative btn btn-primary px-8 min-h-[56px] text-base">{t('request')}</Link>
        </div>
      </section>
    </main></Shell>
  );
}
