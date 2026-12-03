import { and, eq, gte, inArray, like, lte, or, type SQL } from 'drizzle-orm';
import { db, schema } from './db';
import { isPromoted, searchListings, type ListingWithPhotos, type SearchParams } from './listings';
import { liveProductCond, productSpecs, publicBizCond } from './business';
import { RENT_UNITS, destBy, isHowGet, isSpace } from './config';
import { howOf } from './how';
import { availableForStay, isStayItem, parseStay } from './stays';
import { activeCats, catBySlug, catLabel, hasTool, loadCatalog, tabCats } from './catalog';
import { indexDoc, parseQuery, scoreDoc, type ParsedQuery } from './searchText';
import { deliversTo, foodOf, openState } from './food';
import { parseJson } from './util';
import type { Product } from '@/db/schema';
import { cardInfo, isRunning, latestAuctions, sweepAuctions, type AuctionCard } from './auctions';

/**
 * One search across private listings and business products, with one set of filters.
 * Filters that only make sense for one kind (bedrooms, condition, in stock, sub-category) narrow that kind
 * and leave out items that can't match, the way large marketplaces handle mixed catalogues.
 */
export type CardBiz = { slug: string; name: string; verified: boolean; district: string; open?: boolean };
export type Hit = ({ kind: 'listing'; l: ListingWithPhotos } | { kind: 'product'; p: Product; biz: CardBiz }) & { at: number; boost: number; price: number | null; auction?: AuctionCard };
export const PER_PAGE = 24;

/** What the matcher reads for each item, with weights (title and reference first, description last). */
function docOf(h: Hit) {
  if (h.kind === 'listing') {
    const l = h.l, a = parseJson<Record<string, string>>(l.attrs, {});
    return indexDoc({ fields: [[l.title, 5], [l.ref, 5], [[a.make, a.model, a.brand].filter(Boolean).join(' '), 4], [catLabel(l.category), 3], [l.district, 2], [l.sector, 2], [Object.values(a).join(' '), 1], [l.description, 1]] });
  }
  const p = h.p;
  return indexDoc({ fields: [[p.title, 5], [p.ref, 5], [p.brand, 4], [p.category, 3], [catLabel(p.sector), 3], [h.biz.name, 3], [h.biz.district, 2], [productSpecs(p).map(([, v]) => v).join(' '), 1], [p.description, 1]] });
}
const modeOf = (h: Hit) => (h.kind === 'listing' ? h.l.mode : RENT_UNITS.includes(h.p.priceUnit) ? 'rent' : 'sale');

