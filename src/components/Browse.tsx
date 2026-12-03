import Link from 'next/link';
import { Icon } from './Icon';
import { ListingCard } from './ListingCard';
import { ProductCard } from './ProductCard';
import { FiltersDialog } from './FiltersDialog';
import { Carousel } from './Carousel';
import { RestaurantCard, restaurantsIn, type Restaurant } from './RestaurantCard';
import { DISTRICTS, MAX_GUESTS, SPACES, type Space } from '@/lib/config';
import { StaySearch } from './StaySearch';
import { parseStay } from '@/lib/stays';
import { ratingsFor, type Rating } from '@/lib/reviews';
import { catBySlug, clientCats, loadCatalog, tabCats } from '@/lib/catalog';
import { LookingFor } from './MegaMenu';
import type { SearchParams } from '@/lib/listings';
import { searchAll, subCounts, type Hit } from '@/lib/search';
import { stripUnderstood } from '@/lib/searchText';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { getFavIds } from '@/lib/queries';

export const qs = (sp: SearchParams, patch: Partial<SearchParams>) => {
  const m = { ...sp, ...patch, page: undefined, ...(patch.page ? { page: patch.page } : {}) } as Record<string, string | undefined>;
  const p = new URLSearchParams();
  Object.entries(m).forEach(([k, v]) => { if (v) p.set(k, v); });
  const s = p.toString();
  return s ? '?' + s : '';
};

/** The search box for the active tab: dates and guests for Stays, "Looking for" + Where for Rent & buy and Shop. */
export function SpaceSearch({ sp, space }: { sp: SearchParams; space: Space }) {
  const inTab = !!sp.category && tabCats(space).some((c) => c.slug === sp.category);
  if (space === 'stays') {
    const keep: Record<string, string> = { space };
    if (inTab) keep.category = sp.category!;
    return <StaySearch districts={DISTRICTS} today={new Date().toISOString().slice(0, 10)} maxGuests={MAX_GUESTS} keep={keep} init={{ district: sp.district, checkin: sp.checkin, checkout: sp.checkout, guests: sp.guests }} />;
  }
  return <SearchPill sp={sp} space={space} />;
}

