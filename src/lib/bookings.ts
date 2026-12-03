import { randomInt } from 'crypto';
import { and, eq, inArray, lt } from 'drizzle-orm';
import { db, schema } from './db';
import { gateway, markPaid } from './payments';
import { sendSms } from './sms';
import { CANCEL_POLICIES, DEFAULT_CANCEL_POLICY, MAX_GUESTS, STAY_BOOKING, inHostLaunchOffer, isCancelPolicy, stayHostFee, type CancelPolicy } from './config';
import { liveCond } from './listings';
import { liveProductCond, publicBizCond } from './business';
import { loadCatalog } from './catalog';
import { addDays, blocksFor, isNightlyStay, todayISO, type StayKind } from './stays';
import { rwf } from './util';
import type { Booking } from '@/db/schema';

/**
 * Stay bookings: IsokoX Protect for stays. Screens call these functions; nothing else changes a booking or moves its money.
 *
 *  AWAITING_PAYMENT → REQUESTED (guest paid; nights held; host has hostAcceptHours to accept) | FAILED (payment failed)
 *  REQUESTED → CONFIRMED (host accepts) | DECLINED / EXPIRED / CANCELLED (full refund, nights freed)
 *  CONFIRMED → COMPLETED (paid to the host payoutHoursAfterCheckin after check-in) | CANCELLED (guest: refund by policy; host: full refund)
 *            | DISPUTED (guest reports a problem between check-in and payout) → staff split → COMPLETED / CANCELLED
 */
