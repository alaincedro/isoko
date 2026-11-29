'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireCustomer } from '@/lib/session';
import { MAX_GUESTS, PRICING, REVIEWS, REVIEW_CATEGORIES, protectMode } from '@/lib/config';
import { respondToReview, submitReview } from '@/lib/reviews';
import { normPhone } from '@/lib/util';
import { acceptBooking, bookingProblem, createBooking, declineBooking, disputeBooking, getBooking, guestCancelBooking, hostCancelBooking, loadStayItem, openBookingFor } from '@/lib/bookings';
import { parseStay } from '@/lib/stays';

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? '').trim().slice(0, max);

export async function bookStay(fd: FormData) {
  const kind = str(fd, 'kind', 10), ref = str(fd, 'ref', 20);
  const q = parseStay({ checkin: str(fd, 'checkin', 10), checkout: str(fd, 'checkout', 10), guests: str(fd, 'guests', 3) });
  const here = `/stays/book?kind=${kind}&ref=${ref}&checkin=${q.checkin ?? ''}&checkout=${q.checkout ?? ''}&guests=${q.guests ?? 1}`;
  const u = await requireCustomer(here);
  const back = (e: string): never => redirect(`${here}&error=${e}`);
  if (protectMode() !== 'live') back('off');
  const item = await loadStayItem(kind, ref);
  if (!item) back('gone');
  if (item!.hostId === u.id) back('own');
  if (await bookingProblem(item!, q.checkin, q.checkout, Math.min(q.guests ?? 0, MAX_GUESTS))) back('dates');
  if (await openBookingFor(u.id, kind, item!.id)) back('open');
  const method = str(fd, 'method'), phone = normPhone(str(fd, 'phone', 30));
  if (!PRICING.methods.some((m) => m.key === method) || !phone) back('phone');
  if (fd.get('agree') !== 'on') back('agree');
  const b = await createBooking(item!, { guestId: u.id, checkin: q.checkin!, checkout: q.checkout!, guests: q.guests!, message: str(fd, 'message', 500), method, phone: phone! });
  redirect(b.checkout ?? `/bookings/${b.id}?done=sent`);
}

async function load(fd: FormData) {
  const u = await requireCustomer('/account?tab=trips');
  const b = await getBooking(str(fd, 'id', 60));
  if (!b) redirect('/account?tab=trips');
  return { b, role: b.guestId === u.id ? 'guest' : b.hostId === u.id ? 'host' : null } as const;
}
const done = (id: string, msg = ''): never => { revalidatePath(`/bookings/${id}`); revalidatePath('/account'); redirect(`/bookings/${id}${msg ? '?done=' + msg : ''}`); };

export async function hostAccept(fd: FormData) {
  const { b, role } = await load(fd);
  if (role !== 'host') redirect('/account');
  const phone = normPhone(str(fd, 'payoutPhone', 30)), method = str(fd, 'payoutMethod');
  if (!phone || !PRICING.methods.some((m) => m.key === method && m.key !== 'CARD')) redirect(`/bookings/${b.id}?error=payout`);
  await acceptBooking(b, phone!, method); done(b.id, 'accepted');
}
export async function hostDecline(fd: FormData) { const { b, role } = await load(fd); if (role === 'host') await declineBooking(b); done(b.id, 'declined'); }
export async function hostCancel(fd: FormData) { const { b, role } = await load(fd); if (role === 'host') await hostCancelBooking(b); done(b.id, 'cancelled'); }
export async function guestCancel(fd: FormData) { const { b, role } = await load(fd); if (role === 'guest') await guestCancelBooking(b); done(b.id, 'cancelled'); }
export async function guestReport(fd: FormData) {
  const { b, role } = await load(fd);
  const reason = str(fd, 'reason', 500);
  if (role !== 'guest') redirect('/account');
  if (reason.length < 10) redirect(`/bookings/${b.id}?error=reason`);
  await disputeBooking(b, reason); done(b.id, 'reported');
}

// ---- reviews
export async function writeReview(fd: FormData) {
  const u = await requireCustomer('/account?tab=trips');
  const b = await getBooking(str(fd, 'id', 60));
  if (!b) redirect('/account?tab=trips');
  const by = b.guestId === u.id ? 'guest' : b.hostId === u.id ? 'host' : null;
  if (!by) redirect('/account');
  const back = (e: string): never => redirect(`/bookings/${b.id}/review?error=${e}`);
  const rating = Number(fd.get('rating'));
  if (!(rating >= 1 && rating <= 5)) back('rating');
  const scores: Record<string, number> = {};
  for (const [k] of REVIEW_CATEGORIES[by!]) { const v = Number(fd.get('s_' + k)); if (v >= 1 && v <= 5) scores[k] = v; }
  if (Object.keys(scores).length < REVIEW_CATEGORIES[by!].length) back('scores');
  const comment = str(fd, 'comment', REVIEWS.maxComment);
  if (comment.length < REVIEWS.minComment) back('comment');
  const r = await submitReview(b, by!, u.id, { rating, scores, comment, privateNote: str(fd, 'privateNote', 500) });
  if ('error' in r && r.error) back(r.error);
  revalidatePath(`/bookings/${b.id}`); revalidatePath('/account');
  redirect(`/bookings/${b.id}?done=${'published' in r && r.published ? 'review-published' : 'review-waiting'}`);
}
export async function replyToReview(fd: FormData) {
  const u = await requireCustomer('/account?mode=hosting&tab=reviews');
  const text = str(fd, 'response', 500);
  const back = str(fd, 'back', 200).startsWith('/') ? str(fd, 'back', 200) : '/account?mode=hosting&tab=reviews';
  if (text.length >= 2) await respondToReview(str(fd, 'id', 60), u.id, text);
  revalidatePath('/', 'layout'); redirect(back);
}