export async function searchAll(input: SearchParams) {
  await Promise.all([loadCatalog(), sweepAuctions()]);
  // Free text is matched in code (searchText.ts): word by word, synonyms, typos. A district or "under 500k" typed in the
  // box becomes a filter unless the visitor already set one.
  const pq: ParsedQuery | null = input.q?.trim() ? parseQuery(input.q) : null;
  const parsed: SearchParams = pq ? { ...input, q: undefined, district: input.district || pq.district, max: input.max || (pq.max ? String(pq.max) : undefined) } : input;
  // How you get it: Auction reuses the buying-format filter (old ?format=auction links keep working).
  const get = isHowGet(parsed.get) ? parsed.get : undefined;
  const sp: SearchParams = get === 'auction' ? { ...parsed, format: 'auction' } : parsed;
  const dest = destBy(sp.dest);
  const inPlace = (district: string) => (!dest || (dest.districts as readonly string[]).includes(district));
  const cat = catBySlug(sp.category);
  // Hidden categories and sub-categories drop out of browsing everywhere.
  const visible = activeCats();
  const visibleSlugs = visible.map((c) => c.slug);
  // ?space=: only that door's categories (a category from another door overrides it). Stays keeps only stays; Market
  // leaves them out (a home let by the night is a stay, the same home let by the month is Market).
  const space = isSpace(sp.space) && (!cat || tabCats(sp.space).some((c) => c.slug === cat.slug)) ? sp.space : undefined;
  const scopeSlugs = space ? tabCats(space).map((c) => c.slug) : visibleSlugs;
  const staysOnly = space === 'stays', noStays = space === 'market';
  const hiddenSub = (sector: string, name: string) => !!visible.find((c) => c.slug === sector)?.subs.some((s) => s.name === name && !s.active);
  const min = parseInt(sp.min || '', 10), max = parseInt(sp.max || '', 10), beds = parseInt(sp.beds || '', 10);
  const foodFilter = sp.open === '1' || sp.delivery === '1' || sp.pickup === '1'; // restaurant filters: only menu businesses can match
  const productOnly = !!(sp.sub || sp.stock === '1' || foodFilter);
  const wantListings = !productOnly && (!cat || cat.allowListings) && (!cat || cat.active); // listings by verified businesses count as business
  const wantProducts = sp.seller !== 'private' && (!cat || cat.active) && !sp.tag;

  // ?store=<slug>: only this business's products and listings.
  const [store] = sp.store ? await db.select({ id: schema.businesses.id, ownerId: schema.businesses.ownerId, name: schema.businesses.name }).from(schema.businesses).where(and(eq(schema.businesses.slug, sp.store), publicBizCond())).limit(1) : [];
  let listings: ListingWithPhotos[] = [];
  if (wantListings) {
    // Reuse the listing search (all its filters), unpaginated.
    listings = (await searchListings({ ...sp, category: cat?.slug, sort: undefined, page: undefined }, { all: true })).items.filter((l) => scopeSlugs.includes(l.category) && (!staysOnly || isStayItem(l.category, l.priceUnit)) && (!noStays || !isStayItem(l.category, l.priceUnit)) && inPlace(l.district));
    if (sp.condition) listings = listings.filter((l) => { const c = String(parseJson<Record<string, string>>(l.attrs, {}).condition ?? '').toLowerCase(); return sp.condition === 'new' ? c === 'new' : sp.condition === 'used' ? !!c && c !== 'new' : false; });
    if (sp.store) listings = listings.filter((l) => !!store && l.ownerId === store.ownerId);
    if (sp.seller === 'private' || sp.seller === 'business') {
      const owners = new Set((await db.select({ id: schema.businesses.ownerId }).from(schema.businesses).where(publicBizCond())).map((r) => r.id));
      listings = listings.filter((l) => (sp.seller === 'business') === owners.has(l.ownerId));
    }
  }

  let products: { p: Product; biz: CardBiz }[] = [];
  if (wantProducts) {
    const P = schema.products, B = schema.businesses;
    const conds: (SQL | undefined)[] = [liveProductCond(),
      cat ? eq(P.sector, cat.slug) : inArray(P.sector, scopeSlugs),
      sp.sub ? eq(P.category, sp.sub) : undefined, sp.store ? eq(P.businessId, store?.id ?? '') : undefined, sp.district && sp.delivery !== '1' ? eq(B.district, sp.district) : undefined,
      Number.isFinite(min) ? gte(P.price, min) : undefined, Number.isFinite(max) ? lte(P.price, max) : undefined,
      sp.condition ? eq(P.condition, sp.condition) : undefined, sp.stock === '1' ? eq(P.stock, 'in_stock') : undefined,
      sp.mode === 'rent' ? inArray(P.priceUnit, RENT_UNITS) : undefined];
    let rows = await db.select({ p: P, slug: B.slug, name: B.name, verified: B.verified, district: B.district, sector: B.sector, food: B.food }).from(P).innerJoin(B, eq(B.id, P.businessId)).where(and(...conds)).limit(500);
    rows = rows.filter((r) => !hiddenSub(r.p.sector, r.p.category) && (!staysOnly || isStayItem(r.p.sector, r.p.priceUnit)) && (!noStays || !isStayItem(r.p.sector, r.p.priceUnit)) && inPlace(r.district));
    if (sp.mode === 'sale') rows = rows.filter((r) => !RENT_UNITS.includes(r.p.priceUnit));
    if (Number.isFinite(beds)) rows = rows.filter((r) => Number(productSpecs(r.p).find(([k]) => /^bedrooms?$/i.test(k))?.[1]) >= beds);
    // Restaurants: open now, delivers (to the Where district when set), pickup. Cards show Open now / Closed.
    const now = new Date();
    const withFood = rows.map((r) => { const f = hasTool(r.sector, 'menu') ? foodOf(r) : null; return { r, f, open: f ? openState(f, now).open : undefined }; });
    const kept = foodFilter ? withFood.filter(({ f, open }) => f && (sp.open !== '1' || open) && (sp.pickup !== '1' || f.pickup) && (sp.delivery !== '1' || deliversTo(f, sp.district))) : withFood;
    products = kept.map(({ r, open }) => ({ p: r.p, biz: { slug: r.slug, name: r.name, verified: r.verified, district: r.district, open } }));
  }

  let hits: Hit[] = [
    ...listings.map((l) => ({ kind: 'listing' as const, l, at: l.publishedAt?.getTime() ?? 0, boost: isPromoted(l) ? 2 : 0, price: l.price })),
    ...products.map(({ p, biz }) => ({ kind: 'product' as const, p, biz, at: p.createdAt.getTime(), boost: p.featured ? 1 : 0, price: p.price })),
  ];
  // Text match: every word must match; if nothing does, fall back to items matching some of the words.
  const score = new Map<Hit, number>(), fixes = new Map<string, string>();
  let relaxed = false;
  if (pq && pq.terms.length) {
    const ix = hits.map((h) => [h, docOf(h)] as const);
    const run = (mode: 'all' | 'any') => { score.clear(); fixes.clear(); for (const [h, d] of ix) { const s = scoreDoc(d, pq, fixes, mode); if (s > 0) score.set(h, s * (pq.modeHint && modeOf(h) === pq.modeHint ? 1.2 : 1)); } };
    run('all');
    if (!score.size) { run('any'); relaxed = score.size > 0; }
    hits = hits.filter((h) => score.has(h));
  }
  if (staysOnly) hits = await availableForStay(hits, parseStay(sp)); // dates, guests and minimum nights
  // Auctions: live ones carry their current bid and end time; items whose latest auction has ended leave search (as on eBay) until relisted.
  const auc = await latestAuctions(hits.map((h) => (h.kind === 'listing' ? { kind: 'listing' as const, id: h.l.id } : { kind: 'product' as const, id: h.p.id })));
  const now = Date.now();
  hits = hits.flatMap((h) => {
    const a = auc.get(h.kind === 'listing' ? `listing:${h.l.id}` : `product:${h.p.id}`);
    if (!a) return sp.format === 'auction' ? [] : [h];
    if (!isRunning(a, now)) return [];
    const card = cardInfo(a);
    if (sp.format === 'bin' && !card.buyNow) return [];
    return [{ ...h, auction: card, price: card.price }];
  });
  if (get) hits = hits.filter((h) => howOf(h.kind === 'listing' ? { kind: 'listing', category: h.l.category, priceUnit: h.l.priceUnit, auction: !!h.auction } : { kind: 'product', category: h.p.sector, priceUnit: h.p.priceUnit, auction: !!h.auction }) === get);
  const byPrice = (dir: 1 | -1) => (a: Hit, b: Hit) => (a.price ?? (dir === 1 ? 1e15 : -1)) * dir - (b.price ?? (dir === 1 ? 1e15 : -1)) * dir;
  // Interest per day live: contacts count five times a view, so what people act on rises, and new items aren't buried by old ones.
  const pop = (h: Hit) => (h.kind === 'listing' ? h.l.views + 5 * (h.l.calls + h.l.whatsapps) : h.p.views + 5 * h.p.enquiries) / (3 + (now - h.at) / 864e5);
  const ends = (h: Hit) => (h.auction ? Date.parse(h.auction.endsAt) : Infinity);
  hits.sort(sp.sort === 'price_asc' ? byPrice(1) : sp.sort === 'price_desc' ? byPrice(-1) : sp.sort === 'new' ? (a, b) => b.at - a.at :  sp.sort === 'ending' ? (a, b) => ends(a) - ends(b) || b.at - a.at
    : score.size ? (a, b) => (score.get(b) ?? 0) - (score.get(a) ?? 0) || b.boost - a.boost || b.at - a.at // Best match with words: relevance first
    : (a, b) => b.boost - a.boost || pop(b) - pop(a) || b.at - a.at); // Best match without words: paid boosts, then interest (Amazon-style)
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  const pages = Math.max(1, Math.ceil(hits.length / PER_PAGE));
  // "Showing results for samsung" when a typo was corrected; the district or price ceiling read from the words.
  const corrected = pq && fixes.size ? pq.text.split(' ').map((w) => fixes.get(w) ?? w).join(' ') : null;
  const understood = pq ? { district: !input.district && pq.district ? pq.district : undefined, max: !input.max && pq.max ? pq.max : undefined } : {};
  return { corrected, relaxed, understood, storeName: store?.name ?? null, total: hits.length, listings: hits.filter((h) => h.kind === 'listing').length, products: hits.filter((h) => h.kind === 'product').length, page, pages, items: hits.slice((page - 1) * PER_PAGE, page * PER_PAGE) };
}

/** Sub-categories (with counts) for the chosen browse category, from live business products. */
export async function subCounts(categoryKey?: string) {
  await loadCatalog();
  const cat = catBySlug(categoryKey);
  if (!cat?.active) return [];
  const P = schema.products;
  const rows = await db.select({ c: P.category }).from(P).where(and(liveProductCond(), eq(P.sector, cat.slug)));
  const n: Record<string, number> = {};
  rows.forEach((r) => { n[r.c] = (n[r.c] ?? 0) + 1; });
  // keep the admin's order of sub-categories, only those with items
  return cat.subs.filter((s) => s.active && n[s.name]).map((s) => [s.name, n[s.name]] as [string, number]);
}
