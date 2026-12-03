import Link from 'next/link';
import { and, count, desc, eq } from 'drizzle-orm';
import { Icon } from './Icon';
import { Photo } from './ListingCard';
import { ProductThumb, sectorTint } from './ProductCard';
import { Carousel } from './Carousel';
import { PickUpTile } from './RecentlyViewed';
import { ROW_ITEM, hitKey } from './Browse';
import { db, schema } from '@/lib/db';
import { searchAll, subCounts, type Hit } from '@/lib/search';
import { catBySlug, catLabel, spaceCats } from '@/lib/catalog';
import { initials, liveProductCond, productPhotos, publicBizCond } from '@/lib/business';
import { DISTRICTS, protectMode } from '@/lib/config';
import { parseJson, rwf } from '@/lib/util';

/** A hit's first photo (or the tinted category placeholder), filling its box. */
export function HitThumb({ h, className = '' }: { h: Hit; className?: string }) {
  return h.kind === 'listing' ? <Photo l={h.l} size={36} className={className} /> : <ProductThumb p={h.p} size={36} className={className} />;
}
/** Has a real photo (not the tinted placeholder). */
export const hasPhoto = (h: Hit) => (h.kind === 'listing' ? h.l.photos.length > 0 : productPhotos(h.p).length > 0);
const best = (items: Hit[]) => items.find(hasPhoto) ?? items[0];
const hitHref = (h: Hit) => (h.kind === 'listing' ? `/listings/${h.l.ref}` : `/b/${h.biz.slug}/p/${h.p.ref}`);
const hitTitle = (h: Hit) => (h.kind === 'listing' ? h.l.title : h.p.title);

type Quad = { key: string; label: string; href: string; h: Hit };
/**
 * Amazon's four-photo tile: a title, up to four photos with a label each, and one link to everything. The caller decides
 * whether it has enough to show (tiles appear only when they have content).
 */
export function QuadTile({ id, title, quads, more, className = '' }: { id: string; title: string; quads: Quad[]; more: { href: string; label: string }; className?: string }) {
  return (
    <section aria-labelledby={`tile-${id}`} className={'card p-5 flex flex-col ' + className}>
      <h2 id={`tile-${id}`} className="text-heading font-bold tracking-tight mb-4">{title}</h2>
      <ul className="grid grid-cols-2 gap-3 flex-1">{quads.slice(0, 4).map((q) => (
        <li key={q.key}><Link href={q.href} className="flex flex-col gap-1.5 no-underline group">
          <span className="aspect-square rounded-xl overflow-hidden block"><HitThumb h={q.h} className="transition duration-300 group-hover:scale-[1.03]" /></span>
          <span className="text-xs leading-4 font-medium line-clamp-1">{q.label}</span></Link></li>))}</ul>
      <Link href={more.href} className="mt-4 text-sm font-semibold underline w-fit min-h-[44px] flex items-center">{more.label}</Link>
    </section>);
}

const BUDGETS: [number | undefined, number | undefined, string][] = [[undefined, 300_000, 'Under RWF 300,000'], [300_000, 600_000, 'RWF 300,000 – 600,000'], [600_000, 1_000_000, 'RWF 600,000 – 1M'], [1_000_000, undefined, 'Over RWF 1M']];

