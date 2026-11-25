'use server';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getUser } from '@/lib/session';

export async function reportListing(fd: FormData) {
  const ref = String(fd.get('ref') || ''); const reason = String(fd.get('reason') || '').slice(0, 200);
  const [l] = await db.select().from(schema.listings).where(eq(schema.listings.ref, ref)).limit(1);
  if (!l || !reason) redirect('/');
  const u = await getUser();
  await db.insert(schema.reports).values({ listingId: l.id, reporterId: u?.id ?? null, reason });
  redirect(`/listings/${ref}?reported=1`);
}
