import { randomInt } from 'crypto';
import { and, eq, inArray, lt } from 'drizzle-orm';
import { db, schema } from './db';
import { gateway, markPaid } from './payments';
import { sendSms } from './sms';
import { PROTECT, protectFee } from './config';
import { rwf } from './util';
import type { Deal } from '@/db/schema';

/**
 * IsokoX Protect state machine. Screens call these functions; nothing else changes a deal's status or moves its money.
 *
 *  AWAITING_PAYMENT → HELD (buyer paid; owner has PROTECT.ownerAcceptHours to accept)
 *  HELD → ACCEPTED (owner accepts) | REFUNDED (owner declines, buyer cancels, or the accept window passes)
 *  ACCEPTED → RELEASED (buyer confirms handover, or PROTECT.releaseHours after the handover date) | DISPUTED (buyer reports a problem)
 *  DISPUTED → RELEASED / REFUNDED / split (staff decide)
 */
const D = schema.deals;
const SITE = () => process.env.SITE_URL || 'http://localhost:3000';
export const DEAL_STATUS: Record<string, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }> = {
  AWAITING_PAYMENT: { label: 'Waiting for payment', tone: 'warning' }, HELD: { label: 'Paid, waiting for owner', tone: 'warning' },
  ACCEPTED: { label: 'Accepted, money held', tone: 'info' }, DISPUTED: { label: 'Problem reported', tone: 'danger' },
  RELEASED: { label: 'Completed', tone: 'success' }, REFUNDED: { label: 'Refunded', tone: 'neutral' }, CANCELLED: { label: 'Cancelled', tone: 'neutral' },
};
export const PROTECT_STEPS = [
  ['You pay IsokoX', 'Your money is held safely by IsokoX, not sent to the owner.'],
  ['The owner accepts', `They have ${PROTECT.ownerAcceptHours} hours. If they don't, you get everything back.`],
  ['You get the keys', 'Check the place or vehicle matches the listing, then confirm in the app.'],
  ['The owner is paid', 'Only then. If something is wrong, report it and the money stays held.'],
];
const newDealRef = () => 'PD-' + randomInt(100000, 999999);

async function log(dealId: string, status: string, note: string, actor: 'buyer' | 'owner' | 'staff' | 'system') {
  await db.insert(schema.dealEvents).values({ dealId, status, note, actor });
}
async function set(d: Deal, patch: Partial<Deal>, note: string, actor: 'buyer' | 'owner' | 'staff' | 'system') {
  await db.update(D).set({ ...patch, updatedAt: new Date() }).where(eq(D.id, d.id));
  await log(d.id, patch.status ?? d.status, note, actor);
}
async function contacts(d: Deal) {
  const [l] = await db.select({ ref: schema.listings.ref, title: schema.listings.title, ownerPhone: schema.listings.contactPhone }).from(schema.listings).where(eq(schema.listings.id, d.listingId)).limit(1);
  return { l, buyer: d.buyerPhone, owner: d.payoutPhone ?? l?.ownerPhone };
}
const notify = async (phone: string | null | undefined, msg: string) => { if (phone) await sendSms(phone, msg).catch(() => {}); };
/** What the buyer pays, and what the owner receives on release. Owner-paid fees (the rule since 3 Dec 2026) come out of the payout. */
export const dealPaid = (d: Pick<Deal, 'amount' | 'fee' | 'feePayer'>) => (d.feePayer === 'owner' ? d.amount : d.amount + d.fee);
export const dealPayout = (d: Pick<Deal, 'amount' | 'fee' | 'feePayer'>) => (d.feePayer === 'owner' ? d.amount - d.fee : d.amount);
export const getDeal = async (id: string) => (await db.select().from(D).where(eq(D.id, id)).limit(1))[0];

