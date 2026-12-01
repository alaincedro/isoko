import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from './db';
import { REVIEWS, REVIEW_CATEGORIES, STAY_BOOKING } from './config';
import { sendSms } from './sms';
import { parseJson } from './util';
import type { Booking, Review } from '@/db/schema';

/**
 * Two-way reviews after a stay, Airbnb-style and double-blind:
 *  - From check-out, the guest reviews the stay (overall + six categories) and the host reviews the guest (overall + three).
 *  - A review stays hidden (WAITING) until the other side has written theirs, or the window closes; then both publish.
 *  - The reviewed side may reply publicly once. Staff can hide a review that breaks the rules (Admin → Reviews).
 * Only completed stays can be reviewed, so every review comes from a real, paid booking.
 */
const R = schema.reviews;
export type By = 'guest' | 'host';
const SITE = () => process.env.SITE_URL || 'http://localhost:3000';

export const windowOf = (b: Pick<Booking, 'checkout'>) => {
  const opens = new Date(`${b.checkout}T11:00:00${STAY_BOOKING.tz}`);
  return { opens, closes: new Date(opens.getTime() + REVIEWS.windowDays * 864e5) };
};
/** Can this side write a review for this booking now? */
export function reviewOpen(b: Booking, now = new Date()) {
  const w = windowOf(b);
  return b.status === 'COMPLETED' && now >= w.opens && now < w.closes;
}
export const reviewsFor = (bookingId: string) => db.select().from(R).where(eq(R.bookingId, bookingId));

async function publish(ids: string[]) {
  if (ids.length) await db.update(R).set({ status: 'PUBLISHED', publishedAt: new Date() }).where(and(inArray(R.id, ids), eq(R.status, 'WAITING')));
}

export async function submitReview(b: Booking, by: By, authorId: string, v: { rating: number; scores: Record<string, number>; comment: string; privateNote: string }) {
  if (!reviewOpen(b)) return { error: 'closed' };
  const mine = await reviewsFor(b.id);
  if (mine.some((r) => r.by === by)) return { error: 'done' };
  const [r] = await db.insert(R).values({ bookingId: b.id, by, authorId, subjectId: by === 'guest' ? b.hostId : b.guestId, itemKind: b.itemKind, itemId: b.itemId,
    rating: v.rating, scores: JSON.stringify(v.scores), comment: v.comment, privateNote: v.privateNote || null }).returning();
  const other = mine.find((x) => x.by !== by);
  if (other) await publish([r.id, other.id]); // both written: publish together
  else {
    const phone = by === 'guest' ? b.payoutPhone : b.guestPhone;
    if (phone) await sendSms(phone, `IsokoX: your ${by === 'guest' ? 'guest' : 'host'} reviewed stay ${b.ref}. Write yours to read it: ${SITE()}/bookings/${b.id}/review`).catch(() => {});
  }
  return { review: r, published: !!other };
}

/** Publish reviews whose window has closed without the other side. Runs with the booking sweep. */
export async function sweepReviews() {
  const waiting = await db.select({ id: R.id, checkout: schema.bookings.checkout }).from(R).innerJoin(schema.bookings, eq(schema.bookings.id, R.bookingId)).where(eq(R.status, 'WAITING'));
  await publish(waiting.filter((w) => windowOf(w).closes <= new Date()).map((w) => w.id));
}

export async function respondToReview(id: string, userId: string, text: string) {
  const [r] = await db.select().from(R).where(eq(R.id, id)).limit(1);
  if (!r || r.subjectId !== userId || r.status !== 'PUBLISHED' || r.response) return false;
  await db.update(R).set({ response: text, responseAt: new Date() }).where(eq(R.id, id));
  return true;
}

// ---- ratings
export type Rating = { avg: number | null; count: number; cats: Record<string, number> };
function summarise(rows: Pick<Review, 'rating' | 'scores'>[], by: By): Rating {
  const count = rows.length;
  const avg = count ? rows.reduce((a, r) => a + r.rating, 0) / count : null;
  const cats: Record<string, number> = {};
  for (const [k] of REVIEW_CATEGORIES[by]) {
    const vals = rows.map((r) => parseJson<Record<string, number>>(r.scores, {})[k]).filter((x): x is number => typeof x === 'number');
    if (vals.length) cats[k] = vals.reduce((a, x) => a + x, 0) / vals.length;
  }
  return { avg, count, cats };
}
/** A stay's rating and its published guest reviews (newest first). */
export async function stayReviews(kind: string, itemId: string) {
  const rows = await db.query.reviews.findMany({ where: and(eq(R.itemKind, kind), eq(R.itemId, itemId), eq(R.by, 'guest'), eq(R.status, 'PUBLISHED')), with: { author: { columns: { name: true, username: true } }, booking: { columns: { checkout: true } } }, orderBy: desc(R.publishedAt) });
  return { rating: summarise(rows, 'guest'), rows };
}
/** Ratings for many stays at once (cards). Key: "listing:<id>" / "product:<id>". */
export async function ratingsFor(items: { kind: string; id: string }[]) {
  const m = new Map<string, Rating>();
  if (!items.length) return m;
  const rows = await db.select({ kind: R.itemKind, id: R.itemId, rating: R.rating, scores: R.scores }).from(R)
    .where(and(eq(R.by, 'guest'), eq(R.status, 'PUBLISHED'), inArray(R.itemId, items.map((i) => i.id))));
  const groups = new Map<string, typeof rows>();
  for (const r of rows) { const k = r.kind + ':' + r.id; groups.set(k, [...(groups.get(k) ?? []), r]); }
  for (const [k, g] of groups) m.set(k, summarise(g, 'guest'));
  return m;
}
/** How hosts rated someone as a guest (shown to hosts on booking requests). */
export async function guestRating(userId: string) {
  const rows = await db.select({ rating: R.rating, scores: R.scores }).from(R).where(and(eq(R.subjectId, userId), eq(R.by, 'host'), eq(R.status, 'PUBLISHED')));
  return summarise(rows, 'host');
}
/** 4.86, 4.9, 5.0 (Airbnb style). */
export const fmtAvg = (r: Rating) => { if (r.avg == null) return ''; const two = r.avg.toFixed(2); return two.endsWith('0') ? r.avg.toFixed(1) : two; };
export const showAvg = (r?: Rating | null) => !!r && r.count >= REVIEWS.minForAverage && r.avg != null;