const B = schema.bookings;
const SITE = () => process.env.SITE_URL || 'http://localhost:3000';
export const BOOKING_STATUS: Record<string, { label: string; guest: string; tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }> = {
  AWAITING_PAYMENT: { label: 'Waiting for payment', guest: 'Waiting for your payment', tone: 'warning' },
  REQUESTED: { label: 'Request: accept or decline', guest: 'Paid, waiting for the host', tone: 'warning' },
  CONFIRMED: { label: 'Confirmed', guest: 'Confirmed', tone: 'info' },
  DISPUTED: { label: 'Problem reported', guest: 'Problem reported', tone: 'danger' },
  COMPLETED: { label: 'Completed', guest: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', guest: 'Cancelled', tone: 'neutral' },
  DECLINED: { label: 'Declined', guest: 'Declined by the host', tone: 'neutral' },
  EXPIRED: { label: 'Expired', guest: 'Host did not reply', tone: 'neutral' },
  FAILED: { label: 'Payment failed', guest: 'Payment failed', tone: 'neutral' },
};
export const OPEN_BOOKING = ['AWAITING_PAYMENT', 'REQUESTED', 'CONFIRMED', 'DISPUTED'];

// ---- the stay being booked
export type StayItem = {
  kind: StayKind; id: string; ref: string; title: string; hostId: string; hostName: string; place: string; photo: string | null;
  price: number; unit: string; maxGuests: number | null; minNights: number | null; policy: CancelPolicy; pro: boolean; href: string; // pro: a Business Pro store (lower host fee)
};
/** A live, night-priced stay with a price, or null. */
export async function loadStayItem(kind: string, ref: string): Promise<StayItem | null> {
  await loadCatalog();
  if (kind === 'listing') {
    const l = await db.query.listings.findFirst({ where: and(eq(schema.listings.ref, ref), liveCond()), with: { photos: { limit: 1 } } });
    if (!l || l.mode !== 'rent' || !isNightlyStay(l.category, l.priceUnit) || !l.price) return null;
    return { kind, id: l.id, ref: l.ref, title: l.title, hostId: l.ownerId, hostName: l.contactName, place: `${l.sector ? l.sector + ', ' : ''}${l.district}`, photo: l.photos[0]?.url ?? null,
      price: l.price, unit: l.priceUnit, maxGuests: l.maxGuests, minNights: l.minNights, policy: isCancelPolicy(l.cancelPolicy) ? l.cancelPolicy : DEFAULT_CANCEL_POLICY, pro: false, href: `/listings/${l.ref}` };
  }
  if (kind === 'product') {
    const P = schema.products, Bz = schema.businesses;
    const [r] = await db.select({ p: P, b: { slug: Bz.slug, name: Bz.name, district: Bz.district, ownerId: Bz.ownerId, plan: Bz.plan } }).from(P).innerJoin(Bz, eq(Bz.id, P.businessId))
      .where(and(eq(P.ref, ref), liveProductCond(), publicBizCond())).limit(1);
    if (!r || !r.b.ownerId || !isNightlyStay(r.p.sector, r.p.priceUnit) || !r.p.price) return null;
    const photos = JSON.parse(r.p.photos || '[]') as string[];
    return { kind, id: r.p.id, ref: r.p.ref, title: r.p.title, hostId: r.b.ownerId, hostName: r.b.name, place: r.b.district, photo: photos[0] ?? null,
      price: r.p.price, unit: r.p.priceUnit, maxGuests: r.p.maxGuests, minNights: r.p.minNights, policy: isCancelPolicy(r.p.cancelPolicy) ? r.p.cancelPolicy : DEFAULT_CANCEL_POLICY,
      pro: r.b.plan === 'pro', href: `/b/${r.b.slug}/p/${r.p.ref}` };
  }
  return null;
}

// ---- money
const pct = (n: number, p: number) => Math.round((n * p) / 100);
/** Guests pay the nights, nothing more; the host's fee comes out of the payout (config: stayHostFee). */
export function quote(item: Pick<StayItem, 'price' | 'pro'>, nights: number, at: Date = new Date()) {
  const subtotal = item.price * nights;
  const hostFee = stayHostFee(subtotal, { pro: item.pro, free: inHostLaunchOffer(at) });
  return { nights, nightly: item.price, subtotal, guestFee: 0, hostFee, total: subtotal, payout: subtotal - hostFee };
}

/** Why these dates can't be booked, or null. */
export async function bookingProblem(item: StayItem, checkin?: string, checkout?: string, guests?: number): Promise<string | null> {
  if (!checkin || !checkout) return 'Choose your check-in and check-out dates.';
  if (checkin < todayISO()) return 'Check-in can’t be in the past.';
  const nights = Math.round((Date.parse(checkout) - Date.parse(checkin)) / 864e5);
  if (nights < 1) return 'Check-out must be after check-in.';
  if (nights > STAY_BOOKING.maxNights) return `Book up to ${STAY_BOOKING.maxNights} nights at a time.`;
  if (item.minNights && nights < item.minNights) return `This place has a ${item.minNights}-night minimum.`;
  if (!guests || guests < 1 || guests > MAX_GUESTS) return 'Say how many guests are coming.';
  if (item.maxGuests && guests > item.maxGuests) return `This place sleeps up to ${item.maxGuests}.`;
  if ((await blocksFor([{ kind: item.kind, id: item.id }], checkin, checkout)).length) return 'Some of these nights were just taken. Choose other dates.';
  return null;
}

// ---- policy
export const checkinAt = (b: Pick<Booking, 'checkin'>) => new Date(`${b.checkin}T${String(STAY_BOOKING.checkinHour).padStart(2, '0')}:00:00${STAY_BOOKING.tz}`);
/** What the guest gets back if they cancel now. `canCancel` is false once the stay has started. */
export function cancellationQuote(b: Booking, now = new Date()) {
  const start = checkinAt(b).getTime();
  const hoursBefore = (start - now.getTime()) / 3.6e6;
  if (b.status === 'REQUESTED' || b.status === 'AWAITING_PAYMENT') return { canCancel: true, pct: 100, refund: b.total, hostGets: 0, note: 'The host hasn’t accepted yet, so you get everything back.' };
  if (b.status !== 'CONFIRMED' || hoursBefore <= 0) return { canCancel: false, pct: 0, refund: 0, hostGets: 0, note: '' };
  const p = CANCEL_POLICIES[isCancelPolicy(b.policy) ? b.policy : DEFAULT_CANCEL_POLICY];
  let refundPct: number = p.elsePct;
  const grace = 'graceHours' in p && now.getTime() - b.createdAt.getTime() <= p.graceHours * 3.6e6 && start - b.createdAt.getTime() >= p.graceMinDays * 864e5;
  if (grace) refundPct = 100;
  else for (const r of p.rules) if (hoursBefore >= r.hours) { refundPct = r.refundPct; break; }
  const nightsBack = pct(b.subtotal, refundPct);
  const kept = b.subtotal - nightsBack;
  const hostGets = kept - Math.round(kept * (b.hostFee / Math.max(1, b.subtotal)));
  const refund = nightsBack + (refundPct === 100 ? b.guestFee : 0);
  return { canCancel: true, pct: refundPct, refund, hostGets, note: `${p.label} policy: ${refundPct}% of the nights back${refundPct === 100 && b.guestFee ? ', plus the service fee' : ''}.` };
}

// ---- state changes
const newRef = () => 'BK-' + randomInt(100000, 999999);
async function log(id: string, status: string, note: string, actor: 'guest' | 'host' | 'staff' | 'system') { await db.insert(schema.bookingEvents).values({ bookingId: id, status, note, actor }); }
async function set(b: Booking, patch: Partial<Booking>, note: string, actor: 'guest' | 'host' | 'staff' | 'system') {
  await db.update(B).set({ ...patch, updatedAt: new Date() }).where(eq(B.id, b.id));
  await log(b.id, patch.status ?? b.status, note, actor);
}
const notify = async (phone: string | null | undefined, msg: string) => { if (phone) await sendSms(phone, msg).catch(() => {}); };
async function hostPhone(b: Booking) {
  if (b.payoutPhone) return b.payoutPhone;
  if (b.itemKind === 'listing') return (await db.select({ p: schema.listings.contactPhone }).from(schema.listings).where(eq(schema.listings.id, b.itemId)).limit(1))[0]?.p;
  return (await db.select({ p: schema.businesses.phone }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(eq(schema.products.id, b.itemId)).limit(1))[0]?.p;
}
const freeNights = (b: Booking) => db.delete(schema.stayBlocks).where(eq(schema.stayBlocks.bookingId, b.id));
export const getBooking = async (id: string) => (await db.select().from(B).where(eq(B.id, id)).limit(1))[0];

export async function createBooking(item: StayItem, p: { guestId: string; checkin: string; checkout: string; guests: number; message: string; method: string; phone: string }) {
  const q = quote(item, Math.round((Date.parse(p.checkout) - Date.parse(p.checkin)) / 864e5));
  let ref = newRef();
  while ((await db.select({ id: B.id }).from(B).where(eq(B.ref, ref)).limit(1)).length) ref = newRef();
  const [b] = await db.insert(B).values({ ref, itemKind: item.kind, itemId: item.id, guestId: p.guestId, hostId: item.hostId, checkin: p.checkin, checkout: p.checkout, guests: p.guests,
    ...q, feeModel: 'host_only', policy: item.policy, message: p.message, guestPhone: p.phone, method: p.method }).returning();
  // Hold the nights straight away so nobody else can book them while the payment goes through.
  await db.insert(schema.stayBlocks).values({ itemKind: item.kind, itemId: item.id, start: p.checkin, end: p.checkout, kind: 'booked', bookingId: b.id, note: ref });
  await log(b.id, 'AWAITING_PAYMENT', `Guest started a booking: ${q.nights} night${q.nights === 1 ? '' : 's'}, ${rwf(q.total)}`, 'guest');
  const [pay] = await db.insert(schema.payments).values({ userId: p.guestId, bookingId: b.id, kind: 'BOOKING', amount: q.total, method: p.method, payerPhone: p.phone }).returning();
  let checkout: string | undefined;
  try {
    const res = await gateway().collect({ amount: q.total, method: p.method, phone: p.phone, reference: pay.id, description: `IsokoX stay ${ref}` });
    checkout = res.redirectUrl;
    await db.update(schema.payments).set({ providerRef: res.providerRef }).where(eq(schema.payments.id, pay.id));
    if (res.status === 'PAID') await markPaid(pay.id);
  } catch {
    await db.update(schema.payments).set({ status: 'FAILED' }).where(eq(schema.payments.id, pay.id));
    await onBookingPaymentFailed(b.id);
  }
  return Object.assign(b, { checkout }); // checkout: card payments, send the guest there
}

/** Called by markPaid when the guest's money arrives. */
export async function onBookingPaid(id: string) {
  const b = await getBooking(id);
  if (!b || b.status !== 'AWAITING_PAYMENT') return;
  await set(b, { status: 'REQUESTED', acceptBy: new Date(Date.now() + STAY_BOOKING.hostAcceptHours * 3.6e6) }, `Payment received. IsokoX is holding ${rwf(b.total)}.`, 'system');
  await notify(await hostPhone(b), `IsokoX: new booking request ${b.ref}, ${b.checkin} to ${b.checkout}, ${b.guests} guest(s). You earn ${rwf(b.payout)}. Accept within ${STAY_BOOKING.hostAcceptHours}h: ${SITE()}/bookings/${b.id}`);
}
export async function onBookingPaymentFailed(id: string) {
  const b = await getBooking(id);
  if (b?.status !== 'AWAITING_PAYMENT') return;
  await freeNights(b);
  await set(b, { status: 'FAILED' }, 'Payment failed or was declined. The nights are free again.', 'system');
}

async function refund(b: Booking, amount: number) {
  if (amount <= 0) return { refundAmount: 0, refundStatus: null, refundRef: null };
  const r = await gateway().refund({ amount, method: b.method, phone: b.guestPhone, reference: 'brefund:' + b.id, description: `IsokoX stay refund ${b.ref}`, originalRef: null });
  return { refundAmount: amount, refundStatus: r.status, refundRef: r.providerRef };
}
async function payout(b: Booking, amount: number) {
  if (amount <= 0 || !b.payoutPhone) return { payoutAmount: amount > 0 ? amount : 0, payoutStatus: amount > 0 ? 'PENDING' : null, payoutRef: null };
  const r = await gateway().payout({ amount, method: b.payoutMethod ?? 'MTN_MOMO', phone: b.payoutPhone, reference: 'bpayout:' + b.id, description: `IsokoX stay payout ${b.ref}` });
  return { payoutAmount: amount, payoutStatus: r.status, payoutRef: r.providerRef };
}

export async function acceptBooking(b: Booking, payoutPhone: string, payoutMethod: string) {
  if (b.status !== 'REQUESTED') return;
  const releaseAfter = new Date(checkinAt(b).getTime() + STAY_BOOKING.payoutHoursAfterCheckin * 3.6e6);
  await set(b, { status: 'CONFIRMED', payoutPhone, payoutMethod, releaseAfter }, 'Host accepted. IsokoX holds the money until after check-in.', 'host');
  await notify(b.guestPhone, `IsokoX: your stay ${b.ref} is confirmed, ${b.checkin} to ${b.checkout}. Details: ${SITE()}/bookings/${b.id}`);
}

/** Full refund (nights + fee) and the nights are freed. */
async function refundAll(b: Booking, status: 'DECLINED' | 'EXPIRED' | 'CANCELLED', reason: string, actor: 'guest' | 'host' | 'staff' | 'system') {
  if (!['REQUESTED', 'CONFIRMED', 'DISPUTED'].includes(b.status)) return;
  const r = await refund(b, b.total);
  await freeNights(b);
  await set(b, { status, cancelledBy: actor, ...r, resolution: reason }, `${reason} Refund of ${rwf(b.total)} ${r.refundStatus === 'PAID' ? 'sent' : 'started'}.`, actor);
  await notify(b.guestPhone, `IsokoX: ${reason} We are refunding ${rwf(b.total)} to ${b.guestPhone} (${b.ref}).`);
}
export const declineBooking = (b: Booking) => (b.status === 'REQUESTED' ? refundAll(b, 'DECLINED', 'The host declined.', 'host') : undefined);
export const hostCancelBooking = (b: Booking) => (b.status === 'CONFIRMED' && checkinAt(b) > new Date() ? refundAll(b, 'CANCELLED', 'The host cancelled your stay.', 'host') : undefined);
export const staffRefundBooking = (b: Booking, note: string) => refundAll(b, 'CANCELLED', note, 'staff');

/** Guest cancels: full refund before the host accepts; after that, by the cancellation policy. */
export async function guestCancelBooking(b: Booking) {
  const c = cancellationQuote(b);
  if (!c.canCancel) return;
  if (b.status === 'REQUESTED') return refundAll(b, 'CANCELLED', 'You cancelled before the host accepted.', 'guest');
  const r = await refund(b, c.refund);
  const po = await payout(b, c.hostGets);
  await freeNights(b);
  await set(b, { status: 'CANCELLED', cancelledBy: 'guest', ...r, ...po, resolution: c.note }, `Guest cancelled. ${rwf(c.refund)} back to the guest, ${rwf(c.hostGets)} to the host. ${c.note}`, 'guest');
  await notify(await hostPhone(b), `IsokoX: the guest cancelled ${b.ref} (${b.checkin}). The nights are open again${c.hostGets ? `; you receive ${rwf(c.hostGets)}` : ''}.`);
}

/** Guest reports a problem between check-in and payout: the money stays held for staff. */
export async function disputeBooking(b: Booking, reason: string) {
  if (b.status !== 'CONFIRMED' || new Date() < checkinAt(b) || (b.releaseAfter && new Date() > b.releaseAfter)) return;
  await set(b, { status: 'DISPUTED', disputeReason: reason }, `Guest reported a problem: ${reason}`, 'guest');
  await notify(await hostPhone(b), `IsokoX: the guest reported a problem with ${b.ref}. The payout is on hold while our team looks into it.`);
}

/** Staff decision on a problem: refund part (or all) of the nights to the guest; the host gets the rest, less their fee. */
export async function resolveBooking(b: Booking, refundNights: number, note: string) {
  if (b.status !== 'DISPUTED') return;
  const back = Math.max(0, Math.min(b.subtotal, refundNights));
  if (back >= b.subtotal) return refundAll(b, 'CANCELLED', note, 'staff');
  const kept = b.subtotal - back;
  const hostGets = kept - Math.round(kept * (b.hostFee / Math.max(1, b.subtotal)));
  const r = await refund(b, back);
  const po = await payout(b, hostGets);
  await set(b, { status: 'COMPLETED', ...r, ...po, resolution: note }, `Decided by IsokoX: ${rwf(back)} back to the guest, ${rwf(hostGets)} to the host. ${note}`, 'staff');
}

/** Time rules: expire unanswered requests, pay hosts after check-in, drop abandoned payments. Run by the Protect cron and on page loads. */
export async function sweepBookings() {
  const now = new Date();
  for (const b of await db.select().from(B).where(and(eq(B.status, 'REQUESTED'), lt(B.acceptBy, now)))) await refundAll(b, 'EXPIRED', `The host did not reply within ${STAY_BOOKING.hostAcceptHours} hours.`, 'system');
  for (const b of await db.select().from(B).where(and(eq(B.status, 'CONFIRMED'), lt(B.releaseAfter, now)))) {
    const po = await payout(b, b.payout);
    await set(b, { status: 'COMPLETED', ...po }, `Stay started with no problem reported. ${rwf(b.payout)} ${po.payoutStatus === 'PAID' ? 'paid' : 'being paid'} to the host.`, 'system');
    await notify(b.payoutPhone, `IsokoX: ${rwf(b.payout)} for stay ${b.ref} is on its way to ${b.payoutPhone}.`);
  }
  const stale = new Date(now.getTime() - 2 * 3.6e6); // unpaid for 2 hours: release the nights
  const { sweepReviews } = await import('./reviews'); await sweepReviews(); // publish reviews whose window closed
  for (const b of await db.select().from(B).where(and(eq(B.status, 'AWAITING_PAYMENT'), lt(B.createdAt, stale)))) await onBookingPaymentFailed(b.id);
}

/** Gateway / staff confirmation that a pending payout or refund went through. */
export async function confirmBookingTransfer(id: string, kind: 'payout' | 'refund', ok: boolean) {
  const b = await getBooking(id);
  if (!b) return;
  if (kind === 'payout' && b.payoutStatus === 'PENDING') await set(b, { payoutStatus: ok ? 'PAID' : 'FAILED' }, ok ? 'Payout confirmed.' : 'Payout failed. Staff will retry.', 'system');
  if (kind === 'refund' && b.refundStatus === 'PENDING') await set(b, { refundStatus: ok ? 'PAID' : 'FAILED' }, ok ? 'Refund confirmed.' : 'Refund failed. Staff will retry.', 'system');
}

export const openBookingFor = async (guestId: string, kind: string, itemId: string) =>
  (await db.select().from(B).where(and(eq(B.guestId, guestId), eq(B.itemKind, kind), eq(B.itemId, itemId), inArray(B.status, ['AWAITING_PAYMENT', 'REQUESTED']))).limit(1))[0];
export const nextDay = (iso: string) => addDays(iso, 1);