export async function createDeal(p: { listingId: string; buyerId: string; ownerId: string; amount: number; purpose: 'rent' | 'sale_deposit' | 'auction' | 'auction_deposit'; handoverDate: string; message: string; method: string; phone: string }) {
  const fee = protectFee(p.amount);
  let ref = newDealRef();
  while ((await db.select({ id: D.id }).from(D).where(eq(D.ref, ref)).limit(1)).length) ref = newDealRef();
  const [deal] = await db.insert(D).values({ ref, listingId: p.listingId, buyerId: p.buyerId, ownerId: p.ownerId, amount: p.amount, fee, feePayer: 'owner', purpose: p.purpose, handoverDate: p.handoverDate, message: p.message, buyerPhone: p.phone, method: p.method }).returning();
  await log(deal.id, 'AWAITING_PAYMENT', `Buyer started a protected payment of ${rwf(p.amount)}`, 'buyer');
  const [pay] = await db.insert(schema.payments).values({ userId: p.buyerId, listingId: p.listingId, dealId: deal.id, kind: 'PROTECT', amount: p.amount, method: p.method, payerPhone: p.phone }).returning();
  let checkout: string | undefined;
  try {
    const res = await gateway().collect({ amount: p.amount, method: p.method, phone: p.phone, reference: pay.id, description: `IsokoX Protect ${ref}` });
    checkout = res.redirectUrl;
    await db.update(schema.payments).set({ providerRef: res.providerRef }).where(eq(schema.payments.id, pay.id));
    if (res.status === 'PAID') await markPaid(pay.id);
  } catch {
    await db.update(schema.payments).set({ status: 'FAILED' }).where(eq(schema.payments.id, pay.id));
    await set(deal, { status: 'CANCELLED' }, 'Payment could not be started', 'system');
  }
  return Object.assign(deal, { checkout }); // checkout: card payments, send the buyer there
}

/** Called by markPaid when the buyer's money arrives. */
export async function onDealPaid(dealId: string) {
  const d = await getDeal(dealId);
  if (!d || d.status !== 'AWAITING_PAYMENT') return;
  await set(d, { status: 'HELD', acceptBy: new Date(Date.now() + PROTECT.ownerAcceptHours * 3600000) }, `Payment received. IsokoX is holding ${rwf(d.amount)}.`, 'system');
  const c = await contacts(d);
  await notify(c.owner, `IsokoX: a buyer paid ${rwf(d.amount)} through IsokoX Protect for ${c.l?.ref} (you receive ${rwf(dealPayout(d))} after the handover). Accept within ${PROTECT.ownerAcceptHours}h or they are refunded: ${SITE()}/protect/${d.id}`);
}
export async function onDealPaymentFailed(dealId: string) {
  const d = await getDeal(dealId);
  if (d?.status === 'AWAITING_PAYMENT') await set(d, { status: 'CANCELLED' }, 'Payment failed or was declined', 'system');
}

export async function acceptDeal(d: Deal, payoutPhone: string, payoutMethod: string) {
  if (d.status !== 'HELD') return;
  const handoverEnd = new Date(`${d.handoverDate}T23:59:00`);
  const from = handoverEnd > new Date() ? handoverEnd : new Date();
  await set(d, { status: 'ACCEPTED', payoutPhone, payoutMethod, releaseAfter: new Date(from.getTime() + PROTECT.releaseHours * 3600000) }, 'Owner accepted. Money stays held until the handover is confirmed.', 'owner');
  await notify(d.buyerPhone, `IsokoX: the owner accepted your protected payment ${d.ref}. Handover on ${d.handoverDate}. Confirm in the app once you have the keys: ${SITE()}/protect/${d.id}`);
}

/** Full refund of everything the buyer paid when the deal never went ahead. */
export async function refundDeal(d: Deal, reason: string, actor: 'buyer' | 'owner' | 'staff' | 'system') {
  if (!['HELD', 'ACCEPTED', 'DISPUTED'].includes(d.status)) return;
  const amount = dealPaid(d);
  const res = await gateway().refund({ amount, method: d.method, phone: d.buyerPhone, reference: 'refund:' + d.id, description: `IsokoX Protect refund ${d.ref}`, originalRef: null });
  await set(d, { status: 'REFUNDED', refundAmount: amount, refundStatus: res.status, refundRef: res.providerRef, resolution: reason }, `${reason} Refund of ${rwf(amount)} ${res.status === 'PAID' ? 'sent' : 'started'}.`, actor);
  await notify(d.buyerPhone, `IsokoX: ${reason} We are refunding ${rwf(amount)} to ${d.buyerPhone} (${d.ref}).`);
}

