'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { POLICY } from '@/lib/config';
import { intOrNull, normPhone } from '@/lib/util';

async function own(ref: string) {
  const u = await requireUser('/account');
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, u.id))).limit(1);
  if (!l) redirect('/account');
  return { u, l };
}
export async function updateProfile(fd: FormData) {
  const u = await requireUser('/account?tab=settings');
  const phoneRaw = String(fd.get('phone') || '').trim(); const phone = phoneRaw ? normPhone(phoneRaw) : null;
  if (phoneRaw && !phone) redirect('/account?tab=settings&error=phone');
  if (phone && phone !== u.phone) { const [t] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.phone, phone)).limit(1); if (t) redirect('/account?tab=settings&error=phone-taken'); }
  await db.update(schema.users).set({ phone, name: String(fd.get('name') || '').trim().slice(0, 80) || null, email: String(fd.get('email') || '').trim().slice(0, 120) || null, lang: fd.get('lang') === 'rw' ? 'rw' : 'en' }).where(eq(schema.users.id, u.id));
  revalidatePath('/account'); redirect('/account?tab=settings&saved=1');
}
export async function closeListing(fd: FormData) { const { l } = await own(String(fd.get('ref'))); await db.update(schema.listings).set({ status: 'CLOSED', updatedAt: new Date() }).where(eq(schema.listings.id, l.id)); revalidatePath('/account'); redirect('/account'); }
export async function removeListing(fd: FormData) { const { l } = await own(String(fd.get('ref'))); await db.update(schema.listings).set({ status: 'REMOVED', updatedAt: new Date() }).where(eq(schema.listings.id, l.id)); revalidatePath('/account'); redirect('/account'); }
export async function renewListing(fd: FormData) {
  const { l } = await own(String(fd.get('ref')));
  if (l.status === 'EXPIRED' || (l.status === 'LIVE' && l.expiresAt && l.expiresAt.getTime() - Date.now() < 7 * 86400000)) {
    await db.update(schema.listings).set({ status: l.verified ? 'LIVE' : 'PENDING_VISIT', expiresAt: new Date(Date.now() + POLICY.listingLiveDays * 86400000), updatedAt: new Date() }).where(eq(schema.listings.id, l.id));
  }
  revalidatePath('/account'); redirect('/account');
}
export async function saveListing(fd: FormData) {
  const { l } = await own(String(fd.get('ref')));
  const phone = normPhone(String(fd.get('contactPhone') || ''));
  const title = String(fd.get('title') || '').trim().slice(0, 100);
  if (title.length < 5 || !phone) redirect(`/account/listings/${l.ref}?error=1`);
  const priceOnRequest = fd.get('onRequest') === 'on';
  await db.update(schema.listings).set({
    title, description: String(fd.get('description') || '').slice(0, 2000), price: priceOnRequest ? null : intOrNull(fd.get('price')), contactName: String(fd.get('contactName') || l.contactName).slice(0, 60), contactPhone: phone,
    // NEEDS_INFO resubmits for review; live listings stay live (staff can moderate afterwards)
    status: l.status === 'NEEDS_INFO' ? 'PENDING_VISIT' : l.status, needsInfoNote: l.status === 'NEEDS_INFO' ? null : l.needsInfoNote, updatedAt: new Date(),
  }).where(eq(schema.listings.id, l.id));
  redirect('/account?saved=' + l.ref);
}