/** The Market page's tiles: Pick up where you left off (or Shop by category for new visitors), Deals ending soon, Homes to rent by budget, Furniture by room. */
export async function MarketTiles() {
  // Shop by category: the four Market categories with the most items, each with its top item's photo.
  const cats = await Promise.all(spaceCats('market').map(async (c) => ({ c, res: await searchAll({ space: 'market', category: c.slug }) })));
  const byCat: Quad[] = cats.filter((x) => x.res.total > 0).sort((a, b) => b.res.total - a.res.total).slice(0, 4).map(({ c, res }) => ({ key: c.slug, label: c.name, href: `/search?space=market&category=${c.slug}`, h: best(res.items) }));
  // Deals ending soon: Urgent and Quick deal listings, closest to the end of their promotion first.
  const deals = (await searchAll({ space: 'market', tag: 'deals' })).items.filter((h) => h.kind === 'listing').sort((a, b) => (a.kind === 'listing' && b.kind === 'listing' ? (a.l.promotedUntil?.getTime() ?? 0) - (b.l.promotedUntil?.getTime() ?? 0) : 0));
  // Homes to rent by the month, by budget.
  const budget = (await Promise.all(BUDGETS.map(async ([min, max, label]) => {
    const res = await searchAll({ space: 'market', category: 'home', mode: 'rent', min: min ? String(min) : undefined, max: max ? String(max - 1) : undefined });
    return res.total ? { key: label, label, href: `/search?space=market&category=home&mode=rent${min ? `&min=${min}` : ''}${max ? `&max=${max - 1}` : ''}`, h: best(res.items) } : null;
  }))).filter((q): q is Quad => !!q);
  // Furniture by room (its sub-categories are rooms).
  const furniture = catBySlug('furniture');
  const rooms = furniture?.active ? (await Promise.all((await subCounts('furniture')).map(async ([room]) => {
    const res = await searchAll({ space: 'market', category: 'furniture', sub: room });
    return res.total ? { key: room, label: room, href: `/search?space=market&category=furniture&sub=${encodeURIComponent(room)}`, h: best(res.items) } : null;
  }))).filter((q): q is Quad => !!q) : [];
 // Phones: a swipeable row (each tile 85% wide, the next one peeking); wider screens: a grid.
  const T = 'shrink-0 w-[85%] sm:w-auto snap-start';
  const catTile = byCat.length >= 2 ? <QuadTile className={T} id="cats" title="Shop by category" quads={byCat} more={{ href: '/categories', label: 'See all categories' }} /> : null;
  const tiles = [
    <PickUpTile key="pickup" fallback={catTile} className={T} />,
    deals.length > 0 && <QuadTile className={T} key="deals" id="deals" title="Deals ending soon" quads={deals.slice(0, 4).map((h) => ({ key: hitKey(h), label: `${rwf(h.price)} · ${hitTitle(h)}`, href: hitHref(h), h }))} more={{ href: '/search?space=market&tag=deals', label: 'See all deals' }} />,
    budget.length >= 2 && <QuadTile className={T} key="budget" id="budget" title="Homes to rent by budget" quads={budget} more={{ href: '/search?space=market&category=home&mode=rent', label: 'See all homes to rent' }} />,
    rooms.length >= 2 && <QuadTile className={T} key="rooms" id="rooms" title="Furniture by room" quads={rooms} more={{ href: '/search?space=market&category=furniture', label: 'See all furniture' }} />,
  ].filter(Boolean);
  return <div className="-mx-4 px-4 flex overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4 md:gap-6 items-stretch">{tiles}</div>;
}

