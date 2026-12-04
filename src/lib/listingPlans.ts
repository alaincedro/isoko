import { and, count, eq, gte, inArray } from 'drizzle-orm';
import { db, schema } from './db';
import { LISTING_PLANS, POLICY, planTier, type PlanTier } from './config';
type Payment = typeof schema.payments.$inferSelect;

/**
 * Listing plans (DECISIONS → "Listing plans"): a tier raises how many listings an owner may have live or waiting for
 * verification, and includes a number of verification visits each calendar month. Business Pro stores get
 * LISTING_PLANS.businessProTier while their Pro plan runs. Without either, POLICY.maxLivePerUser applies.
 */
const L = schema.listings;
export const ACTIVE = ['LIVE', 'PENDING_VISIT', 'NEEDS_INFO'];
const DAY = 86400000;

/** The tier a user has now: their own paid plan, else the Business Pro allowance, else none. */
export async function currentPlan(userId: string): Promise<{ tier: PlanTier; until: Date | null; via: 'plan' | 'business' } | null> {
  const [u] = await db.select({ p: schema.users.listPlan, until: schema.users.listPlanUntil }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  const own = u?.until && u.until > new Date() ? planTier(u.p) : undefined;
  if (own) return { tier: own, until: u!.until, via: 'plan' };
  const [biz] = await db.select({ id: schema.businesses.id }).from(schema.businesses).where(and(eq(schema.businesses.ownerId, userId), eq(schema.businesses.plan, 'pro'))).limit(1);
  const bp = biz ? planTier(LISTING_PLANS.businessProTier) : undefined;
  return bp ? { tier: bp, until: null, via: 'business' } : null;
}

/** Start of this calendar month in Kigali (UTC+2). */
const monthStart = () => { const k = new Date(Date.now() + 2 * 3600000); return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), 1) - 2 * 3600000); };

/** How many listings the user may have active, how many they have, and verification visits left this month (plan holders). */
export async function listingAllowance(userId: string) {
  const plan = await currentPlan(userId);
  const [{ n }] = await db.select({ n: count() }).from(L).where(and(eq(L.ownerId, userId), inArray(L.status, ACTIVE)));
  const limit = plan ? Math.max(plan.tier.live, POLICY.maxLivePerUser) : POLICY.maxLivePerUser;
  let visitsUsed = 0;
  if (plan) [{ n: visitsUsed }] = await db.select({ n: count() }).from(schema.visits).innerJoin(L, eq(L.id, schema.visits.listingId)).where(and(eq(L.ownerId, userId), gte(schema.visits.createdAt, monthStart())));
  return { plan, live: n, limit, canAdd: n < limit, visitsUsed, visitsLeft: plan ? Math.max(0, plan.tier.visits - visitsUsed) : Infinity };
}

export const limitMessage = (limit: number, hasPlan: boolean) => hasPlan
  ? `You have ${limit} active listings, the most your plan allows. Close one, or move to a bigger plan.`
  : `You have ${limit} active listings, the most a free account allows. Close one, or choose a listing plan for more.`;

/**
 * A paid PLAN payment (tag = tier key, days = period). The same tier extends from its current end; a different tier
 * starts now, and the days left on the old plan are converted by value into days of the new one (nothing is lost).
 */
export async function onPlanPaid(pay: Payment) {
  const tier = planTier(pay.tag); if (!tier || !pay.days) return;
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, pay.userId)).limit(1); if (!u) return;
  const now = Date.now();
  const left = u.listPlanUntil && u.listPlanUntil.getTime() > now ? u.listPlanUntil.getTime() - now : 0;
  const old = planTier(u.listPlan);
  const carry = !left ? 0 : old?.key === tier.key ? left : old ? Math.round((left * old.monthly) / tier.monthly) : 0;
  await db.update(schema.users).set({ listPlan: tier.key, listPlanUntil: new Date(now + carry + pay.days * DAY) }).where(eq(schema.users.id, u.id));
}

/** A refunded PLAN payment takes its days back off the plan (ending it if nothing is left). */
export async function onPlanRefunded(pay: Payment) {
  if (!pay.days) return;
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, pay.userId)).limit(1);
  if (!u?.listPlanUntil || u.listPlan !== pay.tag) return;
  const until = u.listPlanUntil.getTime() - pay.days * DAY;
  await db.update(schema.users).set(until > Date.now() ? { listPlanUntil: new Date(until) } : { listPlan: null, listPlanUntil: null }).where(eq(schema.users.id, u.id));
}
