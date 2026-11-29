'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireCustomer } from '@/lib/session';
import { liveCond } from '@/lib/listings';
import { PRICING, PROTECT, protectMode } from '@/lib/config';
import { intOrNull, normPhone } from '@/lib/util';
import { acceptDeal, activeDealFor, createDeal, disputeDeal, getDeal, refundDeal, releaseDeal } from '@/lib/protect';

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? '').trim().slice(0, max);

export async function startDeal(fd: FormData) {
  const ref = str(fd, 'ref', 20);
  const u = await requireCustomer(`/protect/new?ref=${ref}`);
  const back = (e: string): never => redirect(`/protect/new?ref=${ref}&error=${e}`);
  if (protectMode() !== 'live') back('off');
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), liveCond())).limit(1);
  if (!l || !PROTECT.categories.includes(l.category)) back('listing');
  if (l.ownerId === u.id) back('own');
  if (await activeDealFor(l.id, u.id)) back('active');
  const amount = intOrNull(fd.get('amount'));
  if (!amount || amount < PROTECT.minAmount || amount > PROTECT.maxAmount) back('amount');
  const handoverDate = str(fd, 'handoverDate', 10);
  const day = new Date(handoverDate + 'T12:00:00'), today = new Date(); today.setHours(0, 0, 0, 0);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(handoverDate) || isNaN(day.getTime()) || day < today || day.getTime() - today.getTime() > 90 * 86400000) back('date');
  const method = str(fd, 'method');
  const phone = normPhone(str(fd, 'phone', 30));
  if (!PRICING.methods.some((m) => m.key === method) || !phone) back('phone');
  if (fd.get('agree') !== 'on') back('agree');
  const deal = await createDeal({ listingId: l.id, buyerId: u.id, ownerId: l.ownerId, amount: amount!, purpose: l.mode === 'rent' ? 'rent' : 'sale_deposit', handoverDate, message: str(fd, 'message', 500), method, phone: phone! });
  redirect(deal.checkout ?? `/protect/${deal.id}`);
}

async function load(fd: FormData) {
  const u = await requireCustomer('/account?tab=payments');
  const d = await getDeal(str(fd, 'id', 60));
  if (!d) redirect('/account?tab=payments');
  return { u, d, role: d.buyerId === u.id ? 'buyer' : d.ownerId === u.id ? 'owner' : null } as const;
}
const done = (id: string, msg = '') => { revalidatePath(`/protect/${id}`); revalidatePath('/account'); redirect(`/protect/${id}${msg ? '?done=' + msg : ''}`); };

export async function ownerAccept(fd: FormData) {
  const { d, role } = await load(fd);
  const phone = normPhone(str(fd, 'payoutPhone', 30)); const method = str(fd, 'payoutMethod');
  if (role !== 'owner') redirect('/account');
  if (!phone || !PRICING.methods.some((m) => m.key === method && m.key !== 'CARD')) redirect(`/protect/${d.id}?error=payout`);
  await acceptDeal(d, phone!, method); done(d.id, 'accepted');
}
export async function ownerDecline(fd: FormData) {
  const { d, role } = await load(fd);
  if (role === 'owner' && d.status === 'HELD') await refundDeal(d, 'The owner declined.', 'owner');
  done(d.id);
}
export async function buyerCancel(fd: FormData) {
  const { d, role } = await load(fd);
  if (role === 'buyer' && d.status === 'HELD') await refundDeal(d, 'You cancelled before the owner accepted.', 'buyer');
  done(d.id);
}
export async function buyerConfirm(fd: FormData) {
  const { d, role } = await load(fd);
  if (role === 'buyer' && d.status === 'ACCEPTED') await releaseDeal(d, 'The buyer confirmed the handover.', 'buyer');
  done(d.id, 'released');
}
export async function buyerReport(fd: FormData) {
  const { d, role } = await load(fd);
  const reason = str(fd, 'reason', 500);
  if (role !== 'buyer') redirect('/account');
  if (reason.length < 10) redirect(`/protect/${d.id}?error=reason`);
  await disputeDeal(d, reason); done(d.id, 'reported');
}
