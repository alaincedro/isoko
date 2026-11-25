import { eq } from 'drizzle-orm';
import { db, schema } from './db';
import { PRICING } from './config';

// Provider interface. "mock" approves instantly (dev). "manual" leaves PENDING for staff to confirm in admin.
// Add MTN MoMo / Airtel Money here once merchant API access is approved: initiate() sends the prompt, a webhook calls markPaid().
export async function initiatePayment(p: { amount: number; method: string; phone: string; reference: string }): Promise<{ status: 'PAID' | 'PENDING'; providerRef: string }> {
  const provider = process.env.PAYMENTS_PROVIDER || 'mock';
  if (provider === 'mock') return { status: 'PAID', providerRef: 'MOCK-' + p.reference };
  if (provider === 'manual') return { status: 'PENDING', providerRef: 'MANUAL-' + p.reference };
  throw new Error(`Payments provider "${provider}" is not implemented yet. Add it in src/lib/payments.ts`);
}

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
  if (pay.kind === 'BUSINESS') await db.update(schema.businesses).set({ plan: 'pro' }).where(eq(schema.businesses.ownerId, pay.userId));
}
