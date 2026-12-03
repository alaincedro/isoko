import { windowCond } from './onlineWindow';
import { and, eq, gt, gte, isNull, like, lte, notInArray, or, type SQL } from 'drizzle-orm';
import { db, schema } from './db';
import { parseJson } from './util';
import type { Listing, Photo } from '@/db/schema';

const L = schema.listings;
export type SearchParams = { q?: string; category?: string; sub?: string; mode?: string; district?: string; min?: string; max?: string; beds?: string; verified?: string; tag?: string; seller?: string; condition?: string; stock?: string; store?: string; sort?: string; page?: string;
  /** Restaurants: open=1 (open now), delivery=1 (delivers; to `district` when set), pickup=1. */ open?: string; delivery?: string; pickup?: string;
  /** Buying format: auction | bin (fixed price, or an auction whose Buy It Now is still open). */ format?: string;
  /** Door: market | stays. /search always resolves one (src/lib/space.ts); absent only on a store's own search. */ space?: string;
  /** Stays destination (DESTINATIONS in config): one or more districts. */ dest?: string;
  /** How you get it (HOW_GET in config): book | protect | auction | order | contact. */ get?: string;
  /** Stays only, YYYY-MM-DD and a head count. Kept in the URL; availability filtering arrives in step 2 (see src/lib/stays.ts). */ checkin?: string; checkout?: string; guests?: string };
export const PAGE_SIZE = 12;
export type ListingWithPhotos = Listing & { photos: Photo[] };
export const isPromoted = (l: { promotedUntil: Date | null }) => !!l.promotedUntil && l.promotedUntil > new Date();
export const activeTag = (l: { promotedUntil: Date | null; tag: string | null }) => (isPromoted(l) ? l.tag : null);
// Live = published, not expired, and the owner is not suspended.
export const liveCond = () => and(eq(L.status, 'LIVE'), or(isNull(L.expiresAt), gt(L.expiresAt, new Date())), windowCond(L.onlineFrom, L.onlineUntil), notInArray(L.ownerId, db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.suspended, true))))!;

export async function searchListings(sp: SearchParams, opts: { all?: boolean } = {}) {
  const conds: (SQL | undefined)[] = [liveCond()];
  if (sp.category) conds.push(eq(L.category, sp.category));
  if (sp.mode === 'sale' || sp.mode === 'rent') conds.push(eq(L.mode, sp.mode));
  if (sp.district) conds.push(eq(L.district, sp.district));
  if (sp.verified === '1') conds.push(eq(L.verified, true));
  if (sp.beds) conds.push(gte(L.bedrooms, parseInt(sp.beds, 10) || 0));
  const min = parseInt(sp.min || '', 10), max = parseInt(sp.max || '', 10);
  if (Number.isFinite(min)) conds.push(gte(L.price, min));
  if (Number.isFinite(max)) conds.push(lte(L.price, max));
  if (sp.q) { const q = `%${sp.q}%`; conds.push(or(like(L.title, q), like(L.description, q), like(L.district, q), like(L.ref, q))); }
  const rows: ListingWithPhotos[] = await db.query.listings.findMany({ where: and(...conds), with: { photos: { orderBy: (p, { asc }) => [asc(p.position)], limit: 1 } }, limit: 500 });
  // tag=deals: every live deal (Urgent and Quick deal), the Deals page; otherwise one tag.
  const filtered = sp.tag ? rows.filter((l) => (sp.tag === 'deals' ? !!activeTag(l) : activeTag(l) === sp.tag)) : rows;
  const byDate = (a: ListingWithPhotos, b: ListingWithPhotos) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0);
  filtered.sort(sp.sort === 'price_asc' ? (a, b) => (a.price ?? 1e15) - (b.price ?? 1e15) : sp.sort === 'price_desc' ? (a, b) => (b.price ?? -1) - (a.price ?? -1) : (a, b) => Number(isPromoted(b)) - Number(isPromoted(a)) || byDate(a, b));
  if (opts.all) return { total: filtered.length, page: 1, pages: 1, items: filtered };
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  return { total: filtered.length, page, pages: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), items: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

export function metaLine(l: { category: string; bedrooms: number | null; bathrooms: number | null; sizeSqm: number | null; attrs: string }) {
  const a = parseJson<Record<string, string>>(l.attrs, {});
  const parts: string[] = [];
  if (l.category === 'home') { if (l.bedrooms) parts.push(`${l.bedrooms} bed`); if (l.bathrooms) parts.push(`${l.bathrooms} bath`); if (l.sizeSqm) parts.push(`${l.sizeSqm} m²`); }
  else if (l.category === 'land') { if (l.sizeSqm) parts.push(`${l.sizeSqm} m²`); if (a.titleDeed) parts.push('title deed ready'); }
  else { for (const k of ['make', 'year', 'condition', 'transmission', 'mileage']) if (a[k]) parts.push(String(a[k])); }
  return parts.join(' · ');
}
