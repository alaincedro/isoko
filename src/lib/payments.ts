import { createHmac, timingSafeEqual } from 'crypto';
import { eq } from 'drizzle-orm';
import { db, schema } from './db';
import { PRICING } from './config';
import { urubutopay } from './urubutopay';

/**
 * Payment gateway seam. Everything that moves money goes through gateway():
 *  - collect: ask the payer to approve a MoMo / Airtel / card payment
 *  - payout:  send money to an owner (IsokoX Protect release)
 *  - refund:  return money to a payer
 *  - parseWebhook: turn the gateway's callback into { reference, status }
 * Set PAYMENTS_PROVIDER. "mock" approves instantly (dev). "manual" leaves everything PENDING for staff to confirm.
 * To go live: add the licensed gateway as one more entry in GATEWAYS (same four functions) and set PAYMENTS_PROVIDER to its key.
 */
/** redirectUrl: a hosted checkout (card) the payer must be sent to; the payment is confirmed later by the webhook. */
export type MoneyResult = { status: 'PAID' | 'PENDING'; providerRef: string; redirectUrl?: string };
type Move = { amount: number; method: string; phone: string; reference: string; description: string };
export type Gateway = {
  collect(p: Move): Promise<MoneyResult>;
  payout(p: Move): Promise<MoneyResult>;
  refund(p: Move & { originalRef: string | null }): Promise<MoneyResult>;
  /** null = reject (401). IGNORE = authentic but nothing to settle yet (acknowledge with 200). ack = body to answer with. */
  parseWebhook(req: Request, raw: string): Promise<{ reference: string; providerRef: string; status: 'PAID' | 'FAILED' | 'IGNORE'; ack?: unknown } | null>;
};

/** Default webhook check: HMAC-SHA256 of the raw body with PAYMENTS_WEBHOOK_SECRET, hex, in X-Signature. Adjust to the gateway's scheme. */
export function verifySignature(raw: string, signature: string | null) {
  const secret = process.env.PAYMENTS_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const want = createHmac('sha256', secret).update(raw).digest('hex');
  return want.length === signature.length && timingSafeEqual(Buffer.from(want), Buffer.from(signature));
}
const jsonWebhook: Gateway['parseWebhook'] = async (req, raw) => {
  if (!verifySignature(raw, req.headers.get('x-signature'))) return null;
  try { const b = JSON.parse(raw); return b.reference ? { reference: String(b.reference), providerRef: String(b.providerRef ?? ''), status: b.status === 'PAID' ? 'PAID' : 'FAILED' } : null; } catch { return null; }
};

const GATEWAYS: Record<string, Gateway> = {
  mock: {
    collect: async (p) => ({ status: 'PAID', providerRef: 'MOCK-' + p.reference }),
    payout: async (p) => ({ status: 'PAID', providerRef: 'MOCK-PO-' + p.reference }),
    refund: async (p) => ({ status: 'PAID', providerRef: 'MOCK-RF-' + p.reference }),
    parseWebhook: jsonWebhook,
  },
  manual: {
    collect: async (p) => ({ status: 'PENDING', providerRef: 'MANUAL-' + p.reference }),
    payout: async (p) => ({ status: 'PENDING', providerRef: 'MANUAL-PO-' + p.reference }),
    refund: async (p) => ({ status: 'PENDING', providerRef: 'MANUAL-RF-' + p.reference }),
    parseWebhook: jsonWebhook,
  },
  urubutopay, // UrubutoPay (BK): src/lib/urubutopay.ts
};
export function gateway(): Gateway {
  const key = process.env.PAYMENTS_PROVIDER || 'mock';
  const g = GATEWAYS[key];
  if (!g) throw new Error(`Payments provider "${key}" is not implemented yet. Add it to GATEWAYS in src/lib/payments.ts`);
  return g;
}

/** Collect a payment (kept for existing callers: premium, business plan). */
export const initiatePayment = (p: { amount: number; method: string; phone: string; reference: string }) => gateway().collect({ ...p, description: 'IsokoX' });

export function priceFor(days: number) { return PRICING.premium.find((x) => x.days === days)?.amount ?? null; }

export async function markPaid(paymentId: string) {
  const [pay] = await db.select().from(schema.payments).where(eq(schema.payments.id, paymentId)).limit(1);
  if (!pay || pay.status === 'PAID') return;
  await db.update(schema.payments).set({ status: 'PAID', updatedAt: new Date() }).where(eq(schema.payments.id, paymentId));
  if (pay.kind === 'PREMIUM' && pay.listingId && pay.days) {
    const [l] = await db.select().from(schema.listings).where(eq(schema.listings.id, pay.listingId)).limit(1);
    const base = l?.promotedUntil && l.promotedUntil > new Date() ? l.promotedUntil : new Date();
    await db.update(schema.listings).set({ plan: 'premium', tag: pay.tag, promotedUntil: new Date(base.getTime() + pay.days * 86400000), updatedAt: new Date() }).where(eq(schema.listings.id, pay.listingId));
  }
  if (pay.kind === 'PLAN') { const { onPlanPaid } = await import('./listingPlans'); await onPlanPaid({ ...pay, status: 'PAID' }); }
  if (pay.kind === 'BUSINESS') await db.update(schema.businesses).set({ plan: 'pro' }).where(eq(schema.businesses.ownerId, pay.userId));
  if (pay.kind === 'PROTECT' && pay.dealId) { const { onDealPaid } = await import('./protect'); await onDealPaid(pay.dealId); const { onAuctionDealPaid } = await import('./auctions'); await onAuctionDealPaid(pay.dealId); }
  if (pay.kind === 'AUCTION' && pay.auctionId) { const { onAuctionPaid } = await import('./auctions'); await onAuctionPaid(pay.auctionId); }
  if (pay.kind === 'BOOKING' && pay.bookingId) { const { onBookingPaid } = await import('./bookings'); await onBookingPaid(pay.bookingId); }
  if (pay.kind === 'FOOD' && pay.foodOrderId) { const { onFoodOrderPaid } = await import('./foodOrders'); await onFoodOrderPaid(pay.foodOrderId); }
}
export async function markFailed(paymentId: string) {
  const [pay] = await db.select().from(schema.payments).where(eq(schema.payments.id, paymentId)).limit(1);
  if (!pay || pay.status !== 'PENDING') return;
  await db.update(schema.payments).set({ status: 'FAILED', updatedAt: new Date() }).where(eq(schema.payments.id, paymentId));
  if (pay.kind === 'PROTECT' && pay.dealId) { const { onDealPaymentFailed } = await import('./protect'); await onDealPaymentFailed(pay.dealId); }
  if (pay.kind === 'BOOKING' && pay.bookingId) { const { onBookingPaymentFailed } = await import('./bookings'); await onBookingPaymentFailed(pay.bookingId); }
  if (pay.kind === 'FOOD' && pay.foodOrderId) { const { onFoodPaymentFailed } = await import('./foodOrders'); await onFoodPaymentFailed(pay.foodOrderId); }
}