/** Search box. Without `space` it searches everything (home page, and the header on pages outside a space). */
export function SearchPill({ sp, space }: { sp: SearchParams; space?: Space }) {
  // Keep filters that belong to this tab; drop stay-only fields and a category from another tab.
  const drop = ['q', 'district', 'page', 'space', 'checkin', 'checkout', 'guests'];
  const keep = Object.entries(sp).filter(([k, v]) => v && !drop.includes(k) && !(k === 'category' && (!space || !tabCats(space).some((c) => c.slug === v))));
  return (
    <form action="/search" role="search" className="relative flex items-center rounded-full border border-line shadow-pill p-2 bg-white w-full max-w-[720px] focus-within:ring-2 focus-within:ring-ink">
      {space && <input type="hidden" name="space" value={space} />}
      {keep.map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <LookingFor cats={clientCats(space).map(({ slug, space, name, icon, blurb, subs }) => ({ slug, space, name, icon, blurb, subs }))} defaultQ={sp.q} placeholder={space === 'shop' ? 'Phone, sofa, cement…' : space ? 'House, plot, car…' : 'House, car, phone, sofa…'} />
      <label className="px-5 py-1.5 hidden sm:block"><span className="block text-xs font-semibold">Where</span>
        <select name="district" defaultValue={sp.district || ''} className="text-sm outline-none bg-white text-mute"><option value="">Any district</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></label>
      <button aria-label="Search" className="w-11 h-11 rounded-full bg-brand hover:bg-brand-light transition-colors flex items-center justify-center shrink-0"><Icon name="search" size={18} stroke="#fff" sw={2.4} /></button>
    </form>
  );
}

/** The active tab's categories (listings and business products together), Buy / Rent (Rent & buy only) and Filters. */
export function CategoryBar({ sp, base, space }: { sp: SearchParams; base: string; space: Space }) {
  const cats = [{ slug: '', name: space === 'stays' ? 'All stays' : 'All', icon: 'grid' }, ...tabCats(space)];
  const modes: [string, string][] = [['', 'All'], ['sale', 'Buy'], ['rent', 'Rent']];
  const cat = catBySlug(sp.category);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 px-4 md:px-10 pt-3 border-b border-[#EBEBEB]">
      <div className="flex gap-7 overflow-x-auto min-w-0 flex-1 basis-[420px]">
        {cats.map((c) => { const on = (sp.category || '') === c.slug; return (
          <Link key={c.slug} href={base + qs(sp, { space, category: c.slug || undefined, sub: undefined, beds: c.slug === 'home' ? sp.beds : undefined })} className={'flex flex-col items-center gap-2 pt-2 pb-3 min-h-[44px] no-underline border-b-2 ' + (on ? 'text-ink border-ink' : 'text-mute border-transparent hover:text-ink')}>
            <Icon name={c.icon} size={26} sw={1.6} /><span className="text-xs font-semibold whitespace-nowrap">{c.name}</span></Link>); })}
      </div>
      <div className="flex items-center gap-3">
        {space === 'rentbuy' && <div className="flex border border-line rounded-full p-[3px] mb-3">
          {modes.map(([k, l]) => { const on = (sp.mode || '') === k; return (
            <Link key={k} href={base + qs(sp, { space, mode: k || undefined })} className={'rounded-full px-4 py-2.5 text-sm font-semibold min-h-[40px] flex items-center no-underline ' + (on ? 'bg-ink text-white' : 'text-ink')}>{l}</Link>); })}
        </div>}
        <FiltersDialog sp={{ ...sp, space }} base={base} showBeds={cat ? cat.slug === 'home' : tabCats(space).some((c) => c.slug === 'home')} showCondition={space !== 'stays' && (!cat || cat.condition)} showStock={space !== 'stays'} showFormat={space !== 'stays'} showFood={cat ? cat.tools.includes('menu') : space === 'shop' && tabCats(space).some((c) => c.tools.includes('menu'))} />
      </div>
    </div>
  );
}

/** Sub-category chips under a category (they come from business product categories). */
export async function SubBar({ sp, base }: { sp: SearchParams; base: string }) {
  const subs = await subCounts(sp.category);
  if (subs.length < 2) return null;
  const chip = (on: boolean) => 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold min-h-[40px] no-underline whitespace-nowrap ' + (on ? 'bg-ink text-white' : 'border border-line hover:border-ink');
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 mb-5">
      <Link href={base + qs(sp, { sub: undefined })} className={chip(!sp.sub)}>Everything</Link>
      {subs.map(([c, n]) => <Link key={c} href={base + qs(sp, { sub: c })} className={chip(sp.sub === c)}>{c} <span className="opacity-60">{n}</span></Link>)}
    </div>
  );
}