/** Pay the owner. */
export async function releaseDeal(d: Deal, reason: string, actor: 'buyer' | 'staff' | 'system') {
  if (!['ACCEPTED', 'DISPUTED'].includes(d.status) || !d.payoutPhone) return;
  const amount = dealPayout(d);
  const res = await gateway().payout({ amount, method: d.payoutMethod ?? d.method, phone: d.payoutPhone, reference: 'payout:' + d.id, description: `IsokoX Protect payout ${d.ref}` });
  await set(d, { status: 'RELEASED', payoutStatus: res.status, payoutRef: res.providerRef, resolution: reason }, `${reason} ${rwf(amount)} ${res.status === 'PAID' ? 'paid' : 'being paid'} to the owner.`, actor);
  await notify(d.payoutPhone, `IsokoX: ${rwf(amount)} for ${d.ref} is on its way to ${d.payoutPhone}.`);
}

export async function disputeDeal(d: Deal, reason: string) {
  if (d.status !== 'ACCEPTED') return;
  await set(d, { status: 'DISPUTED', disputeReason: reason }, `Buyer reported a problem: ${reason}`, 'buyer');
  const c = await contacts(d);
  await notify(c.owner, `IsokoX: the buyer reported a problem with ${d.ref}. The money stays held while our team looks into it.`);
}

/** Staff decision on a dispute: refund part (or all) to the buyer, pay the rest to the owner. */
export async function resolveDispute(d: Deal, refundToBuyer: number, note: string) {
  if (d.status !== 'DISPUTED') return;
  const refund = Math.max(0, Math.min(d.amount, refundToBuyer));
  if (refund >= d.amount) return refundDeal(d, note, 'staff');
  if (refund === 0) return releaseDeal(d, note, 'staff');
  const g = gateway();
  const r = await g.refund({ amount: refund, method: d.method, phone: d.buyerPhone, reference: 'refund:' + d.id, description: `IsokoX Protect partial refund ${d.ref}`, originalRef: null });
  // Owner-paid deals: IsokoX's fee comes out of the owner's share (never below zero).
  const ownerPart = d.feePayer === 'owner' ? Math.max(0, d.amount - refund - d.fee) : d.amount - refund;
  const po = d.payoutPhone && ownerPart > 0 ? await g.payout({ amount: ownerPart, method: d.payoutMethod ?? d.method, phone: d.payoutPhone, reference: 'payout:' + d.id, description: `IsokoX Protect payout ${d.ref}` }) : null;
  await set(d, { status: 'RELEASED', refundAmount: refund, refundStatus: r.status, refundRef: r.providerRef, payoutStatus: ownerPart > 0 ? po?.status ?? 'PENDING' : 'PAID', payoutRef: po?.providerRef ?? null, resolution: note },
    `Split by IsokoX: ${rwf(refund)} back to the buyer, ${rwf(ownerPart)} to the owner. ${note}`, 'staff');
}

/** Time-based rules. Run by /api/cron/protect, and opportunistically when Protect pages load. */
export async function sweepDeals() {
  const now = new Date();
  for (const d of await db.select().from(D).where(and(eq(D.status, 'HELD'), lt(D.acceptBy, now)))) await refundDeal(d, `The owner did not accept within ${PROTECT.ownerAcceptHours} hours.`, 'system');
  for (const d of await db.select().from(D).where(and(eq(D.status, 'ACCEPTED'), lt(D.releaseAfter, now)))) await releaseDeal(d, 'No problem was reported after the handover.', 'system');
}

/** Gateway / staff confirmation that a pending payout or refund went through. */
export async function confirmTransfer(dealId: string, kind: 'payout' | 'refund', ok: boolean) {
  const d = await getDeal(dealId);
  if (!d) return;
  if (kind === 'payout' && d.payoutStatus === 'PENDING') await set(d, { payoutStatus: ok ? 'PAID' : 'FAILED' }, ok ? 'Payout confirmed by the gateway.' : 'Payout failed. Staff will retry.', 'system');
  if (kind === 'refund' && d.refundStatus === 'PENDING') await set(d, { refundStatus: ok ? 'PAID' : 'FAILED' }, ok ? 'Refund confirmed by the gateway.' : 'Refund failed. Staff will retry.', 'system');
}
export const openDealStatuses = ['AWAITING_PAYMENT', 'HELD', 'ACCEPTED', 'DISPUTED'];
export const activeDealFor = async (listingId: string, buyerId: string) => (await db.select().from(D).where(and(eq(D.listingId, listingId), eq(D.buyerId, buyerId), inArray(D.status, openDealStatuses))).limit(1))[0];
