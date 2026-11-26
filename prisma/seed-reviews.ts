import { eq } from 'drizzle-orm';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import * as s from '../src/db/schema';

/**
 * Demo stays that already happened, with two-way reviews, so ratings show on cards and stay pages.
 * Plus one stay that ended two days ago with no reviews yet (Eric at the Musanze house), to try writing one.
 * Safe to run twice: skips bookings whose ref exists. Run alone with `npx tsx prisma/seed-reviews.ts`.
 */
type Demo = { ref: string; kind: 'listing' | 'product'; item: string; guest: string; daysAgo: number; nights: number; guests: number; g?: [number, string]; h?: [number, string]; reply?: string };
const DEMOS: Demo[] = [
  { ref: 'BK-100101', kind: 'listing', item: 'H-1201', guest: 'eric', daysAgo: 40, nights: 3, guests: 2, g: [5, 'Spotless cottage with a lovely garden, a short walk to the beach. Aline left fresh bread for breakfast and answered every message within minutes.'], h: [5, 'Eric and his wife were wonderful guests, left the cottage tidy and kept us updated on their arrival.'], reply: 'Murakoze Eric, you are welcome back any time!' },
  { ref: 'BK-100102', kind: 'listing', item: 'H-1201', guest: 'claire', daysAgo: 25, nights: 2, guests: 3, g: [5, 'Exactly like the photos. Quiet, clean, hot water all day and a view of the lake from the garden. Perfect for a family weekend.'], h: [5, 'Claire was friendly and respectful of the house rules. Highly recommended.'] },
  { ref: 'BK-100103', kind: 'listing', item: 'H-1201', guest: 'jeanclaude', daysAgo: 12, nights: 4, guests: 2, g: [4, 'Great place and a very helpful host. The Wi-Fi was slow in the evenings, otherwise everything was as described.'], h: [5, 'Easy to host and communicated well. Thank you!'], reply: 'Thanks Jean Claude, we have upgraded the internet since your stay.' },
  { ref: 'BK-100104', kind: 'product', item: 'Deluxe double room with lake view', guest: 'sandrine', daysAgo: 30, nights: 2, guests: 2, g: [5, 'Beautiful room right on the lake, great breakfast and friendly staff. Check-in took two minutes.'], h: [5, 'A pleasure to welcome. Come back soon!'] },
  { ref: 'BK-100105', kind: 'product', item: 'Deluxe double room with lake view', guest: 'eric', daysAgo: 18, nights: 1, guests: 2, g: [4, 'Comfortable bed and a fantastic view. The restaurant was busy so dinner was slow, but the staff were apologetic and kind.'], h: [5, 'Polite and on time. Welcome back.'] },
  { ref: 'BK-100106', kind: 'product', item: 'Deluxe double room with lake view', guest: 'claire', daysAgo: 9, nights: 2, guests: 2, g: [5, 'Our anniversary weekend was perfect. Lake view, quiet room, and they surprised us with flowers.'], h: [5, 'Lovely guests, thank you for choosing us.'] },
  { ref: 'BK-100107', kind: 'listing', item: 'H-1203', guest: 'eric', daysAgo: 6, nights: 4, guests: 6 }, // ended 2 days ago: in the review window, nothing written yet
];

export async function seedStayReviews(db: LibSQLDatabase<typeof s>) {
  const day = 864e5, iso = (n: number) => new Date(Date.now() - n * day).toISOString().slice(0, 10);
  const user = async (u: string) => (await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.username, u)).limit(1))[0]?.id;
  for (const d of DEMOS) {
    if ((await db.select({ id: s.bookings.id }).from(s.bookings).where(eq(s.bookings.ref, d.ref)).limit(1)).length) continue;
    const item = d.kind === 'listing'
      ? (await db.select({ id: s.listings.id, host: s.listings.ownerId, price: s.listings.price }).from(s.listings).where(eq(s.listings.ref, d.item)).limit(1))[0]
      : (await db.select({ id: s.products.id, host: s.businesses.ownerId, price: s.products.price }).from(s.products).innerJoin(s.businesses, eq(s.businesses.id, s.products.businessId)).where(eq(s.products.title, d.item)).limit(1))[0];
    const guestId = await user(d.guest);
    if (!item?.host || !item.price || !guestId) continue;
    const checkin = iso(d.daysAgo), checkout = iso(d.daysAgo - d.nights), subtotal = item.price * d.nights;
    const host_only = false, guestFee = Math.round(subtotal * 0.1), hostFee = Math.round(subtotal * 0.03);
    const when = new Date(Date.now() - (d.daysAgo + 7) * day), out = new Date(Date.now() - (d.daysAgo - d.nights) * day);
    const [b] = await db.insert(s.bookings).values({ ref: d.ref, itemKind: d.kind, itemId: item.id, guestId, hostId: item.host, checkin, checkout, nights: d.nights, guests: d.guests,
      nightly: item.price, subtotal, guestFee: host_only ? 0 : guestFee, hostFee, feeModel: 'split', total: subtotal + guestFee, payout: subtotal - hostFee, policy: 'moderate',
      guestPhone: '+250788000012', method: 'MTN_MOMO', payoutPhone: '+250788000011', payoutMethod: 'MTN_MOMO', status: 'COMPLETED',
      payoutAmount: subtotal - hostFee, payoutStatus: 'PAID', payoutRef: 'SEED', createdAt: when, updatedAt: out }).returning();
    await db.insert(s.stayBlocks).values({ itemKind: d.kind, itemId: item.id, start: checkin, end: checkout, kind: 'booked', bookingId: b.id, note: d.ref });
    await db.insert(s.bookingEvents).values([{ bookingId: b.id, status: 'COMPLETED', note: 'Demo stay (seed).', actor: 'system', createdAt: out }]);
    const scores = (n: number, keys: string[]) => JSON.stringify(Object.fromEntries(keys.map((k, i) => [k, Math.max(1, Math.min(5, n - (i === 2 && n === 4 ? 1 : 0)))])));
    if (d.g) await db.insert(s.reviews).values({ bookingId: b.id, by: 'guest', authorId: guestId, subjectId: item.host, itemKind: d.kind, itemId: item.id, rating: d.g[0],
      scores: scores(d.g[0], ['cleanliness', 'accuracy', 'checkin', 'communication', 'location', 'value']), comment: d.g[1], response: d.reply ?? null, responseAt: d.reply ? out : null, status: 'PUBLISHED', publishedAt: out, createdAt: out });
    if (d.h) await db.insert(s.reviews).values({ bookingId: b.id, by: 'host', authorId: item.host, subjectId: guestId, itemKind: d.kind, itemId: item.id, rating: d.h[0],
      scores: scores(d.h[0], ['cleanliness', 'communication', 'rules']), comment: d.h[1], status: 'PUBLISHED', publishedAt: out, createdAt: out });
  }
}

// `npx tsx prisma/seed-reviews.ts`: add the demo stays to an existing database without reseeding.
if (process.argv[1]?.endsWith('seed-reviews.ts')) {
  (async () => {
    const { createClient } = await import('@libsql/client');
    const { drizzle } = await import('drizzle-orm/libsql');
    await seedStayReviews(drizzle(createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN }), { schema: s }));
    console.log('Demo stays and reviews added.');
  })();
}
