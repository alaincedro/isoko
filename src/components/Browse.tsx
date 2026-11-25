import Link from 'next/link';
import { Icon } from './Icon';
import { ListingCard } from './ListingCard';
import { ProductCard } from './ProductCard';
import { FiltersDialog } from './FiltersDialog';
import { Carousel } from './Carousel';
import { DISTRICTS, MAX_GUESTS, SPACES, type Space } from '@/lib/config';
import { StaySearch } from './StaySearch';
import { parseStay } from '@/lib/stays';
import { ratingsFor, type Rating } from '@/lib/reviews';
import { catBySlug, clientCats, loadCatalog, tabCats } from '@/lib/catalog';
import { LookingFor } from './MegaMenu';
import type { SearchParams } from '@/lib/listings';
import { searchAll, subCounts, type Hit } from '@/lib/search';
import { getUser } from '@/lib/session';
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

export function SearchPill({ sp, space }: { sp: SearchParams; space: Space }) {
  // Keep filters that belong to this tab; drop stay-only fields and a category from another tab.
  const drop = ['q', 'district', 'page', 'space', 'checkin', 'checkout', 'guests'];
  const keep = Object.entries(sp).filter(([k, v]) => v && !drop.includes(k) && !(k === 'category' && !tabCats(space).some((c) => c.slug === v)));
  return (
    <form action="/search" className="relative flex items-center rounded-full border border-line shadow-pill p-2 bg-white w-full max-w-[720px]">
      <input type="hidden" name="space" value={space} />
      {keep.map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <LookingFor cats={clientCats(space).map(({ slug, space, name, icon, blurb, subs }) => ({ slug, space, name, icon, blurb, subs }))} defaultQ={sp.q} placeholder={space === 'shop' ? 'Phone, sofa, cement…' : 'House, plot, car…'} />
      <label className="px-5 py-1.5 hidden sm:block"><span className="block text-xs font-semibold">Where</span>
        <select name="district" defaultValue={sp.district || ''} className="text-sm outline-none bg-white text-mute"><option value="">Any district</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></label>
      <button aria-label="Search" className="w-11 h-11 rounded-full bg-brand flex items-center justify-center shrink-0"><Icon name="search" size={18} stroke="#fff" sw={2.4} /></button>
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
        <FiltersDialog sp={{ ...sp, space }} base={base} showBeds={cat ? cat.slug === 'home' : tabCats(space).some((c) => c.slug === 'home')} showCondition={space !== 'stays' && (!cat || cat.condition)} showStock={space !== 'stays'} />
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
    // Nothing in this tab: say how many matches the rest of Isoko has.
    const elsewhere = tab ? (await searchAll({ ...sp, ...wide, page: undefined })).total : 0;
    return (
      <div className="border border-line rounded-2xl p-8 sm:p-12 text-center">
        <div className="text-lg font-semibold">{tab ? `Nothing in ${tab.label} matches yet` : 'Nothing matches yet'}</div>
        <p className="mt-2 mb-5 text-mute text-[15px]">Try fewer filters, or tell us what you need and we will search our network of owners and businesses.</p>
        <div className="flex gap-3 justify-center flex-wrap">
          {elsewhere > 0 && <Link href={base + qs(sp, wide)} className="btn btn-dark">See {elsewhere} result{elsewhere === 1 ? '' : 's'} across Isoko</Link>}
          <Link href={base + qs({}, { space: sp.space })} className="btn btn-soft">Clear filters</Link><Link href="/request" className="btn btn-primary">Make a request</Link></div>
      </div>);
  }
  const store = sp.store ? res.storeName : null;
  const chip = 'inline-flex items-center gap-2 rounded-full bg-wash border border-line px-4 min-h-[40px] text-sm font-semibold no-underline';
  const parts = [res.listings && `${res.listings} listing${res.listings === 1 ? '' : 's'}`, res.products && `${res.products} business product${res.products === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
  return (
    <>
      {(store || (tab && sp.q)) && <div className="mb-4 flex flex-wrap gap-2">
        {store && <Link href={base + qs(sp, { store: undefined })} className={chip}>Only {store}<Icon name="x" size={14} sw={2.4} /></Link>}
        {tab && sp.q && <Link href={base + qs(sp, wide)} className={chip} title="Search all of Isoko">In {tab.label}<Icon name="x" size={14} sw={2.4} /></Link>}</div>}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 text-sm">
        <span className="text-mute">{res.total.toLocaleString('en-US')} {sp.space === 'stays' ? `stay${res.total === 1 ? '' : 's'}` : `result${res.total === 1 ? '' : 's'}`}{sp.q ? <> for <b className="text-ink">&ldquo;{sp.q}&rdquo;</b></> : null} {sp.space !== 'stays' && <span className="hidden sm:inline">({parts})</span>}</span>
        {sortBar && <div className="flex gap-1.5 flex-wrap">{[['', 'Best match'], ['new', 'Newest'], ['price_asc', 'Lowest price'], ['price_desc', 'Highest price']].map(([k, l]) => <Link key={k} href={base + qs(sp, { sort: k || undefined })} className={'rounded-full px-3.5 py-2 font-semibold no-underline ' + ((sp.sort || '') === k ? 'bg-ink text-white' : 'border border-line')}>{l}</Link>)}</div>}
      </div>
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
function HitCard({ h, favs, stay, ratings }: { h: Hit; favs: Set<string>; stay?: StayCtx; ratings?: Map<string, Rating> }) {
  return h.kind === 'listing' ? <ListingCard l={h.l} fav={favs.has(h.l.id)} stay={stay} rating={ratings?.get('listing:' + h.l.id)} /> : <ProductCard p={h.p} biz={h.biz} stay={stay} rating={ratings?.get('product:' + h.p.id)} />;
}

const PER_ROW = 10;

/** Landing page: one horizontal row per category in the active tab, each linking to its full results. Empty categories are skipped. */
export async function CategorySections({ space }: { space: Space }) {
  const user = await getUser();
  await loadCatalog();
  const [favs, rows] = await Promise.all([getFavIds(user?.id), Promise.all(tabCats(space).map(async (c) => ({ c, res: await searchAll({ category: c.slug, space }) })))]);
  const shown = rows.filter(({ res }) => res.total > 0);
  const ratings = await hitRatings(shown.flatMap(({ res }) => res.items.slice(0, PER_ROW)));
  if (!shown.length) return <div className="border border-line rounded-2xl p-12 text-center text-mute">Nothing here yet. New places and products appear as soon as they are approved.</div>;
  return (
    <div className="flex flex-col gap-12">
      {shown.map(({ c, res }) => {
        // A category borrowed from another tab (homes in Stays) only shows its nightly lets.
        const borrowed = c.space !== space;
        const title = borrowed ? `${c.name} by the night` : c.name, sub = borrowed ? 'Flats and houses let by the night or day' : c.blurb;
        const href = `/search?space=${space}&category=${c.slug}`;
        return (
          <section key={c.slug} aria-labelledby={`sec-${c.slug}`}>
            <div className="flex items-end justify-between gap-4 mb-4 md:pr-[88px]">
              <div className="min-w-0"><h2 id={`sec-${c.slug}`} className="text-[22px] font-semibold tracking-tight"><Link href={href} className="no-underline hover:underline">{title}</Link></h2>
                {sub && <p className="text-[15px] text-mute mt-0.5">{sub}</p>}</div>
              <Link href={href} className="text-sm font-semibold underline whitespace-nowrap shrink-0">Show all {res.total > PER_ROW ? `(${res.total})` : ''}</Link>
            </div>
            <Carousel label={title}>{res.items.slice(0, PER_ROW).map((h) => (
              <div key={hitKey(h)} role="listitem" className="snap-start shrink-0 w-[72%] sm:w-[calc(50%-8px)] md:w-[calc(33.333%-16px)] lg:w-[calc(25%-18px)] xl:w-[calc(20%-19.2px)]"><HitCard h={h} favs={favs} ratings={ratings} /></div>))}
            </Carousel>
          </section>);
      })}
    </div>
  );
}

/** Heading line for stays results: "12 Dec – 15 Dec · 3 nights · 2 guests". */
export const stayLabel = (sp: SearchParams) => parseStay(sp).label;
