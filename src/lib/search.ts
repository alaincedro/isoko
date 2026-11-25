import { and, eq, gte, inArray, like, lte, or, type SQL } from 'drizzle-orm';
import { db, schema } from './db';
import { isPromoted, searchListings, type ListingWithPhotos, type SearchParams } from './listings';
import { liveProductCond, productSpecs, publicBizCond } from './business';
import { RENT_UNITS, isSpace } from './config';
import { availableForStay, isStayItem, parseStay } from './stays';
import { activeCats, catBySlug, loadCatalog, tabCats } from './catalog';
import { parseJson } from './util';
import type { Product } from '@/db/schema';

/**
 * One search across private listings and business products, with one set of filters.
 * Filters that only make sense for one kind (bedrooms, condition, in stock, sub-category) narrow that kind
 * and leave out items that can't match, the way large marketplaces handle mixed catalogues.
 */
export type CardBiz = { slug: string; name: string; verified: boolean; district: string };
export type Hit = { kind: 'listing'; l: ListingWithPhotos; at: number; boost: number; price: number | null } | { kind: 'product'; p: Product; biz: CardBiz; at: number; boost: number; price: number | null };
export const PER_PAGE = 24;

export async function searchAll(sp: SearchParams) {
  await loadCatalog();
  const cat = catBySlug(sp.category);
  // Hidden categories and sub-categories drop out of browsing everywhere.
  const visible = activeCats();
  const visibleSlugs = visible.map((c) => c.slug);
  // ?space=: only that tab's categories (a category from another tab overrides it). Stays also keeps only stay-like items.
  const space = isSpace(sp.space) && (!cat || tabCats(sp.space).some((c) => c.slug === cat.slug)) ? sp.space : undefined;
  const scopeSlugs = space ? tabCats(space).map((c) => c.slug) : visibleSlugs;
  const staysOnly = space === 'stays';
  const hiddenSub = (sector: string, name: string) => !!visible.find((c) => c.slug === sector)?.subs.some((s) => s.name === name && !s.active);
  const min = parseInt(sp.min || '', 10), max = parseInt(sp.max || '', 10), beds = parseInt(sp.beds || '', 10);
  const productOnly = !!(sp.sub || sp.stock === '1');
  const wantListings = !productOnly && (!cat || cat.allowListings) && (!cat || cat.active); // listings by verified businesses count as business
  const wantProducts = sp.seller !== 'private' && (!cat || cat.active) && !sp.tag;

  // ?store=<slug>: only this business's products and listings.
  const [store] = sp.store ? await db.select({ id: schema.businesses.id, ownerId: schema.businesses.ownerId, name: schema.businesses.name }).from(schema.businesses).where(and(eq(schema.businesses.slug, sp.store), publicBizCond())).limit(1) : [];
  let listings: ListingWithPhotos[] = [];
  if (wantListings) {
    // Reuse the listing search (all its filters), unpaginated.
    listings = (await searchListings({ ...sp, category: cat?.slug, sort: undefined, page: undefined }, { all: true })).items.filter((l) => scopeSlugs.includes(l.category) && (!staysOnly || isStayItem(l.category, l.priceUnit)));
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
      sp.sub ? eq(P.category, sp.sub) : undefined, sp.store ? eq(P.businessId, store?.id ?? '') : undefined, sp.district ? eq(B.district, sp.district) : undefined,
      Number.isFinite(min) ? gte(P.price, min) : undefined, Number.isFinite(max) ? lte(P.price, max) : undefined,
      sp.condition ? eq(P.condition, sp.condition) : undefined, sp.stock === '1' ? eq(P.stock, 'in_stock') : undefined,
      sp.mode === 'rent' ? inArray(P.priceUnit, RENT_UNITS) : undefined,
      sp.q ? or(like(P.title, `%${sp.q}%`), like(P.description, `%${sp.q}%`), like(P.brand, `%${sp.q}%`), like(P.category, `%${sp.q}%`), like(P.ref, `%${sp.q}%`), like(B.name, `%${sp.q}%`)) : undefined];
    let rows = await db.select({ p: P, slug: B.slug, name: B.name, verified: B.verified, district: B.district }).from(P).innerJoin(B, eq(B.id, P.businessId)).where(and(...conds)).limit(500);
    rows = rows.filter((r) => !hiddenSub(r.p.sector, r.p.category) && (!staysOnly || isStayItem(r.p.sector, r.p.priceUnit)));
    if (sp.mode === 'sale') rows = rows.filter((r) => !RENT_UNITS.includes(r.p.priceUnit));
    if (Number.isFinite(beds)) rows = rows.filter((r) => Number(productSpecs(r.p).find(([k]) => /^bedrooms?$/i.test(k))?.[1]) >= beds);
    products = rows.map((r) => ({ p: r.p, biz: { slug: r.slug, name: r.name, verified: r.verified, district: r.district } }));
  }

  let hits: Hit[] = [
    ...listings.map((l) => ({ kind: 'listing' as const, l, at: l.publishedAt?.getTime() ?? 0, boost: isPromoted(l) ? 2 : 0, price: l.price })),
    ...products.map(({ p, biz }) => ({ kind: 'product' as const, p, biz, at: p.createdAt.getTime(), boost: p.featured ? 1 : 0, price: p.price })),
  ];
  if (staysOnly) hits = await availableForStay(hits, parseStay(sp)); // dates, guests and minimum nights
  const byPrice = (dir: 1 | -1) => (a: Hit, b: Hit) => (a.price ?? (dir === 1 ? 1e15 : -1)) * dir - (b.price ?? (dir === 1 ? 1e15 : -1)) * dir;
  hits.sort(sp.sort === 'price_asc' ? byPrice(1) : sp.sort === 'price_desc' ? byPrice(-1) : sp.sort === 'new' ? (a, b) => b.at - a.at : (a, b) => b.boost - a.boost || b.at - a.at);
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  const pages = Math.max(1, Math.ceil(hits.length / PER_PAGE));
  return { storeName: store?.name ?? null, total: hits.length, listings: listings.length, products: products.length, page, pages, items: hits.slice((page - 1) * PER_PAGE, page * PER_PAGE) };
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
