'use server';
import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getUser } from '@/lib/session';

export async function toggleFavorite(listingId: string): Promise<{ on?: boolean; needLogin?: boolean }> {
  const u = await getUser();
  if (!u) return { needLogin: true };
  const f = schema.favorites;
  const [ex] = await db.select().from(f).where(and(eq(f.userId, u.id), eq(f.listingId, listingId))).limit(1);
  if (ex) { await db.delete(f).where(and(eq(f.userId, u.id), eq(f.listingId, listingId))); revalidatePath('/account'); return { on: false }; }
  await db.insert(f).values({ userId: u.id, listingId });
  revalidatePath('/account');
  return { on: true };
}
