import { and, desc, eq, inArray, gte } from 'drizzle-orm';
import { db, schema } from './db';
import { sendMessage } from './messages';
import { rwf } from './util';
import type { Conversation } from '@/db/schema';

const O = schema.offers;
export const offerText = (kind: 'offer' | 'counter' | 'accepted' | 'declined', amount: number, qty?: number | null) =>
  ({ offer: 'Offer', counter: 'Counter-offer', accepted: 'Offer accepted', declined: 'Offer declined' })[kind] + `: ${rwf(amount)}${qty && qty > 1 ? ` each for ${qty}` : ''}`;

/** A new offer replaces any pending one in the conversation, then posts a line in the thread (and the usual text alert). */
export async function placeOffer(c: Conversation, fromId: string, amount: number, qty: number | null, counter = false) {
  await db.update(O).set({ status: counter ? 'COUNTERED' : 'REPLACED' }).where(and(eq(O.conversationId, c.id), eq(O.status, 'PENDING')));
  await db.insert(O).values({ conversationId: c.id, fromId, toId: fromId === c.buyerId ? c.sellerId : c.buyerId, amount, qty });
  await sendMessage(c, fromId, offerText(counter ? 'counter' : 'offer', amount, qty));
}

export const offersIn = (conversationId: string) => db.select().from(O).where(eq(O.conversationId, conversationId)).orderBy(desc(O.createdAt));

/**
 * Seller profile numbers (Alibaba supplier cards): time on IsokoX, share of conversations answered and typical first
 * reply time, over the last 90 days. Rate and time only once there are 3 or more conversations, so one slow day doesn't define anyone.
 */
export async function sellerStats(userId: string) {
  const [u] = await db.select({ since: schema.users.createdAt }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  const convs = await db.select({ id: schema.conversations.id, buyer: schema.conversations.buyerId }).from(schema.conversations)
    .where(and(eq(schema.conversations.sellerId, userId), gte(schema.conversations.createdAt, new Date(Date.now() - 90 * 864e5)))).limit(300);
  const msgs = convs.length ? await db.select({ c: schema.messages.conversationId, from: schema.messages.senderId, at: schema.messages.createdAt }).from(schema.messages).where(inArray(schema.messages.conversationId, convs.map((c) => c.id))).orderBy(schema.messages.createdAt) : [];
  let asked = 0, answered = 0; const waits: number[] = [];
  for (const c of convs) {
    const m = msgs.filter((x) => x.c === c.id);
    const q = m.find((x) => x.from === c.buyer); if (!q) continue;
    asked++;
    const a = m.find((x) => x.from === userId && x.at >= q.at);
    if (a) { answered++; waits.push(a.at.getTime() - q.at.getTime()); }
  }
  waits.sort((a, b) => a - b);
  const median = waits.length ? waits[Math.floor(waits.length / 2)] : null;
  return { since: u?.since ?? null, rate: asked >= 3 ? Math.round((answered / asked) * 100) : null, replyMs: asked >= 3 ? median : null };
}

export const replyLabel = (ms: number) => (ms < 36e5 ? 'within an hour' : ms < 864e5 ? `within ${Math.ceil(ms / 36e5)} h` : `within ${Math.ceil(ms / 864e5)} days`);
