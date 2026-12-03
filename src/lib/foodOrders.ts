import { randomInt } from 'crypto';
import { and, desc, eq, lt } from 'drizzle-orm';
import { db, schema } from './db';
import { gateway, markPaid } from './payments';
import { sendSms } from './sms';
import { FOOD, protectMode } from './config';
import { foodOf } from './food';
import { rwf } from './util';
import type { Business, FoodOrder } from '@/db/schema';

/**
 * "Pay now with Mobile Money" for restaurant orders (opt-in per restaurant, only while PROTECT_MODE is live).
 *   AWAITING_PAYMENT → PAID (held, restaurant has FOOD.acceptMinutes to accept) → ACCEPTED (paid out less the fee) → DONE
 *                            ↘ DECLINED / EXPIRED: full refund
 * IsokoX holds the money only for those minutes, so a closed or busy kitchen never keeps a customer's money; after the
 * restaurant accepts, the meal is between the customer and the restaurant, as with WhatsApp orders.
 */
const O = schema.foodOrders;
const SITE = () => process.env.SITE_URL || 'http://localhost:3000';
export const FOOD_STATUS: Record<string, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }> = {
  AWAITING_PAYMENT: { label: 'Waiting for payment', tone: 'warning' }, PAID: { label: 'Waiting for the restaurant', tone: 'warning' },
  ACCEPTED: { label: 'Accepted, being prepared', tone: 'success' }, DONE: { label: 'Completed', tone: 'neutral' },
  DECLINED: { label: 'Declined, refunded', tone: 'danger' }, EXPIRED: { label: 'No answer, refunded', tone: 'danger' }, FAILED: { label: 'Payment failed', tone: 'neutral' },
};
export type Line = { ref: string; title: string; price: number; qty: number };
export { foodFee } from './config';
import { foodFee } from './config';
/** Pay now is offered when payments are live and the restaurant switched it on. */
export const payNowOn = (b: Pick<Business, 'food'>) => protectMode() === 'live' && !!foodOf(b).payNow;
export const getFoodOrder = async (id: string) => (await db.select().from(O).where(eq(O.id, id)).limit(1))[0];

const newRef = () => 'F-' + randomInt(100000, 999999);
async function bizOf(o: FoodOrder) { return (await db.select().from(schema.businesses).where(eq(schema.businesses.id, o.businessId)).limit(1))[0]; }
const userPhone = async (id: string | null | undefined) => (id ? (await db.select({ p: schema.users.phone }).from(schema.users).where(eq(schema.users.id, id)).limit(1))[0]?.p : null);
const text = (phone: string | null | undefined, msg: string) => (phone ? sendSms(phone, msg).catch(() => {}) : undefined);

/** Create the order and ask the customer's phone to approve the payment. */
export async function placeFoodOrder(b: Business, userId: string, o: { lines: Line[]; food: number; deliveryFee: number; mode: string; district?: string; address?: string; name?: string; note?: string; phone: string; method: string }) {
  let ref = newRef();
  while ((await db.select({ id: O.id }).from(O).where(eq(O.ref, ref)).limit(1)).length) ref = newRef();
  const total = o.food + o.deliveryFee;
  const [order] = await db.insert(O).values({ ref, businessId: b.id, userId, items: JSON.stringify(o.lines), food: o.food, deliveryFee: o.deliveryFee, total, mode: o.mode, district: o.district, address: o.address, name: o.name, note: o.note, payerPhone: o.phone, method: o.method }).returning();
  const [pay] = await db.insert(schema.payments).values({ userId, foodOrderId: order.id, kind: 'FOOD', amount: total, method: o.method, payerPhone: o.phone }).returning();
  await db.update(O).set({ paymentId: pay.id }).where(eq(O.id, order.id));
  try {
    const r = await gateway().collect({ amount: total, method: o.method, phone: o.phone, reference: pay.id, description: `IsokoX food order ${ref}` });
    await db.update(schema.payments).set({ providerRef: r.providerRef }).where(eq(schema.payments.id, pay.id));
    if (r.status === 'PAID') await markPaid(pay.id);
  } catch {
    await db.update(schema.payments).set({ status: 'FAILED' }).where(eq(schema.payments.id, pay.id));
    await db.update(O).set({ status: 'FAILED', updatedAt: new Date() }).where(eq(O.id, order.id));
  }
  return order;
}

