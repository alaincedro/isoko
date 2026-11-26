import { eq } from 'drizzle-orm';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import * as s from '../src/db/schema';
import { priceFrom, standings } from '../src/lib/auctions';

/**
 * Demo auctions with bids, so the Ending soon row, cards, bid boxes, bid histories, account tabs and Admin → Auctions have
 * something to show. One just ended and waits for its winner (aline) to pay. Safe to run twice: skips refs that exist.
 * Run alone with `npx tsx prisma/seed-auctions.ts`.
 */
type Demo = { ref: string; kind: 'listing' | 'product'; item: string; start: number; reserve?: number; buyNow?: number; days: number; endsInMin: number; bids: [string, number, number][]; watchers?: string[] };
// bids: [username, maximum, minutes after the start]
const DEMOS: Demo[] = [
  { ref: 'A-500101', kind: 'listing', item: 'V-0554', start: 9_000_000, reserve: 12_000_000, days: 7, endsInMin: 135, bids: [['eric', 9_500_000, 600], ['claire', 11_000_000, 2400], ['jeanclaude', 12_500_000, 5200], ['eric', 12_200_000, 8900]], watchers: ['aline', 'sandrine'] },
  { ref: 'A-500102', kind: 'listing', item: 'E-0233', start: 400_000, buyNow: 900_000, days: 5, endsInMin: 60 * 26, bids: [['eric', 520_000, 300], ['sandrine', 610_000, 1900]], watchers: ['aline'] },
  { ref: 'A-500103', kind: 'product', item: 'P-10024', start: 300_000, reserve: 500_000, buyNow: 650_000, days: 5, endsInMin: 60 * 76, bids: [['aline', 350_000, 400]], watchers: ['eric'] },
  { ref: 'A-500104', kind: 'product', item: 'P-10016', start: 150_000, days: 3, endsInMin: 60 * 20, bids: [] },
  { ref: 'A-500105', kind: 'listing', item: 'F-0129', start: 250_000, days: 3, endsInMin: -60, bids: [['sandrine', 300_000, 500], ['aline', 330_000, 2800]] }, // ended an hour ago: aline won, has to pay
];

export async function seedAuctions(db: LibSQLDatabase<typeof s>) {
  const user = async (u: string) => (await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.username, u)).limit(1))[0]?.id;
  for (const d of DEMOS) {
    if ((await db.select({ id: s.auctions.id }).from(s.auctions).where(eq(s.auctions.ref, d.ref)).limit(1)).length) continue;
    const item = d.kind === 'listing'
      ? (await db.select({ id: s.listings.id, seller: s.listings.ownerId, title: s.listings.title }).from(s.listings).where(eq(s.listings.ref, d.item)).limit(1))[0]
      : (await db.select({ id: s.products.id, seller: s.businesses.ownerId, title: s.products.title }).from(s.products).innerJoin(s.businesses, eq(s.businesses.id, s.products.businessId)).where(eq(s.products.ref, d.item)).limit(1))[0];
    if (!item?.seller) continue;
    const endsAt = new Date(Date.now() + d.endsInMin * 6e4), startsAt = new Date(endsAt.getTime() - d.days * 864e5);
    const [a] = await db.insert(s.auctions).values({ ref: d.ref, itemKind: d.kind, itemId: item.id, sellerId: item.seller, title: item.title, startPrice: d.start, reserve: d.reserve ?? null, buyNow: d.buyNow ?? null,
      durationDays: d.days, startsAt, endsAt, status: 'LIVE', price: d.start, createdAt: startsAt, updatedAt: startsAt }).returning();
    await db.insert(s.auctionEvents).values({ auctionId: a.id, status: 'LIVE', note: 'Demo auction (seed).', actor: 'system', createdAt: startsAt });
    for (const [u, max, min] of d.bids) { const id = await user(u); if (id) await db.insert(s.bids).values({ auctionId: a.id, bidderId: id, maxAmount: max, createdAt: new Date(startsAt.getTime() + min * 6e4) }); }
    for (const w of d.watchers ?? []) { const id = await user(w); if (id) await db.insert(s.watches).values({ userId: id, auctionId: a.id }).onConflictDoNothing(); }
    const bids = await db.select().from(s.bids).where(eq(s.bids.auctionId, a.id));
    const ranks = standings(bids), price = priceFrom(a, ranks);
    const ended = d.endsInMin < 0 && ranks[0];
    await db.update(s.auctions).set({ price, bidCount: bids.length, bidders: ranks.length, leaderId: ranks[0]?.bidderId ?? null, leaderMax: ranks[0]?.max ?? null,
      ...(ended ? { status: 'AWAITING_PAYMENT', outcome: 'sold', winnerId: ranks[0].bidderId, winningPrice: price, endedAt: endsAt, payBy: new Date(endsAt.getTime() + 48 * 3.6e6) } : {}) }).where(eq(s.auctions.id, a.id));
    if (ended) await db.insert(s.auctionEvents).values({ auctionId: a.id, status: 'AWAITING_PAYMENT', note: `Auction ended. Won for RWF ${price.toLocaleString('en-US')}.`, actor: 'system', createdAt: endsAt });
    if (d.kind === 'listing') await db.update(s.listings).set({ price, priceUnit: 'once' }).where(eq(s.listings.id, item.id));
    else await db.update(s.products).set({ price, priceUnit: 'once' }).where(eq(s.products.id, item.id));
  }
}

if (process.argv[1]?.endsWith('seed-auctions.ts')) {
  (async () => {
    const { createClient } = await import('@libsql/client');
    const { drizzle } = await import('drizzle-orm/libsql');
    await seedAuctions(drizzle(createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN }), { schema: s }));
    console.log('Demo auctions added.');
  })();
}
