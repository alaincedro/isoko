import { windowCond } from './onlineWindow';
import { and, count, eq, inArray, notInArray } from 'drizzle-orm';
import { db, schema } from './db';
import { POLICY } from './config';
import { parseJson, slugify } from './util';
import type { Business } from '@/db/schema';

const B = schema.businesses, P = schema.products;
export type BizDoc = { name: string; label: string };

export const myBusiness = async (userId: string) => (await db.select().from(B).where(eq(B.ownerId, userId)).limit(1))[0] as Business | undefined;
export const bizDocs = (b: Pick<Business, 'documents'>) => parseJson<BizDoc[]>(b.documents, []);
export const productPhotos = (p: { photos: string }) => parseJson<string[]>(p.photos, []);
export const productSpecs = (p: { specs: string }) => parseJson<[string, string][]>(p.specs, []);

const suspendedOwners = () => db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.suspended, true));
/** A business is public only once staff approved its documents, and while its owner is in good standing. */
export const publicBizCond = () => and(eq(B.status, 'APPROVED'), notInArray(B.ownerId, suspendedOwners()))!;
/** A product is public when it is live and its business is public. */
export const liveProductCond = () => and(eq(P.status, 'LIVE'), windowCond(P.onlineFrom, P.onlineUntil), inArray(P.businessId, db.select({ id: B.id }).from(B).where(publicBizCond())))!;

export async function uniqueSlug(name: string, exceptId?: string) {
  const base = slugify(name);
  for (let i = 1; i < 50; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const [hit] = await db.select({ id: B.id }).from(B).where(eq(B.slug, slug)).limit(1);
    if (!hit || hit.id === exceptId) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function productAllowance(b: Business) {
  const [{ n }] = await db.select({ n: count() }).from(P).where(and(eq(P.businessId, b.id), eq(P.status, 'LIVE')));
  const limit = b.plan === 'pro' ? Infinity : POLICY.businessFreeProducts;
  return { live: n, limit, canAdd: n < limit };
}

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
