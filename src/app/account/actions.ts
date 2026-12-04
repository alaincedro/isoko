'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireCustomer } from '@/lib/session';
import { POLICY } from '@/lib/config';
import { normPhone } from '@/lib/util';
import { listingAllowance } from '@/lib/listingPlans';
import { applyEdit, currentData, diffEdit, needsReview, parseEditForm } from '@/lib/listingEdits';

async function own(ref: string) {
  const u = await requireCustomer('/account');
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, u.id))).limit(1);
  if (!l) redirect('/account');
  return { u, l };
}
export async function updateProfile(fd: FormData) {
  const u = await requireCustomer('/account?tab=settings');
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
  if (l.onlineUntil) redirect('/account?tab=listings&error=timer'); // a paid package's period is set by IsokoX, not renewable here
  if (l.status === 'EXPIRED' && !(await listingAllowance(l.ownerId)).canAdd) redirect('/account?tab=listings&error=limit');
  if (l.status === 'EXPIRED' || (l.status === 'LIVE' && l.expiresAt && l.expiresAt.getTime() - Date.now() < 7 * 86400000)) {
    await db.update(schema.listings).set({ status: l.verified ? 'LIVE' : 'PENDING_VISIT', expiresAt: new Date(Date.now() + POLICY.listingLiveDays * 86400000), updatedAt: new Date() }).where(eq(schema.listings.id, l.id));
  }
  revalidatePath('/account'); redirect('/account');
}
/**
 * Owner edits. On a public listing the change is stored as a pending edit and the listing keeps
 * showing the approved version until staff approve it. Listings not yet public update at once
 * (they are checked in verification before publishing anyway).
 */
export async function saveListing(fd: FormData) {
  const { l } = await own(String(fd.get('ref')));
  const r = parseEditForm(fd, l);
  if (!r.data) redirect(`/account/listings/${l.ref}?error=${r.error}`);
  const d = r.data;
  const E = schema.listingEdits;
  if (needsReview(l)) {
    const photos = await db.select({ url: schema.photos.url }).from(schema.photos).where(eq(schema.photos.listingId, l.id)).orderBy(asc(schema.photos.position));
    const before = currentData(l, photos);
    const changed = diffEdit(before, d, l.category).length > 0 || before.photos.join() !== d.photos.join();
    await db.delete(E).where(and(eq(E.listingId, l.id), inArray(E.status, ['PENDING', 'REJECTED']))); // one open edit per listing
    if (changed) await db.insert(E).values({ listingId: l.id, data: JSON.stringify(d) });
    revalidatePath('/admin'); revalidatePath('/account');
    redirect(changed ? '/account?edit=' + l.ref : '/account');
  }
  await applyEdit(l.id, d);
  // NEEDS_INFO resubmits for review
  if (l.status === 'NEEDS_INFO') await db.update(schema.listings).set({ status: 'PENDING_VISIT', needsInfoNote: null }).where(eq(schema.listings.id, l.id));
  revalidatePath('/account'); redirect('/account?saved=' + l.ref);
}
export async function cancelEdit(fd: FormData) {
  const { l } = await own(String(fd.get('ref')));
  await db.delete(schema.listingEdits).where(eq(schema.listingEdits.listingId, l.id));
  revalidatePath('/account'); redirect(`/account/listings/${l.ref}`);
}
