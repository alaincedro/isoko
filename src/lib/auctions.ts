import { randomInt } from 'crypto';
import { and, asc, desc, eq, inArray, lt, lte, sql } from 'drizzle-orm';
import { db, schema } from './db';
import { gateway, markPaid } from './payments';
import { sendSms } from './sms';
import { AUCTION, PROTECT, auctionFee, bidIncrement, inAuctionLaunchOffer, protectMode } from './config';
import { liveCond } from './listings';
import { liveProductCond } from './business';
import { rwf } from './util';
import type { Auction, Bid } from '@/db/schema';

/**
 * Auctions, the eBay way. Screens call these functions; nothing else changes an auction or moves its money.
 *
 *  SCHEDULED → LIVE (the item goes live: listings after verification, products at once; endsAt = start + duration, hard close)
 *  LIVE → AWAITING_PAYMENT (ended with a winner at or above the reserve, or Buy It Now) | ENDED (no bids / reserve not met) | CANCELLED (staff)
 *  AWAITING_PAYMENT → PAID (winner paid: IsokoX Protect for homes, land and vehicles; direct for the rest; or the seller confirms an offline payment)
 *                   → OFFERED (winner didn't pay within payHours: second-chance offer to the next-highest bidder at their maximum)
 *  OFFERED → AWAITING_PAYMENT (accepted) | OFFERED (declined or lapsed: next bidder) | ENDED (nobody left: outcome "unpaid")
 *
 * Proxy bidding: each bid stores a hidden maximum. The visible price is the second-highest maximum plus one increment
 * (BID_INCREMENTS), capped at the leader's maximum; equal maximums go to the earlier bid; a leader at or above the
 * reserve is raised to the reserve at once.
 */
const A = schema.auctions, Bd = schema.bids;
const SITE = () => process.env.SITE_URL || 'http://localhost:3000';
export const OPEN_AUCTION = ['SCHEDULED', 'LIVE'];
export const AUCTION_STATUS: Record<string, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info' | 'primary' }> = {
  SCHEDULED: { label: 'Starts when the listing is live', tone: 'warning' }, LIVE: { label: 'Live', tone: 'success' },
  AWAITING_PAYMENT: { label: 'Waiting for payment', tone: 'warning' }, OFFERED: { label: 'Second-chance offer', tone: 'info' },
  PAID: { label: 'Sold and paid', tone: 'success' }, ENDED: { label: 'Ended, not sold', tone: 'neutral' }, CANCELLED: { label: 'Cancelled', tone: 'danger' },
};
export const OUTCOME: Record<string, string> = { sold: 'Sold to the highest bidder', buy_now: 'Bought with Buy It Now', second_chance: 'Sold on a second-chance offer', reserve_not_met: 'Reserve not met', no_bids: 'No bids', unpaid: 'Winner did not pay', cancelled: 'Cancelled by IsokoX' };
export const CANCEL_REASONS = ['Suspected shill bidding (seller or a friend bidding)', 'Bidder account looks fake or compromised', 'Item is not as described or not available', 'Seller asked to cancel before any bids', 'Breaks the IsokoX auction rules', 'Mistake in the price or details'];

// ---- reading
export const getAuction = async (id: string) => (await db.select().from(A).where(eq(A.id, id)).limit(1))[0];
/** The newest auction for each item (an item can be relisted). Key: "listing:<id>" | "product:<id>". */
export async function latestAuctions(items: { kind: 'listing' | 'product'; id: string }[]) {
  const out = new Map<string, Auction>();
  if (!items.length) return out;
  const rows = await db.select().from(A).where(inArray(A.itemId, items.map((i) => i.id))).orderBy(asc(A.createdAt));
  for (const r of rows) out.set(`${r.itemKind}:${r.itemId}`, r); // later rows overwrite earlier ones
  return out;
}
export const auctionFor = async (kind: string, id: string) => (await db.select().from(A).where(and(eq(A.itemKind, kind), eq(A.itemId, id))).orderBy(desc(A.createdAt)).limit(1))[0];
export const isRunning = (a: Pick<Auction, 'status' | 'endsAt'>, now = Date.now()) => a.status === 'LIVE' && !!a.endsAt && a.endsAt.getTime() > now;
export const reserveMet = (a: Pick<Auction, 'reserve' | 'leaderMax'>) => !a.reserve || (a.leaderMax ?? 0) >= a.reserve;
/** eBay: Buy It Now goes once the first bid comes in; with a reserve, it stays until bids reach the reserve. */
export const buyNowOpen = (a: Auction) => isRunning(a) && !!a.buyNow && (a.bidCount === 0 || (!!a.reserve && !reserveMet(a)));
export const minNextBid = (a: Pick<Auction, 'bidCount' | 'price' | 'startPrice'>) => (a.bidCount === 0 ? a.startPrice : a.price + bidIncrement(a.price));
/** "eric" → "e***c". Bidders stay anonymous to everyone but staff, as on eBay. */
export const maskName = (username: string) => (username.length <= 2 ? username[0] + '***' : `${username[0]}***${username[username.length - 1]}`);
/** What a card shows. Never includes the reserve or anyone's maximum. */
export type AuctionCard = { id: string; ref: string; price: number; bids: number; endsAt: string; buyNow: number | null; reserveMet: boolean; hasReserve: boolean };
export const cardInfo = (a: Auction): AuctionCard => ({ id: a.id, ref: a.ref, price: a.price, bids: a.bidCount, endsAt: (a.endsAt ?? new Date()).toISOString(), buyNow: buyNowOpen(a) ? a.buyNow : null, reserveMet: reserveMet(a), hasReserve: !!a.reserve });

