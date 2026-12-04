'use server';
import { redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireCustomer } from '@/lib/session';
import { PRICING, LISTING_PLANS, planAmount, planTier } from '@/lib/config';
import { initiatePayment, markPaid, priceFor } from '@/lib/payments';
import { normPhone } from '@/lib/util';

export async function buyPremium(fd: FormData) {
  const ref = String(fd.get('ref') || '');
  const u = await requireCustomer(`/promote/${ref}`);
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, u.id))).limit(1);
  if (!l) redirect('/account');
  const days = Number(fd.get('days')); const amount = priceFor(days);
  const tag = String(fd.get('tag')); const method = String(fd.get('method')); const phone = normPhone(String(fd.get('phone') || ''));
  if (!amount || !PRICING.premiumTags.some((t) => t.key === tag) || !PRICING.methods.some((m) => m.key === method) || !phone) redirect(`/promote/${ref}?error=1`);
  const [pay] = await db.insert(schema.payments).values({ userId: u.id, listingId: l.id, kind: 'PREMIUM', days, tag, amount, method, payerPhone: phone }).returning();
  let res: Awaited<ReturnType<typeof initiatePayment>>;
  try { res = await initiatePayment({ amount, method, phone, reference: pay.id }); } catch { await db.update(schema.payments).set({ status: 'FAILED' }).where(eq(schema.payments.id, pay.id)); redirect(`/promote/${ref}?error=pay`); }
  await db.update(schema.payments).set({ providerRef: res.providerRef }).where(eq(schema.payments.id, pay.id));
  if (res.status === 'PAID') await markPaid(pay.id);
  redirect(res.redirectUrl ?? (res.status === 'PAID' ? `/account?paid=${ref}` : `/account?payment=pending`));
}

export async function buyBusinessPlan(fd: FormData) {
  const u = await requireCustomer('/account?tab=business');
  const method = String(fd.get('method')); const phone = normPhone(String(fd.get('phone') || ''));
  const [biz] = await db.select().from(schema.businesses).where(eq(schema.businesses.ownerId, u.id)).limit(1);
  if (!biz || !phone || !PRICING.methods.some((m) => m.key === method)) redirect('/account?tab=business');
  const [pay] = await db.insert(schema.payments).values({ userId: u.id, kind: 'BUSINESS', amount: PRICING.businessYear, method, payerPhone: phone }).returning();
  let checkout: string | undefined;
  try {
    const res = await initiatePayment({ amount: pay.amount, method, phone, reference: pay.id });
    checkout = res.redirectUrl;
    await db.update(schema.payments).set({ providerRef: res.providerRef }).where(eq(schema.payments.id, pay.id));
    if (res.status === 'PAID') await markPaid(pay.id);
  } catch { await db.update(schema.payments).set({ status: 'FAILED' }).where(eq(schema.payments.id, pay.id)); }
  redirect(checkout ?? '/account?tab=business');
}

/** Listing plan for agents, dealers and landlords (tier + months), paid like Business Pro. */
export async function buyListingPlan(fd: FormData) {
  const u = await requireCustomer('/account/plan');
  const tier = planTier(String(fd.get('tier'))); const months = Number(fd.get('months'));
  const method = String(fd.get('method')); const phone = normPhone(String(fd.get('phone') || ''));
  const amount = tier ? planAmount(tier, months) : null;
  if (!tier || !amount || !PRICING.methods.some((m) => m.key === method) || !phone) redirect(`/account/plan?tier=${tier?.key ?? ''}&error=1`);
  const [pay] = await db.insert(schema.payments).values({ userId: u.id, kind: 'PLAN', tag: tier.key, days: months * LISTING_PLANS.monthDays, amount, method, payerPhone: phone }).returning();
  let checkout: string | undefined; let paid = false;
  try {
    const res = await initiatePayment({ amount, method, phone, reference: pay.id });
    checkout = res.redirectUrl;
    await db.update(schema.payments).set({ providerRef: res.providerRef }).where(eq(schema.payments.id, pay.id));
    if (res.status === 'PAID') { await markPaid(pay.id); paid = true; }
  } catch { await db.update(schema.payments).set({ status: 'FAILED' }).where(eq(schema.payments.id, pay.id)); redirect(`/account/plan?tier=${tier.key}&error=pay`); }
  redirect(checkout ?? (paid ? '/account?tab=listings&plan=paid' : '/account?tab=listings&plan=pending'));
}