/** Payment confirmed (markPaid, kind FOOD): start the restaurant's accept window and tell the kitchen. */
export async function onFoodOrderPaid(id: string) {
  const o = await getFoodOrder(id);
  if (!o || o.status !== 'AWAITING_PAYMENT') return;
  const acceptBy = new Date(Date.now() + FOOD.acceptMinutes * 60_000);
  await db.update(O).set({ status: 'PAID', acceptBy, updatedAt: new Date() }).where(eq(O.id, o.id));
  const b = await bizOf(o);
  const phone = (b && (foodOf(b).payoutPhone || b.phone)) || null;
  await text(phone, `IsokoX: new PAID order ${o.ref}, ${rwf(o.total)} (${o.mode === 'delivery' ? `delivery to ${o.district}` : 'pickup'}). Accept within ${FOOD.acceptMinutes} min or it is refunded: ${SITE()}/orders/${o.id}`);
}
export async function onFoodPaymentFailed(id: string) {
  await db.update(O).set({ status: 'FAILED', updatedAt: new Date() }).where(and(eq(O.id, id), eq(O.status, 'AWAITING_PAYMENT')));
}

async function refund(o: FoodOrder, status: 'DECLINED' | 'EXPIRED', why: string) {
  let rs = 'PENDING';
  try {
    const pay = o.paymentId ? (await db.select().from(schema.payments).where(eq(schema.payments.id, o.paymentId)).limit(1))[0] : null;
    const r = await gateway().refund({ amount: o.total, method: o.method, phone: o.payerPhone, reference: 'frefund:' + o.id, description: `IsokoX refund ${o.ref}`, originalRef: pay?.providerRef ?? null });
    rs = r.status;
    if (pay) await db.update(schema.payments).set({ status: 'REFUNDED', updatedAt: new Date() }).where(eq(schema.payments.id, pay.id));
  } catch { /* staff retry from Admin → IsokoX Protect */ }
  await db.update(O).set({ status, refundStatus: rs, updatedAt: new Date() }).where(eq(O.id, o.id));
  await text(o.payerPhone, `IsokoX: ${why} Your ${rwf(o.total)} for order ${o.ref} is being refunded in full.`);
}

/** The restaurant accepts: pay it out straight away, less the fee. */
export async function acceptFoodOrder(o: FoodOrder, ownerId: string) {
  const b = await bizOf(o);
  if (!b || b.ownerId !== ownerId) return { error: 'Not your order.' };
  if (o.status !== 'PAID') return { error: o.status === 'EXPIRED' ? 'Too late: the customer has been refunded.' : 'This order can’t be accepted now.' };
  if (o.acceptBy && o.acceptBy < new Date()) { await refund(o, 'EXPIRED', `${b.name} didn't answer in time.`); return { error: 'Too late: the customer has been refunded.' }; }
  const fee = foodFee(o.food, b.plan === 'pro'), payout = o.total - fee;
  let po = { status: 'PENDING', providerRef: null as string | null };
  try { po = await gateway().payout({ amount: payout, method: 'MTN_MOMO', phone: foodOf(b).payoutPhone || b.phone, reference: 'fpayout:' + o.id, description: `IsokoX order ${o.ref}` }); } catch { /* staff retry */ }
  await db.update(O).set({ status: 'ACCEPTED', fee, payout, payoutStatus: po.status, payoutRef: po.providerRef, updatedAt: new Date() }).where(eq(O.id, o.id));
  await text(o.payerPhone, `IsokoX: ${b.name} accepted order ${o.ref}${o.mode === 'delivery' ? ' and is preparing it for delivery' : '. It will be ready for pickup soon'}. Details: ${SITE()}/orders/${o.id}`);
  return {};
}
export async function declineFoodOrder(o: FoodOrder, ownerId: string) {
  const b = await bizOf(o);
  if (!b || b.ownerId !== ownerId) return { error: 'Not your order.' };
  if (o.status !== 'PAID') return { error: 'This order can’t be declined now.' };
  await refund(o, 'DECLINED', `${b.name} couldn't take your order.`);
  return {};
}
export async function completeFoodOrder(o: FoodOrder, ownerId: string) {
  const b = await bizOf(o);
  if (!b || b.ownerId !== ownerId || o.status !== 'ACCEPTED') return { error: 'This order can’t be completed now.' };
  await db.update(O).set({ status: 'DONE', updatedAt: new Date() }).where(eq(O.id, o.id));
  return {};
}

/** Refund paid orders the restaurant didn't answer in time. Runs on order pages and the Protect cron. */
export async function sweepFoodOrders() {
  const due = await db.select().from(O).where(and(eq(O.status, 'PAID'), lt(O.acceptBy, new Date()))).limit(50);
  for (const o of due) { const b = await bizOf(o); await refund(o, 'EXPIRED', `${b?.name ?? 'The restaurant'} didn't answer in time.`); }
}
export const ordersFor = (businessId: string) => db.select().from(O).where(eq(O.businessId, businessId)).orderBy(desc(O.createdAt)).limit(100);
export const myFoodOrders = (userId: string) => db.select().from(O).where(eq(O.userId, userId)).orderBy(desc(O.createdAt)).limit(50);