export async function Results({ sp, base, sortBar = false }: { sp: SearchParams; base: string; sortBar?: boolean }) {
  const [res, user] = await Promise.all([searchAll(sp), getUser()]);
  const [favs, ratings] = await Promise.all([getFavIds(user?.id), hitRatings(res.items)]);
  const tab = SPACES.find((x) => x.key === sp.space);
  const wide = { space: undefined, checkin: undefined, checkout: undefined, guests: undefined };
  if (!res.total) {
    // Nothing in this tab: say how many matches the rest of IsokoX has.
    const elsewhere = tab ? (await searchAll({ ...sp, ...wide, page: undefined })).total : 0;
    return (<>
      {sortBar && sp.space !== 'stays' && <div className="flex flex-col gap-3 mb-5 text-sm"><span className="text-mute">0 results</span><div className="flex"><FormatSwitch sp={sp} base={base} /></div></div>}
      <div className="border border-line rounded-2xl p-8 sm:p-12 text-center">
        <div className="text-lg font-semibold">{tab ? `Nothing in ${tab.label} matches yet` : 'Nothing matches yet'}</div>
        <p className="mt-2 mb-5 text-mute text-[15px]">Try fewer filters, or tell us what you need and we will search our network of owners and businesses.</p>
        <div className="flex gap-3 justify-center flex-wrap">
          {elsewhere > 0 && <Link href={base + qs(sp, wide)} className="btn btn-dark">See {elsewhere} result{elsewhere === 1 ? '' : 's'} across IsokoX</Link>}
          <Link href={base + qs({}, { space: sp.space })} className="btn btn-soft">Clear filters</Link><Link href="/request" className="btn btn-primary">Make a request</Link></div>
      </div></>);
  }
  const store = sp.store ? res.storeName : null;
  const chip = 'inline-flex items-center gap-2 rounded-full bg-wash border border-line px-4 min-h-[40px] text-sm font-semibold no-underline';
  const parts = [res.listings && `${res.listings} listing${res.listings === 1 ? '' : 's'}`, res.products && `${res.products} business product${res.products === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
  return (
    <>
      {res.corrected && <p className="mb-3 text-[15px]">Showing results for <b>&ldquo;{res.corrected}&rdquo;</b>. <span className="text-mute">You typed &ldquo;{sp.q}&rdquo;.</span></p>}
      {res.relaxed && <p role="status" className="mb-3 rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm">No exact match for &ldquo;{sp.q}&rdquo;. Showing items that match some of your words.</p>}
      {(store || (tab && sp.q) || res.understood.district || res.understood.max) && <div className="mb-4 flex flex-wrap gap-2">
        {store && <Link href={base + qs(sp, { store: undefined })} className={chip}>Only {store}<Icon name="x" size={14} sw={2.4} /></Link>}
        {res.understood.district && <Link href={base + qs(sp, { q: stripUnderstood(sp.q ?? '', 'district') || undefined })} className={chip} title="Search every district">In {res.understood.district}<Icon name="x" size={14} sw={2.4} /></Link>}
        {res.understood.max && <Link href={base + qs(sp, { q: stripUnderstood(sp.q ?? '', 'max') || undefined })} className={chip} title="Remove the price limit">Under RWF {res.understood.max.toLocaleString('en-US')}<Icon name="x" size={14} sw={2.4} /></Link>}
        {tab && sp.q && <Link href={base + qs(sp, wide)} className={chip} title="Search all of IsokoX">In {tab.label}<Icon name="x" size={14} sw={2.4} /></Link>}</div>}
      <div className="flex flex-col gap-3 mb-5 text-sm">
        <span className="text-mute">{res.total.toLocaleString('en-US')} {sp.space === 'stays' ? `stay${res.total === 1 ? '' : 's'}` : `result${res.total === 1 ? '' : 's'}`}{sp.q ? <> for <b className="text-ink">&ldquo;{sp.q}&rdquo;</b></> : null} {sp.space !== 'stays' && <span className="hidden sm:inline">({parts})</span>}</span>
        {sortBar && <div className="flex gap-x-4 gap-y-2 flex-wrap items-center justify-between">
          <FormatSwitch sp={sp} base={base} />
          <div className="flex gap-1.5 flex-wrap">{[['', 'Best match'], ...(sp.space === 'stays' || (catBySlug(sp.category) && !catBySlug(sp.category)!.tools.includes('auctions')) ? [] : [['ending', 'Ending soonest']]), ['new', 'New arrivals'], ['price_asc', 'Lowest price'], ['price_desc', 'Highest price']].map(([k, l]) => <Link key={k} href={base + qs(sp, { sort: k || undefined })} className={'rounded-full px-3.5 py-2 font-semibold no-underline ' + ((sp.sort || '') === k ? 'bg-ink text-white' : 'border border-line')}>{l}</Link>)}</div></div>}
      </div>
      {sp.format === 'auction' && <Link href="/post?format=auction" className="mb-6 flex items-center gap-3 rounded-2xl bg-brand-soft/60 border border-brand/20 px-4 py-3 no-underline hover:border-brand/50 transition">
        <Icon name="gavel" size={20} sw={2} className="text-brand-dark shrink-0" /><span className="text-sm flex-1"><b>Got something to sell?</b> Start an auction in minutes. Free to list; Quick setup suggests the prices.</span><Icon name="chevR" size={14} sw={2.4} /></Link>}
      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-4 sm:gap-x-6 gap-y-8">{res.items.map((h) => <HitCard key={hitKey(h)} h={h} favs={favs} stay={stayCtx(sp)} ratings={ratings} />)}</div>
      {res.pages > 1 && (
        <nav className="flex justify-center items-center gap-2 mt-10 flex-wrap" aria-label="Pages">
          {Array.from({ length: res.pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={base + qs(sp, { page: String(n) })} aria-current={n === res.page ? 'page' : undefined}
              className={'w-11 h-11 rounded-full flex items-center justify-center font-semibold no-underline ' + (n === res.page ? 'bg-ink text-white' : 'border border-line')}>{n}</Link>))}
        </nav>)}
    </>
  );
}

/** eBay-style All · Auction · Buy It Now. Fixed width (every option always shown, same weight) so it never moves when picked. */
function FormatSwitch({ sp, base }: { sp: SearchParams; base: string }) {
  const cat = catBySlug(sp.category);
  if (sp.space === 'stays' || (cat && !cat.tools.includes('auctions') && !sp.format)) return null; // no auctions in this category (e.g. Food)
  const opts = [['', 'All'], ['auction', 'Auction'], ['bin', 'Buy It Now']];
  return (
    <div role="group" aria-label="Buying format" className="inline-flex shrink-0 border border-line rounded-full p-[3px]">{opts.map(([k, l]) => { const on = (sp.format || '') === k; return (
      <Link key={k} href={base + qs(sp, { format: k || undefined, sort: k === 'auction' && !sp.sort ? 'ending' : k !== 'auction' && sp.sort === 'ending' ? undefined : sp.sort })} aria-current={on ? 'true' : undefined}
        className={'rounded-full px-3.5 min-h-[38px] flex items-center font-semibold no-underline whitespace-nowrap ' + (on ? 'bg-ink text-white' : 'hover:bg-wash')}>{l}</Link>); })}</div>);
}

/** Dates from the Stays search, carried onto stay cards (total price) and their pages. */
const stayCtx = (sp: SearchParams): StayCtx => {
  if (sp.space !== 'stays') return undefined;
  const q = parseStay(sp);
  if (!q.checkin && !q.guests) return undefined;
  const p = new URLSearchParams(); if (q.checkin && q.checkout) { p.set('checkin', q.checkin); p.set('checkout', q.checkout); } if (q.guests) p.set('guests', String(q.guests));
  return { qs: '?' + p.toString(), nights: q.nights };
};
/** Guest ratings for the hits on screen (one query). */
const hitRatings = (hits: Hit[]) => ratingsFor(hits.map((h) => (h.kind === 'listing' ? { kind: 'listing', id: h.l.id } : { kind: 'product', id: h.p.id })));
const hitKey = (h: Hit) => (h.kind === 'listing' ? h.l.id : h.p.id);
type StayCtx = { qs: string; nights: number } | undefined;
function HitCard({ h, favs, stay, ratings, compact }: { h: Hit; favs: Set<string>; stay?: StayCtx; ratings?: Map<string, Rating>; compact?: boolean }) {
  return h.kind === 'listing' ? <ListingCard l={h.l} fav={favs.has(h.l.id)} stay={stay} rating={ratings?.get('listing:' + h.l.id)} compact={compact} auction={h.auction} /> : <ProductCard p={h.p} biz={h.biz} fav={favs.has(h.p.id)} stay={stay} rating={ratings?.get('product:' + h.p.id)} compact={compact} auction={h.auction} />;
}

const PER_ROW = 10;
/** Airbnb home-page card widths: 2 per screen on phones (the next one peeks), then 4 / 5 / 6 / 7 as the screen
 *  grows (744 / 950 / 1128 / 1440px), 12px apart, so a card stays about 160-185px wide. */
const ROW_ITEM = 'snap-start shrink-0 w-[calc((100%-12px)/2)] min-[744px]:w-[calc((100%-36px)/4)] min-[950px]:w-[calc((100%-48px)/5)] min-[1128px]:w-[calc((100%-60px)/6)] min-[1440px]:w-[calc((100%-72px)/7)]';

/** Landing page: one horizontal row per category in the active tab, each linking to its full results. Empty categories are skipped. */
export async function CategorySections({ space, auctions = true }: { space: Space; auctions?: boolean }) {
  const user = await getUser();
  await loadCatalog();
  const [favs, rows] = await Promise.all([getFavIds(user?.id), Promise.all(tabCats(space).map(async (c) => ({ c, res: await searchAll({ category: c.slug, space }) })))]);
  const shown = rows.filter(({ res }) => res.total > 0);
  // Food categories (menu tool) show restaurants, not single dishes: one place shouldn't fill the row with its menu.
  const places = new Map<string, Restaurant[]>(await Promise.all(shown.filter(({ c }) => c.tools.includes('menu')).map(async ({ c }) => [c.slug, await restaurantsIn(c.slug)] as [string, Restaurant[]])));
  // "Live auctions": every running auction in the tab, closest to the end first (a sort, so not called "Ending soon").
  const { t } = await getT();
  const ending = space === 'stays' || !auctions ? null : await searchAll({ space, format: 'auction', sort: 'ending' });
  const ratings = await hitRatings(shown.flatMap(({ res }) => res.items.slice(0, PER_ROW)));
  if (!shown.length) return <div className="border border-line rounded-2xl p-12 text-center text-mute">Nothing here yet. New places and products appear as soon as they are approved.</div>;
  return (
    <div className="flex flex-col gap-10">
      {ending && ending.total > 0 && (
        <section aria-labelledby="sec-ending">
          <div className="flex items-end justify-between gap-4 mb-4 md:pr-[88px]">
            <div className="min-w-0"><h3 id="sec-ending" className="text-lg md:text-xl font-semibold tracking-tight flex items-center gap-2"><Icon name="gavel" size={20} sw={2} /><Link href={`/search?space=${space}&format=auction&sort=ending`} className="no-underline hover:underline">{t('liveAuctions')}</Link></h3>
              <p className="text-sm text-mute mt-0.5 truncate">Bid now. Closing soonest first, or <Link href="/post?format=auction" className="underline font-medium text-ink">start your own</Link>.</p></div>
            <Link href={`/search?space=${space}&format=auction&sort=ending`} className="text-sm font-semibold underline whitespace-nowrap shrink-0 min-h-[44px] md:min-h-0 flex items-end">Show all {ending.total > PER_ROW ? `(${ending.total})` : ''}</Link>
          </div>
          <Carousel label={t('liveAuctions')}>{ending.items.slice(0, PER_ROW).map((h) => (
            <div key={hitKey(h)} role="listitem" className={ROW_ITEM}><HitCard h={h} favs={favs} compact /></div>))}
          </Carousel>
        </section>)}
      {shown.map(({ c, res }) => {
        // A category borrowed from another tab (homes in Stays) only shows its nightly lets.
        const borrowed = c.space !== space;
        const title = borrowed ? `${c.name} by the night` : c.name, sub = borrowed ? 'Flats and houses let by the night or day' : c.blurb;
        const rest = places.get(c.slug);
        const href = rest?.length ? `/businesses?sector=${c.slug}` : `/search?space=${space}&category=${c.slug}`;
        const total = rest?.length ? rest.length : res.total;
        return (
          <section key={c.slug} aria-labelledby={`sec-${space}-${c.slug}`}>
            <div className="flex items-end justify-between gap-4 mb-4 md:pr-[88px]">
              <div className="min-w-0"><h3 id={`sec-${space}-${c.slug}`} className="text-lg md:text-xl font-semibold tracking-tight"><Link href={href} className="no-underline hover:underline">{title}</Link></h3>
                {sub && <p className="text-sm text-mute mt-0.5 truncate">{sub}</p>}</div>
              <Link href={href} className="text-sm font-semibold underline whitespace-nowrap shrink-0 min-h-[44px] md:min-h-0 flex items-end">Show all {total > PER_ROW ? `(${total})` : ''}</Link>
            </div>
            <Carousel label={title}>{rest?.length ? rest.slice(0, PER_ROW).map((r) => <div key={r.slug} role="listitem" className={ROW_ITEM}><RestaurantCard r={r} /></div>)
              : res.items.slice(0, PER_ROW).map((h) => (
              <div key={hitKey(h)} role="listitem" className={ROW_ITEM}><HitCard h={h} favs={favs} ratings={ratings} compact /></div>))}
            </Carousel>
          </section>);
      })}
    </div>
  );
}

/** Heading line for stays results: "12 Dec – 15 Dec · 3 nights · 2 guests". */
export const stayLabel = (sp: SearchParams) => parseStay(sp).label;

/** One titled row of results for any search (home page: Deals, Live auctions). Renders nothing when empty. */
export async function HitRow({ id, title, sub, icon, href, sp }: { id: string; title: string; sub?: React.ReactNode; icon?: string; href: string; sp: SearchParams }) {
  const user = await getUser();
  await loadCatalog();
  const [favs, res] = await Promise.all([getFavIds(user?.id), searchAll(sp)]);
  if (!res.total) return null;
  return (
    <section aria-labelledby={`sec-${id}`}>
      <div className="flex items-end justify-between gap-4 mb-4 md:pr-[88px]">
        <div className="min-w-0"><h2 id={`sec-${id}`} className="text-lg md:text-xl font-semibold tracking-tight flex items-center gap-2">{icon && <Icon name={icon} size={20} sw={2} />}<Link href={href} className="no-underline hover:underline">{title}</Link></h2>
          {sub && <p className="text-sm text-mute mt-0.5 truncate">{sub}</p>}</div>
        <Link href={href} className="text-sm font-semibold underline whitespace-nowrap shrink-0 min-h-[44px] md:min-h-0 flex items-end">Show all {res.total > PER_ROW ? `(${res.total})` : ''}</Link>
      </div>
      <Carousel label={title}>{res.items.slice(0, PER_ROW).map((h) => (
        <div key={hitKey(h)} role="listitem" className={ROW_ITEM}><HitCard h={h} favs={favs} compact /></div>))}
      </Carousel>
    </section>);
}