// ---- the item being auctioned
export type AuctionItem = { kind: 'listing' | 'product'; id: string; ref: string; title: string; sellerId: string; category: string; href: string; live: boolean; sellerPhone: string | null };
export async function loadItem(kind: string, id: string): Promise<AuctionItem | null> {
  if (kind === 'listing') {
    const [l] = await db.select().from(schema.listings).where(eq(schema.listings.id, id)).limit(1);
    if (!l) return null;
    const live = !!(await db.select({ id: schema.listings.id }).from(schema.listings).where(and(eq(schema.listings.id, id), liveCond())).limit(1))[0];
    return { kind, id, ref: l.ref, title: l.title, sellerId: l.ownerId, category: l.category, href: `/listings/${l.ref}`, live, sellerPhone: l.contactPhone };
  }
  const P = schema.products, B = schema.businesses;
  const [r] = await db.select({ p: P, slug: B.slug, owner: B.ownerId, phone: B.phone }).from(P).innerJoin(B, eq(B.id, P.businessId)).where(eq(P.id, id)).limit(1);
  if (!r || !r.owner) return null;
  const live = !!(await db.select({ id: P.id }).from(P).where(and(eq(P.id, id), liveProductCond())).limit(1))[0];
  return { kind: 'product', id, ref: r.p.ref, title: r.p.title, sellerId: r.owner, category: r.p.sector, href: `/b/${r.slug}/p/${r.p.ref}`, live, sellerPhone: r.phone };
}
/** Fee terms for an auction: free if it started during the launch offer; Business Pro stores get the discount. */
export async function feeTerms(a: Pick<Auction, 'itemKind' | 'itemId' | 'startsAt' | 'createdAt'>) {
  const free = inAuctionLaunchOffer(a.startsAt ?? a.createdAt);
  if (a.itemKind !== 'product') return { free, pro: false };
  const [r] = await db.select({ plan: schema.businesses.plan }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(eq(schema.products.id, a.itemId)).limit(1);
  return { free, pro: r?.plan === 'pro' };
}
/** Homes, land and vehicles listed by private people go through IsokoX Protect (held until handover). */
export const usesProtect = (a: Pick<Auction, 'itemKind'>, item: Pick<AuctionItem, 'category'>) => a.itemKind === 'listing' && PROTECT.categories.includes(item.category);

// ---- terms (posting forms)
export type Terms = { startPrice: number; reserve: number | null; buyNow: number | null; durationDays: number };
/** Why these auction terms can't be used, or null. */
export function termsProblem(t: Partial<Terms>): string | null {
  if (!t.startPrice || t.startPrice < AUCTION.minStart) return `Set a starting bid of at least ${rwf(AUCTION.minStart)}.`;
  if (!t.durationDays || !AUCTION.durations.includes(t.durationDays)) return 'Choose how long the auction runs.';
  if (t.reserve != null && t.reserve <= t.startPrice) return 'The reserve price must be higher than the starting bid, or leave it empty.';
  if (t.buyNow != null) {
    const floor = Math.ceil(t.startPrice * (1 + AUCTION.buyNowMinPct / 100));
    if (t.buyNow < floor) return `Buy It Now must be at least ${AUCTION.buyNowMinPct}% above the starting bid (${rwf(floor)} or more).`;
    if (t.reserve != null && t.buyNow < t.reserve) return 'Buy It Now can’t be lower than your reserve price.';
  }
  return null;
}
export function parseTerms(fd: { get(k: string): unknown }): Partial<Terms> {
  const n = (k: string) => { const v = parseInt(String(fd.get(k) ?? '').replace(/[^\d]/g, ''), 10); return Number.isFinite(v) && v > 0 ? v : null; };
  return { startPrice: n('auctionStart') ?? undefined, reserve: n('auctionReserve'), buyNow: n('auctionBuyNow'), durationDays: n('auctionDays') ?? undefined };
}

// ---- state changes
const newRef = () => 'A-' + randomInt(100000, 999999);
async function log(id: string, status: string, note: string, actor: 'seller' | 'bidder' | 'staff' | 'system') { await db.insert(schema.auctionEvents).values({ auctionId: id, status, note, actor }); }
async function set(a: Auction, patch: Partial<Auction>, note: string, actor: 'seller' | 'bidder' | 'staff' | 'system') {
  await db.update(A).set({ ...patch, updatedAt: new Date() }).where(eq(A.id, a.id));
  await log(a.id, patch.status ?? a.status, note, actor);
}
const phoneOf = async (userId?: string | null) => (userId ? (await db.select({ p: schema.users.phone }).from(schema.users).where(eq(schema.users.id, userId)).limit(1))[0]?.p : null);
const notify = async (phone: string | null | undefined, msg: string) => { if (phone) await sendSms(phone, msg).catch(() => {}); };
const notifyUser = async (userId: string | null | undefined, msg: string) => notify(await phoneOf(userId), msg);
const notifySeller = async (a: Auction) => { const item = await loadItem(a.itemKind, a.itemId); const phone = item?.sellerPhone ?? (await phoneOf(a.sellerId)); return (msg: string) => notify(phone, msg); };
const link = (a: Auction) => `${SITE()}/auctions/${a.id}`;

/** Start an auction on an item. It goes live at once if the item is already public; listings wait for verification. */
export async function createAuction(item: AuctionItem, t: Terms) {
  const open = await auctionFor(item.kind, item.id);
  if (open && ['SCHEDULED', 'LIVE', 'AWAITING_PAYMENT', 'OFFERED'].includes(open.status)) return open;
  let ref = newRef();
  while ((await db.select({ id: A.id }).from(A).where(eq(A.ref, ref)).limit(1)).length) ref = newRef();
  const [a] = await db.insert(A).values({ ref, itemKind: item.kind, itemId: item.id, sellerId: item.sellerId, title: item.title, startPrice: t.startPrice, reserve: t.reserve, buyNow: t.buyNow, durationDays: t.durationDays, price: t.startPrice }).returning();
  await log(a.id, 'SCHEDULED', `Auction set up: starting bid ${rwf(t.startPrice)}, ${t.durationDays} days${t.reserve ? ', with a reserve' : ''}${t.buyNow ? `, Buy It Now ${rwf(t.buyNow)}` : ''}.`, 'seller');
  await syncItemPrice(a, t.startPrice);
  if (item.live) { await startAuction(a); return (await getAuction(a.id))!; }
  return a;
}
async function startAuction(a: Auction) {
  if (a.status !== 'SCHEDULED') return;
  const now = new Date();
  const endsAt = new Date(now.getTime() + a.durationDays * 864e5);
  await set(a, { status: 'LIVE', startsAt: now, endsAt }, `Auction is live. It ends ${fmtEnd(endsAt)} (Kigali time), with no extension.`, 'system');
}
export const fmtEnd = (d: Date) => d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' });

/** The listing or product shows the current bid as its price, so price filters and sorting match what buyers see. */
async function syncItemPrice(a: Pick<Auction, 'itemKind' | 'itemId'>, price: number) {
  if (a.itemKind === 'listing') await db.update(schema.listings).set({ price, priceUnit: 'once' }).where(eq(schema.listings.id, a.itemId));
  else await db.update(schema.products).set({ price, priceUnit: 'once' }).where(eq(schema.products.id, a.itemId));
}

/** Each bidder's best maximum, best first. Equal maximums: the one placed earlier ranks higher. */
export function standings(bids: Pick<Bid, 'id' | 'bidderId' | 'maxAmount' | 'createdAt' | 'status'>[]) {
  const best = new Map<string, { bidderId: string; max: number; at: number; bidId: string }>();
  for (const b of bids) {
    if (b.status !== 'ACTIVE') continue;
    const cur = best.get(b.bidderId), at = b.createdAt.getTime();
    if (!cur || b.maxAmount > cur.max || (b.maxAmount === cur.max && at < cur.at)) best.set(b.bidderId, { bidderId: b.bidderId, max: b.maxAmount, at, bidId: b.id });
  }
  return [...best.values()].sort((x, y) => y.max - x.max || x.at - y.at);
}
/** The visible price from the standings (proxy bidding). */
export function priceFrom(a: Pick<Auction, 'startPrice' | 'reserve'>, ranks: ReturnType<typeof standings>) {
  if (!ranks.length) return a.startPrice;
  const [lead, second] = ranks;
  let price = second ? Math.min(lead.max, second.max + bidIncrement(second.max)) : a.startPrice;
  price = Math.max(price, a.startPrice);
  if (a.reserve && lead.max >= a.reserve && price < a.reserve) price = a.reserve; // eBay: meeting the reserve shows the reserve at once
  return Math.min(price, Math.max(lead.max, a.startPrice));
}
/** Re-derive price, leader and counts from all active bids (also after staff cancel a bid). */
async function recompute(id: string) {
  const a = await getAuction(id);
  if (!a) return null;
  const all = await db.select().from(Bd).where(eq(Bd.auctionId, id));
  const ranks = standings(all);
  const price = priceFrom(a, ranks);
  const patch = { price, bidCount: all.filter((b) => b.status === 'ACTIVE').length, bidders: ranks.length, leaderId: ranks[0]?.bidderId ?? null, leaderMax: ranks[0]?.max ?? null, updatedAt: new Date() };
  await db.update(A).set(patch).where(eq(A.id, id));
  await syncItemPrice(a, price);
  return { before: a, after: { ...a, ...patch } as Auction, ranks };
}

export type BidResult = { ok: true; leading: boolean; price: number; reserveMet: boolean } | { ok: false; error: string };
/** Place (or raise) a maximum bid. IsokoX then bids for the user one increment at a time, up to that maximum. */
export async function placeBid(a: Auction, userId: string, max: number): Promise<BidResult> {
  if (!isRunning(a)) return { ok: false, error: 'This auction has ended.' };
  if (a.sellerId === userId) return { ok: false, error: 'You can’t bid on your own item.' };
  if (!Number.isFinite(max) || max <= 0 || max > 10_000_000_000) return { ok: false, error: 'Enter your maximum bid in RWF.' };
  if (a.leaderId === userId) {
    if (max <= (a.leaderMax ?? 0)) return { ok: false, error: `You’re already the highest bidder with a maximum of ${rwf(a.leaderMax)}. To raise it, enter more than that.` };
  } else if (max < minNextBid(a)) return { ok: false, error: `Enter ${rwf(minNextBid(a))} or more.` };
  await db.insert(Bd).values({ auctionId: a.id, bidderId: userId, maxAmount: max });
  const r = await recompute(a.id);
  if (!r) return { ok: false, error: 'This auction is no longer available.' };
  const { before, after } = r;
  await log(a.id, 'LIVE', `New bid. Current price ${rwf(after.price)}, ${after.bidCount} bid${after.bidCount === 1 ? '' : 's'}.`, 'bidder');
  if (before.leaderId && before.leaderId !== after.leaderId && before.leaderId !== userId)
    await notifyUser(before.leaderId, `IsokoX: you've been outbid on "${a.title}". Current bid ${rwf(after.price)}, ends ${fmtEnd(a.endsAt!)}. Bid again: ${link(a)}`);
  return { ok: true, leading: after.leaderId === userId, price: after.price, reserveMet: reserveMet(after) };
}

/** Buy It Now: the auction ends and the buyer has payHours to pay. */
export async function buyNow(a: Auction, userId: string): Promise<{ error?: string }> {
  if (!buyNowOpen(a)) return { error: 'Buy It Now is no longer available on this auction.' };
  if (a.sellerId === userId) return { error: 'You can’t buy your own item.' };
  const now = new Date();
  await set(a, { status: 'AWAITING_PAYMENT', outcome: 'buy_now', winnerId: userId, winningPrice: a.buyNow, price: a.buyNow!, endsAt: now, endedAt: now, payBy: new Date(now.getTime() + AUCTION.payHours * 3.6e6) }, `Bought with Buy It Now for ${rwf(a.buyNow)}.`, 'bidder');
  await syncItemPrice(a, a.buyNow!);
  await (await notifySeller(a))(`IsokoX: "${a.title}" sold with Buy It Now for ${rwf(a.buyNow)}. The buyer has ${AUCTION.payHours}h to pay: ${link(a)}`);
  await notifyUser(userId, `IsokoX: you bought "${a.title}" for ${rwf(a.buyNow)}. Pay within ${AUCTION.payHours}h: ${link(a)}`);
  for (const b of await bidderIds(a.id)) if (b !== userId) await notifyUser(b, `IsokoX: "${a.title}" was sold with Buy It Now. Your bid didn't win this time.`);
  return {};
}
const bidderIds = async (id: string) => [...new Set((await db.select({ u: Bd.bidderId }).from(Bd).where(and(eq(Bd.auctionId, id), eq(Bd.status, 'ACTIVE')))).map((r) => r.u))];

/** Hard close at endsAt. */
export async function endAuction(a0: Auction) {
  if (a0.status !== 'LIVE') return;
  const r = await recompute(a0.id);
  const a = r?.after ?? a0;
  const now = new Date();
  const seller = await notifySeller(a);
  if (a.leaderId && reserveMet(a)) {
    await set(a, { status: 'AWAITING_PAYMENT', outcome: 'sold', winnerId: a.leaderId, winningPrice: a.price, endedAt: now, payBy: new Date(now.getTime() + AUCTION.payHours * 3.6e6) },
      `Auction ended. Won for ${rwf(a.price)} after ${a.bidCount} bid${a.bidCount === 1 ? '' : 's'}.`, 'system');
    await notifyUser(a.leaderId, `IsokoX: you won "${a.title}" for ${rwf(a.price)}! Pay within ${AUCTION.payHours}h: ${link(a)}`);
    await seller(`IsokoX: your auction "${a.title}" ended. Sold for ${rwf(a.price)}. The winner has ${AUCTION.payHours}h to pay: ${link(a)}`);
    for (const b of await bidderIds(a.id)) if (b !== a.leaderId) await notifyUser(b, `IsokoX: the auction for "${a.title}" ended at ${rwf(a.price)}. You didn't win this time.`);
  } else {
    const outcome = a.bidCount ? 'reserve_not_met' : 'no_bids';
    await set(a, { status: 'ENDED', outcome, endedAt: now }, a.bidCount ? `Auction ended at ${rwf(a.price)}. The reserve price was not met, so the item did not sell.` : 'Auction ended with no bids.', 'system');
    await seller(`IsokoX: your auction "${a.title}" ended ${a.bidCount ? `at ${rwf(a.price)}, below your reserve` : 'with no bids'}. You can relist it from your account: ${SITE()}/account?mode=hosting&tab=auctions`);
    if (a.leaderId) await notifyUser(a.leaderId, `IsokoX: the auction for "${a.title}" ended below the seller's reserve, so it did not sell.`);
  }
}

/** The winner (or a second-chance buyer) pays. IsokoX Protect for homes, land and vehicles; direct for the rest; offline when payments aren't live. */
export async function payAuction(a: Auction, userId: string, p: { method: string; phone: string }): Promise<{ error?: string; dealId?: string; checkout?: string }> {
  if (a.status !== 'AWAITING_PAYMENT' || a.winnerId !== userId) return { error: 'There is nothing to pay on this auction.' };
  if (a.payBy && a.payBy < new Date()) return { error: 'The time to pay has passed.' };
  if (protectMode() !== 'live') return { error: 'Paying through IsokoX is not available yet. Contact the seller to pay them directly.' };
  const item = await loadItem(a.itemKind, a.itemId);
  if (!item) return { error: 'This item is no longer available.' };
  const price = a.winningPrice ?? a.price;
  if (usesProtect(a, item)) {
    const { createDeal } = await import('./protect');
    const full = price <= PROTECT.maxAmount;
    const amount = full ? Math.max(price, PROTECT.minAmount) : Math.min(PROTECT.maxAmount, Math.ceil((price * AUCTION.depositPct) / 100));
    const handover = new Date(Date.now() + AUCTION.handoverHours * 3.6e6).toISOString().slice(0, 10);
    // Link first, so the deal's payment callback can find the auction.
    await db.update(A).set({ payVia: 'protect', updatedAt: new Date() }).where(eq(A.id, a.id));
    const deal = await createDeal({ listingId: a.itemId, buyerId: userId, ownerId: a.sellerId, amount, purpose: full ? 'auction' : 'auction_deposit', handoverDate: handover, message: `Auction ${a.ref}: winning bid ${rwf(price)}${full ? '' : `. Deposit of ${AUCTION.depositPct}% through IsokoX; the balance of ${rwf(price - amount)} is paid at handover.`}`, method: p.method, phone: p.phone });
    await db.update(A).set({ dealId: deal.id }).where(eq(A.id, a.id));
    await log(a.id, a.status, `Winner started an IsokoX Protect payment of ${rwf(amount)} (${deal.ref}).`, 'bidder');
    const fresh = await (await import('./protect')).getDeal(deal.id);
    if (fresh?.status === 'HELD') await onAuctionDealPaid(deal.id);
    if (fresh?.status === 'CANCELLED') return { error: 'The payment didn’t go through. Try again.' };
    return { dealId: deal.id, checkout: deal.checkout };
  }
  const [pay] = await db.insert(schema.payments).values({ userId, auctionId: a.id, kind: 'AUCTION', amount: price, method: p.method, payerPhone: p.phone }).returning();
  await db.update(A).set({ payVia: 'direct', paymentId: pay.id, updatedAt: new Date() }).where(eq(A.id, a.id));
  await log(a.id, a.status, `Winner started a payment of ${rwf(price)}.`, 'bidder');
  let checkout: string | undefined;
  try {
    const res = await gateway().collect({ amount: price, method: p.method, phone: p.phone, reference: pay.id, description: `IsokoX auction ${a.ref}` });
    checkout = res.redirectUrl;
    await db.update(schema.payments).set({ providerRef: res.providerRef }).where(eq(schema.payments.id, pay.id));
    if (res.status === 'PAID') await markPaid(pay.id);
  } catch {
    await db.update(schema.payments).set({ status: 'FAILED' }).where(eq(schema.payments.id, pay.id));
    return { error: 'The payment didn’t go through. Try again.' };
  }
  return { checkout };
}

/** Called by markPaid (kind AUCTION): the item is paid, so pay the seller less the final value fee. */
export async function onAuctionPaid(id: string) {
  const a = await getAuction(id);
  if (!a || a.status !== 'AWAITING_PAYMENT') return;
  const price = a.winningPrice ?? a.price, fee = auctionFee(price, await feeTerms(a)), payout = price - fee;
  const item = await loadItem(a.itemKind, a.itemId);
  let po: { status: string; providerRef: string | null } = { status: 'PENDING', providerRef: null };
  if (item?.sellerPhone) { try { po = await gateway().payout({ amount: payout, method: 'MTN_MOMO', phone: item.sellerPhone, reference: 'apayout:' + a.id, description: `IsokoX auction payout ${a.ref}` }); } catch { /* staff retry from the admin page */ } }
  await set(a, { status: 'PAID', fee, payoutAmount: payout, payoutStatus: po.status, payoutRef: po.providerRef }, `Paid ${rwf(price)}. ${rwf(payout)} ${po.status === 'PAID' ? 'paid' : 'being paid'} to the seller ${fee ? `after the ${rwf(fee)} fee` : 'with no fee (launch offer)'}.`, 'system');
  await closeItem(a);
  await (await notifySeller(a))(`IsokoX: the buyer paid for "${a.title}". ${rwf(payout)} is on its way to you (${fee ? `after the ${rwf(fee)} IsokoX fee` : 'no IsokoX fee: launch offer'}). Arrange the handover: ${link(a)}`);
  await notifyUser(a.winnerId, `IsokoX: payment received for "${a.title}". The seller will contact you to arrange collection.`);
}
/** Called when the IsokoX Protect deal for an auction is paid (money held until handover). */
export async function onAuctionDealPaid(dealId: string) {
  const [a] = await db.select().from(A).where(eq(A.dealId, dealId)).limit(1);
  if (!a || a.status !== 'AWAITING_PAYMENT') return;
  await set(a, { status: 'PAID' }, 'Paid through IsokoX Protect. The money is held until the winner confirms the handover.', 'system');
  await closeItem(a);
  await (await notifySeller(a))(`IsokoX: the winner of "${a.title}" paid through IsokoX Protect. Accept the payment within ${PROTECT.ownerAcceptHours}h and arrange the handover: ${SITE()}/protect/${dealId}`);
}
/** Seller confirms a payment made to them directly (when payments through IsokoX aren't live). */
export async function sellerConfirmPaid(a: Auction, userId: string) {
  if (a.sellerId !== userId || a.status !== 'AWAITING_PAYMENT') return;
  await set(a, { status: 'PAID', payVia: 'offline' }, 'Seller confirmed the winner paid them directly.', 'seller');
  await closeItem(a);
  await notifyUser(a.winnerId, `IsokoX: the seller confirmed your payment for "${a.title}". Enjoy!`);
}
/** A sold listing is closed ("Sold"); a product stays in the store but leaves search until the business relists it. */
async function closeItem(a: Auction) {
  if (a.itemKind === 'listing') await db.update(schema.listings).set({ status: 'CLOSED', updatedAt: new Date() }).where(eq(schema.listings.id, a.itemId));
}

/** Winner didn't pay, or a second-chance buyer passed: offer the item to the next-highest bidder at their maximum (eBay's second-chance offer). */
async function offerNext(a: Auction, why: string) {
  const passed = new Set<string>(JSON.parse(a.passedOver || '[]'));
  if (a.winnerId) passed.add(a.winnerId);
  const ranks = standings(await db.select().from(Bd).where(eq(Bd.auctionId, a.id))).filter((r) => !passed.has(r.bidderId));
  const next = ranks[0];
  const seller = await notifySeller(a);
  if (next && a.offerRound < AUCTION.secondChanceMax && (!a.reserve || next.max >= a.reserve)) {
    await set(a, { status: 'OFFERED', outcome: 'second_chance', winnerId: next.bidderId, winningPrice: next.max, payBy: new Date(Date.now() + AUCTION.offerHours * 3.6e6), offerRound: a.offerRound + 1, passedOver: JSON.stringify([...passed]) },
      `${why} Second-chance offer to the next bidder at their maximum, ${rwf(next.max)}.`, 'system');
    await notifyUser(next.bidderId, `IsokoX: second chance! "${a.title}" is yours for ${rwf(next.max)}, your maximum bid. Accept within ${AUCTION.offerHours}h: ${link(a)}`);
    await seller(`IsokoX: ${why} "${a.title}" was offered to the next bidder for ${rwf(next.max)}.`);
  } else {
    await set(a, { status: 'ENDED', outcome: 'unpaid', winnerId: null, passedOver: JSON.stringify([...passed]) }, `${why} No other bidder to offer it to, so the item did not sell.`, 'system');
    await seller(`IsokoX: ${why} "${a.title}" did not sell. You can relist it: ${SITE()}/account?mode=hosting&tab=auctions`);
  }
}
export async function acceptOffer(a: Auction, userId: string) {
  if (a.status !== 'OFFERED' || a.winnerId !== userId) return;
  await set(a, { status: 'AWAITING_PAYMENT', payBy: new Date(Date.now() + AUCTION.payHours * 3.6e6) }, `Second-chance offer accepted at ${rwf(a.winningPrice)}.`, 'bidder');
  await syncItemPrice(a, a.winningPrice ?? a.price);
  await (await notifySeller(a))(`IsokoX: the next bidder accepted "${a.title}" for ${rwf(a.winningPrice)}. They have ${AUCTION.payHours}h to pay.`);
}
export async function declineOffer(a: Auction, userId: string) {
  if (a.status !== 'OFFERED' || a.winnerId !== userId) return;
  await offerNext(a, 'The bidder declined the second-chance offer.');
}

/** Staff: end an auction early with a reason (shill bidding, fake item…). Money already held is handled in IsokoX Protect. */
export async function cancelAuction(a: Auction, reason: string, staffId: string) {
  if (!['SCHEDULED', 'LIVE', 'AWAITING_PAYMENT', 'OFFERED'].includes(a.status)) return;
  await set(a, { status: 'CANCELLED', outcome: 'cancelled', cancelReason: reason, cancelledBy: staffId, endedAt: new Date() }, `Cancelled by IsokoX: ${reason}`, 'staff');
  await (await notifySeller(a))(`IsokoX: your auction "${a.title}" was cancelled by our team. Reason: ${reason}`);
  for (const b of await bidderIds(a.id)) await notifyUser(b, `IsokoX: the auction for "${a.title}" was cancelled by our team. Your bid no longer counts.`);
}
/** Staff: remove one bid (suspected shill or fake bidder). Price and leader are recalculated from the remaining bids. */
export async function cancelBid(bidId: string, reason: string) {
  const [b] = await db.select().from(Bd).where(eq(Bd.id, bidId)).limit(1);
  if (!b || b.status !== 'ACTIVE') return;
  const a = await getAuction(b.auctionId);
  if (!a || a.status !== 'LIVE') return;
  await db.update(Bd).set({ status: 'CANCELLED', cancelReason: reason }).where(eq(Bd.id, bidId));
  const r = await recompute(a.id);
  await log(a.id, 'LIVE', `IsokoX removed a bid of ${rwf(b.maxAmount)}: ${reason}. Current price now ${rwf(r?.after.price ?? a.price)}.`, 'staff');
  await notifyUser(b.bidderId, `IsokoX: your bid on "${a.title}" was removed by our team. Reason: ${reason}`);
}

/** Seller relists an auction that ended without a sale, with the same terms. */
export async function relist(a: Auction, userId: string) {
  if (a.sellerId !== userId || a.status !== 'ENDED') return null;
  const item = await loadItem(a.itemKind, a.itemId);
  if (!item) return null;
  if (item.kind === 'listing') { const [l] = await db.select({ s: schema.listings.status }).from(schema.listings).where(eq(schema.listings.id, item.id)).limit(1); if (l?.s !== 'LIVE') return null; }
  return createAuction(item, { startPrice: a.startPrice, reserve: a.reserve, buyNow: a.buyNow, durationDays: a.durationDays });
}

// ---- watchlist
export const watching = async (userId: string | undefined, auctionId: string) => !!userId && !!(await db.select().from(schema.watches).where(and(eq(schema.watches.userId, userId), eq(schema.watches.auctionId, auctionId))).limit(1))[0];
export const watchCount = async (auctionId: string) => (await db.select({ n: sql<number>`count(*)` }).from(schema.watches).where(eq(schema.watches.auctionId, auctionId)))[0]?.n ?? 0;
export async function toggleWatch(userId: string, auctionId: string) {
  if (await watching(userId, auctionId)) { await db.delete(schema.watches).where(and(eq(schema.watches.userId, userId), eq(schema.watches.auctionId, auctionId))); return false; }
  await db.insert(schema.watches).values({ userId, auctionId }).onConflictDoNothing();
  return true;
}

// ---- timers
let lastSweep = 0;
/** Start auctions whose item went live, warn watchers, close due auctions, and move unpaid items on. Runs on page loads (at most every few seconds) and from the cron. */
export async function sweepAuctions(force = false) {
  if (!force && Date.now() - lastSweep < 5000) return;
  lastSweep = Date.now();
  const now = new Date();
  for (const a of await db.select().from(A).where(eq(A.status, 'SCHEDULED'))) { const item = await loadItem(a.itemKind, a.itemId); if (item?.live) await startAuction(a); }
  for (const a of await db.select().from(A).where(and(eq(A.status, 'LIVE'), lte(A.endsAt, now)))) await endAuction(a);
  const soon = new Date(now.getTime() + AUCTION.endingSoonHours * 3.6e6);
  for (const a of await db.select().from(A).where(and(eq(A.status, 'LIVE'), lte(A.endsAt, soon), eq(A.endingSoonSent, false)))) {
    await db.update(A).set({ endingSoonSent: true }).where(eq(A.id, a.id));
    const watchers = await db.select({ u: schema.watches.userId }).from(schema.watches).where(eq(schema.watches.auctionId, a.id));
    for (const w of watchers) if (w.u !== a.leaderId) await notifyUser(w.u, `IsokoX: "${a.title}" ends soon (${fmtEnd(a.endsAt!)}). Current bid ${rwf(a.price)}: ${link(a)}`);
  }
  for (const a of await db.select().from(A).where(and(eq(A.status, 'AWAITING_PAYMENT'), lt(A.payBy, now)))) await offerNext(a, `The winner didn't pay within ${AUCTION.payHours} hours.`);
  for (const a of await db.select().from(A).where(and(eq(A.status, 'OFFERED'), lt(A.payBy, now)))) await offerNext(a, `The second-chance offer wasn't accepted within ${AUCTION.offerHours} hours.`);
}

/** Bid history for an auction page: masked names, newest first. A losing bid shows its maximum (what the proxy bid up to); the leader shows the current price. */
export async function bidHistory(a: Auction, viewerId?: string | null, staff = false) {
  const rows = await db.select({ b: Bd, username: schema.users.username, name: schema.users.name }).from(Bd).innerJoin(schema.users, eq(schema.users.id, Bd.bidderId)).where(eq(Bd.auctionId, a.id)).orderBy(desc(Bd.createdAt));
  const ranks = standings(rows.map((r) => r.b));
  const leadBid = ranks[0]?.bidId;
  return rows.map(({ b, username, name }) => ({
    id: b.id, at: b.createdAt, status: b.status, cancelReason: b.cancelReason, mine: b.bidderId === viewerId,
    who: staff ? `${name ?? username} (@${username})` : maskName(username),
    amount: b.id === leadBid ? a.price : b.maxAmount, max: staff || b.bidderId === viewerId ? b.maxAmount : null,
  }));
}
