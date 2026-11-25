import { and, eq, gt, inArray, lt } from 'drizzle-orm';
import { MAX_GUESTS, NIGHTLY_LISTING_CATS, NIGHTLY_UNITS, STAY_CALENDAR_DAYS } from './config';
import { catBySlug, loadCatalog } from './catalog';
import { db, schema } from './db';

/**
 * Stays: dates and guests from the search box (?checkin=YYYY-MM-DD&checkout=YYYY-MM-DD&guests=N).
 * Search drops stays that are blocked or booked for any of those nights, too small for the guests, or need more nights.
 */
export type StayQuery = { checkin?: string; checkout?: string; nights: number; guests?: number; label: string };

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const day = (s?: string) => (s && ISO.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) ? s : undefined);
const fmt = (s: string) => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function parseStay(sp: { checkin?: string; checkout?: string; guests?: string }): StayQuery {
  let checkin = day(sp.checkin), checkout = day(sp.checkout);
  if (checkin && checkout && checkout <= checkin) checkout = undefined; // check-out must be after check-in
  const nights = checkin && checkout ? Math.round((Date.parse(checkout) - Date.parse(checkin)) / 86_400_000) : 0;
  const g = parseInt(sp.guests || '', 10);
  const guests = Number.isFinite(g) && g > 0 ? Math.min(g, MAX_GUESTS) : undefined;
  const dates = checkin && checkout ? `${fmt(checkin)} – ${fmt(checkout)}` : checkin ? `From ${fmt(checkin)}` : '';
  const label = [dates, nights ? `${nights} night${nights === 1 ? '' : 's'}` : '', guests ? `${guests} guest${guests === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');
  return { checkin, checkout, nights, guests, label };
}

/** WhatsApp line for the chosen dates: " Is it free from 12 Dec to 15 Dec (3 nights) for 2 guests?" ('' without dates). */
export function stayAsk(params: URLSearchParams) {
  const q = parseStay({ checkin: params.get('checkin') ?? undefined, checkout: params.get('checkout') ?? undefined, guests: params.get('guests') ?? undefined });
  if (!q.checkin || !q.checkout) return '';
  return ` Is it free from ${fmt(q.checkin)} to ${fmt(q.checkout)} (${q.nights} night${q.nights === 1 ? '' : 's'})${q.guests ? ` for ${q.guests} guest${q.guests === 1 ? '' : 's'}` : ''}?`;
}

/** Is this item a stay? Anything in a Stays category, plus homes let by the night or day. */
export const isStayItem = (category: string, priceUnit: string) =>
  catBySlug(category)?.space === 'stays' || (NIGHTLY_LISTING_CATS.includes(category) && NIGHTLY_UNITS.includes(priceUnit));

/** A stay priced per night or day: gets the guest calendar and a total for the chosen dates. */
export const isNightlyStay = (category: string, priceUnit: string) => isStayItem(category, priceUnit) && NIGHTLY_UNITS.includes(priceUnit);

// ---- dates (YYYY-MM-DD, UTC so a night never shifts with the server's time zone)
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const nightsOf = (start: string, end: string) => { const out: string[] = []; for (let d = start; d < end; d = addDays(d, 1)) out.push(d); return out; };

export type StayKind = 'listing' | 'product';
export type StayRef = { kind: StayKind; id: string };

/** Blocks (host-blocked or booked) that touch [from, to). */
export async function blocksFor(items: StayRef[], from: string, to: string) {
  if (!items.length) return [];
  const B = schema.stayBlocks;
  const kinds = [...new Set(items.map((i) => i.kind))];
  const rows = await db.select().from(B).where(and(inArray(B.itemKind, kinds), inArray(B.itemId, items.map((i) => i.id)), lt(B.start, to), gt(B.end, from)));
  return rows;
}

/** Nights a stay can't be booked, from today for the calendar horizon (or the given range). */
export async function unavailableNights(item: StayRef, from = todayISO(), to = addDays(todayISO(), STAY_CALENDAR_DAYS)) {
  const rows = await blocksFor([item], from, to);
  const set = new Set<string>();
  for (const r of rows) for (const n of nightsOf(r.start > from ? r.start : from, r.end < to ? r.end : to)) set.add(n);
  return { nights: [...set].sort(), booked: rows.filter((r) => r.kind !== 'blocked').flatMap((r) => nightsOf(r.start, r.end)) };
}

/** Why a stay can't take this search, or null when it can. Capacity left empty by the host is treated as "fits". */
export function stayProblem(x: { maxGuests: number | null; minNights: number | null }, q: StayQuery, taken: boolean): string | null {
  if (taken) return 'Not available for your dates';
  if (q.guests && x.maxGuests && q.guests > x.maxGuests) return `Sleeps up to ${x.maxGuests}`;
  if (q.nights && x.minNights && q.nights < x.minNights) return `Minimum ${x.minNights} nights`;
  return null;
}

/** Search filter: keep stays free for every night in [checkin, checkout), big enough for `guests`, and allowing that many nights. */
type StayFields = { id: string; maxGuests: number | null; minNights: number | null; priceUnit: string };
export async function availableForStay<T extends { kind: 'listing'; l: StayFields } | { kind: 'product'; p: StayFields }>(items: T[], q: StayQuery): Promise<T[]> {
  if (!q.guests && !(q.checkin && q.checkout)) return items;
  // With dates or guests, only things you stay in by the night or day (not packages or one-off events).
  items = items.filter((h) => NIGHTLY_UNITS.includes((h.kind === 'listing' ? h.l : h.p).priceUnit));
  const refs = items.map((h) => (h.kind === 'listing' ? { kind: 'listing' as const, id: h.l.id } : { kind: 'product' as const, id: h.p.id }));
  const taken = new Set(q.checkin && q.checkout ? (await blocksFor(refs, q.checkin, q.checkout)).map((b) => b.itemKind + ':' + b.itemId) : []);
  return items.filter((h) => { const x = h.kind === 'listing' ? h.l : h.p; return !stayProblem(x, q, taken.has(h.kind + ':' + x.id)); });
}

/**
 * Host calendar: block or open the nights [start, end). Rewrites the item's host blocks as merged ranges.
 * Booked nights (step 3) are never touched here.
 */
export async function setNights(item: StayRef, start: string, end: string, open: boolean) {
  const B = schema.stayBlocks;
  const mine = and(eq(B.itemKind, item.kind), eq(B.itemId, item.id), eq(B.kind, 'blocked'));
  const rows = await db.select().from(B).where(mine);
  const set = new Set(rows.flatMap((r) => nightsOf(r.start, r.end)));
  for (const n of nightsOf(start, end)) { if (open) set.delete(n); else set.add(n); }
  const today = todayISO();
  const nights = [...set].filter((n) => n >= today).sort(); // past blocks drop off
  const ranges: [string, string][] = [];
  for (const n of nights) { const last = ranges[ranges.length - 1]; if (last && last[1] === n) last[1] = addDays(n, 1); else ranges.push([n, addDays(n, 1)]); }
  await db.transaction(async (tx) => {
    await tx.delete(B).where(mine);
    if (ranges.length) await tx.insert(B).values(ranges.map(([s, e]) => ({ itemKind: item.kind, itemId: item.id, start: s, end: e, kind: 'blocked' })));
  });
}

/** The stay this user may manage: their own listing, or a product of their business. */
export async function ownStay(kind: string, ref: string, userId: string) {
  await loadCatalog();
  if (kind === 'listing') {
    const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, userId))).limit(1);
    if (!l || l.status === 'REMOVED' || !isNightlyStay(l.category, l.priceUnit)) return null;
    return { kind: 'listing' as StayKind, id: l.id, ref: l.ref, title: l.title, maxGuests: l.maxGuests, minNights: l.minNights, publicHref: `/listings/${l.ref}`, editHref: `/account/listings/${l.ref}` };
  }
  if (kind === 'product') {
    const [r] = await db.select({ p: schema.products, slug: schema.businesses.slug }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId))
      .where(and(eq(schema.products.ref, ref), eq(schema.businesses.ownerId, userId))).limit(1);
    if (!r || r.p.status === 'REMOVED' || !isNightlyStay(r.p.sector, r.p.priceUnit)) return null;
    return { kind: 'product' as StayKind, id: r.p.id, ref: r.p.ref, title: r.p.title, maxGuests: r.p.maxGuests, minNights: r.p.minNights, publicHref: `/b/${r.slug}/p/${r.p.ref}`, editHref: `/account/business/products/${r.p.ref}` };
  }
  return null;
}

