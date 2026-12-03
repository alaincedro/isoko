'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireCustomer } from '@/lib/session';

export async function saveSearch(fd: FormData) {
  const query = String(fd.get('query') ?? '').slice(0, 500), label = String(fd.get('label') ?? 'Search').slice(0, 120);
  const u = await requireCustomer(`/search?${query}`);
  if (query) await db.insert(schema.savedSearches).values({ userId: u.id, query, label }).onConflictDoNothing();
  redirect(`/search?${query}`);
}

export async function deleteSearch(fd: FormData) {
  const u = await requireCustomer('/searches');
  await db.delete(schema.savedSearches).where(and(eq(schema.savedSearches.id, String(fd.get('id'))), eq(schema.savedSearches.userId, u.id)));
  revalidatePath('/searches');
}
