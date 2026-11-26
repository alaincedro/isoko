'use server';
import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getUser } from '@/lib/session';

export async function toggleFavorite(listingId: string, kind: 'listing' | 'product' = 'listing'): Promise<{ on?: boolean; needLogin?: boolean }> {
  const u = await getUser();
  if (!u) return { needLogin: true };
  if (u.role === 'STAFF') return {}; // staff accounts can't save items
  if (kind === 'product') {
    const pf = schema.productFavorites, w = and(eq(pf.userId, u.id), eq(pf.productId, listingId));
    const [ex] = await db.select().from(pf).where(w).limit(1);
    if (ex) await db.delete(pf).where(w); else await db.insert(pf).values({ userId: u.id, productId: listingId });
    revalidatePath('/account');
    return { on: !ex };
  }
  const f = schema.favorites;
  const [ex] = await db.select().from(f).where(and(eq(f.userId, u.id), eq(f.listingId, listingId))).limit(1);
  if (ex) { await db.delete(f).where(and(eq(f.userId, u.id), eq(f.listingId, listingId))); revalidatePath('/account'); return { on: false }; }
  await db.insert(f).values({ userId: u.id, listingId });
  revalidatePath('/account');
  return { on: true };
}