const FINDER = 'card p-5 md:p-6 flex flex-col gap-4';
const SEL = 'field !min-h-[48px]';
/** Quick finders (Trade Me Property and Motors): a few fields that go straight to the right results. */
export async function QuickFinders() {
  // Property = the Market categories that get a visit, except vehicles (Homes, Land, Commercial Space… as admins set them).
  const prop = spaceCats('market').filter((c) => c.needsVisit && c.slug !== 'vehicle');
  const vehicles = catBySlug('vehicle');
  // Makes and models people actually list, for the field suggestions.
  const v = vehicles?.active ? (await searchAll({ space: 'market', category: 'vehicle' })).items : [];
  const attrs = v.map((h) => (h.kind === 'listing' ? parseJson<Record<string, string>>(h.l.attrs, {}) : { make: h.p.brand ?? '', model: '' }));
  const makes = [...new Set(attrs.map((a) => a.make).filter(Boolean))].sort(), models = [...new Set(attrs.map((a) => a.model).filter(Boolean))].sort();
  const prices: [string, string][] = [['', 'Any price'], ['5000000', 'Up to RWF 5M'], ['10000000', 'Up to RWF 10M'], ['20000000', 'Up to RWF 20M'], ['40000000', 'Up to RWF 40M'], ['80000000', 'Up to RWF 80M']];
  const budgets: [string, string][] = [['', 'Any budget'], ['300000', 'Up to RWF 300,000'], ['600000', 'Up to RWF 600,000'], ['1000000', 'Up to RWF 1M'], ['20000000', 'Up to RWF 20M'], ['50000000', 'Up to RWF 50M'], ['100000000', 'Up to RWF 100M']];
  const pill = 'flex-1 cursor-pointer rounded-full text-center text-sm font-semibold min-h-[44px] flex items-center justify-center has-[:checked]:bg-ink has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2';
  return (
    <div className="grid md:grid-cols-2 gap-4 md:gap-6">
      {prop.length > 0 && <form action="/search" aria-labelledby="find-property" className={FINDER}>
        <input type="hidden" name="space" value="market" />
        <h2 id="find-property" className="text-heading font-bold tracking-tight flex items-center gap-2"><Icon name="home" size={22} className="text-primary-deep" />Find property</h2>
        <fieldset className="flex border border-line-strong rounded-full p-[3px]"><legend className="sr-only">Buy or rent</legend>
          <label className={pill}><input type="radio" name="mode" value="sale" defaultChecked className="sr-only" />Buy</label>
          <label className={pill}><input type="radio" name="mode" value="rent" className="sr-only" />Rent</label></fieldset>
        <div className="grid sm:grid-cols-3 gap-3">
          <label><span className="lbl">Type</span><select name="category" className={SEL}>{prop.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
          <label><span className="lbl">District</span><select name="district" className={SEL}><option value="">Any district</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></label>
          <label><span className="lbl">Budget</span><select name="max" className={SEL}>{budgets.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
        <button className="btn btn-dark self-start !px-6"><Icon name="search" size={16} sw={2.4} />Show property</button>
      </form>}
      {vehicles?.active && <form action="/search" aria-labelledby="find-vehicle" className={FINDER}>
        <input type="hidden" name="space" value="market" /><input type="hidden" name="category" value="vehicle" />
        <h2 id="find-vehicle" className="text-heading font-bold tracking-tight flex items-center gap-2"><Icon name="car" size={22} className="text-primary-deep" />Find a vehicle</h2>
        <p className="text-small text-mute -mt-2">Cars, motorcycles and hire, from private sellers and verified dealers.</p>
        <div className="grid sm:grid-cols-3 gap-3">
          <label><span className="lbl">Make</span><input name="q" list="v-makes" placeholder="Toyota" autoComplete="off" className={SEL} /><datalist id="v-makes">{makes.map((m) => <option key={m} value={m} />)}</datalist></label>
          <label><span className="lbl">Model</span><input name="model" list="v-models" placeholder="RAV4" autoComplete="off" className={SEL} /><datalist id="v-models">{models.map((m) => <option key={m} value={m} />)}</datalist></label>
          <label><span className="lbl">Price</span><select name="max" className={SEL}>{prices.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
        <button className="btn btn-dark self-start !px-6"><Icon name="search" size={16} sw={2.4} />Show vehicles</button>
      </form>}
    </div>);
}

/** Verified stores (businesses whose registration we checked), Pro first, then the most visited. Hidden when there are none. */
export async function VerifiedStores() {
  const B = schema.businesses, P = schema.products;
  const rows = await db.select().from(B).where(and(publicBizCond(), eq(B.verified, true))).orderBy(desc(B.plan), desc(B.views)).limit(12);
  const market = rows.filter((b) => catBySlug(b.sector)?.space !== 'stays');
  if (!market.length) return null;
  const counts = Object.fromEntries((await db.select({ b: P.businessId, n: count() }).from(P).where(liveProductCond()).groupBy(P.businessId)).map((r) => [r.b, r.n]));
  return (
    <section aria-labelledby="stores">
      <div className="flex items-end justify-between gap-4 mb-4 md:pr-[88px]">
        <div className="min-w-0"><h2 id="stores" className="text-lg md:text-xl font-semibold tracking-tight flex items-center gap-2"><Icon name="shield" size={20} sw={2} />Verified stores</h2>
          <p className="text-sm text-mute mt-0.5 truncate">Businesses that showed us their registration before opening.</p></div>
        <Link href="/businesses" className="text-sm font-semibold underline whitespace-nowrap shrink-0 min-h-[44px] md:min-h-0 flex items-end">See all stores</Link>
      </div>
      <Carousel label="Verified stores">{market.map((b) => (
        <div key={b.id} role="listitem" className={ROW_ITEM}>
          <Link href={`/b/${b.slug}`} className="card overflow-hidden no-underline text-ink hover:shadow-card transition group flex flex-col h-full">
            <div className="aspect-[20/9] relative" style={{ background: sectorTint(b.sector) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {b.coverUrl && <img src={b.coverUrl + (b.coverUrl.startsWith('/api/img/') ? '?s=sm' : '')} alt="" loading="lazy" className="w-full h-full object-cover" />}</div>
            <div className="px-3 pb-3 -mt-6 flex flex-col">
              <span className="relative z-10 w-12 h-12 rounded-xl bg-surface border-[3px] border-white shadow-xs overflow-hidden grid place-items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.logoUrl ? <img src={b.logoUrl} alt="" className="w-full h-full object-cover" /> : <span className="text-base font-bold text-ink-soft">{initials(b.name)}</span>}</span>
              <span className="mt-2 text-small font-semibold flex items-center gap-1 min-w-0"><span className="truncate group-hover:underline">{b.name}</span><Icon name="shield" size={13} sw={2.2} className="text-success shrink-0" /></span>
              <span className="text-xs text-mute truncate">{catLabel(b.sector)} · {b.district}</span>
              <span className="text-xs text-mute">{counts[b.id] ? `${counts[b.id]} product${counts[b.id] === 1 ? '' : 's'}` : 'Visit store'}</span>
            </div>
          </Link>
        </div>))}
      </Carousel>
    </section>);
}

/** BRAND.md's three promises, each with its proof line (dignity.rw's promise-then-proof). */
export function TrustStrip() {
  const live = protectMode() === 'live';
  const items: [string, string, string][] = [
    ['shield', 'Checked by our team', 'Homes, land and vehicles get a visit before they go live; stores show us their registration.'],
    ['chat', 'Deal directly', 'Call, WhatsApp or message the owner. No commission for buyers.'],
    live ? ['wallet', 'Safe money', 'IsokoX Protect holds your payment until you have the keys or the car.'] : ['pin', 'Local help', 'Our Kigali team answers Monday to Saturday, 08:00 to 19:00.'],
  ];
  return (
    <section aria-label="Why IsokoX" className="grid md:grid-cols-3 gap-6 md:gap-10 border-y border-line py-8">
      {items.map(([i, t, d]) => (
        <div key={t} className="flex gap-4"><span className="w-11 h-11 rounded-xl bg-primary-mist text-primary-deep grid place-items-center shrink-0"><Icon name={i} size={22} /></span>
          <div><div className="text-subhead font-semibold">{t}</div><p className="text-small text-mute mt-0.5">{d}</p></div></div>))}
    </section>);
}

/** The closing band of a door: one dark band, one primary button (BRAND.md: one primary per view). */
export function ListBand({ id, title, accent, body, cta, href, second }: { id: string; title: string; accent: string; body: string; cta: string; href: string; second?: { label: string; href: string } }) {
  return (
    <section aria-labelledby={id} className="relative overflow-hidden rounded-3xl bg-ink text-white px-7 py-10 md:px-14 md:py-14 flex flex-wrap items-center justify-between gap-8">
      <div aria-hidden="true" className="absolute -right-24 -top-24 w-[420px] h-[420px] rounded-full bg-primary/25 blur-3xl" />
      <div className="relative flex flex-col gap-3 max-w-[620px]">
        <h2 id={id} className="text-[28px] md:text-[40px] font-bold leading-[1.05] tracking-tight">{title} <span className="text-primary">{accent}</span></h2>
        <p className="text-subhead leading-relaxed text-white/80">{body}</p>
      </div>
      <div className="relative flex flex-col items-start gap-3">
        <Link href={href} className="btn btn-primary px-8 min-h-[56px] text-base">{cta}</Link>
        {second && <Link href={second.href} className="text-body font-semibold text-white underline min-h-[44px] flex items-center">{second.label}</Link>}
      </div>
    </section>);
}
