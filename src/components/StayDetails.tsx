import { Icon } from './Icon';
import { StayCalendar } from './StayCalendar';
import { MAX_GUESTS, STAY_CALENDAR_DAYS } from '@/lib/config';
import { addDays, nightsOf, parseStay, stayProblem, todayISO, unavailableNights, type StayRef } from '@/lib/stays';
import { rwf } from '@/lib/util';
import { CANCEL_POLICIES, REVIEW_CATEGORIES, STAY_BOOKING, protectMode } from '@/lib/config';
import { loadStayItem, quote } from '@/lib/bookings';
import Link from 'next/link';
import { ReviewCard } from './ReviewCard';
import { Star } from './Stars';
import { fmtAvg, showAvg, stayReviews } from '@/lib/reviews';

type StayInfo = { price: number | null; unit: string; maxGuests: number | null; minNights: number | null };
type DateSP = { checkin?: string; checkout?: string; guests?: string };

/** Everything a stay page needs about the chosen dates: availability, the quote and the calendar data. */
export async function loadStay(item: StayRef, info: StayInfo, sp: DateSP) {
  const today = todayISO(), horizon = addDays(today, STAY_CALENDAR_DAYS);
  const { nights } = await unavailableNights(item, today, horizon);
  const q = parseStay(sp);
  const taken = !!(q.checkin && q.checkout) && nightsOf(q.checkin, q.checkout).some((n) => nights.includes(n) || n < today);
  const problem = q.checkin && q.checkout || q.guests ? stayProblem(info, q, taken) : null;
  return { today, horizon, nights, q, problem, info };
}
type Loaded = Awaited<ReturnType<typeof loadStay>>;

/** Online booking for this stay: fees, total and the Reserve link. Null when booking is off or it's the viewer's own place. */
export async function bookingOffer(kind: 'listing' | 'product', ref: string, s: Loaded, viewerId?: string) {
  const mode = protectMode();
  if (mode === 'off') return null;
  const item = await loadStayItem(kind, ref);
  if (!item || item.hostId === viewerId) return null;
  const q = s.q.nights ? quote(item, s.q.nights) : null;
  const p = new URLSearchParams({ kind, ref }); if (s.q.checkin && s.q.checkout) { p.set('checkin', s.q.checkin); p.set('checkout', s.q.checkout); } p.set('guests', String(s.q.guests ?? 1));
  return { live: mode === 'live', href: `/stays/book?${p}`, q, policy: CANCEL_POLICIES[item.policy], feeModel: item.feeModel };
}
type Offer = Awaited<ReturnType<typeof bookingOffer>>;

/** Dates query string for contact links, so the WhatsApp message names the dates. */
export const stayContactQs = (s: Loaded) => (s.q.checkin && s.q.checkout ? `&checkin=${s.q.checkin}&checkout=${s.q.checkout}${s.q.guests ? `&guests=${s.q.guests}` : ''}` : '');

/** Main column: "Availability" with the guest calendar (pick dates; they go into the URL). */
export function StayAvailability({ s, place }: { s: Loaded; place: string }) {
  return (
    <section className="py-8 border-b border-line" aria-labelledby="avail">
      <h2 id="avail" className="text-[22px] font-semibold tracking-tight">{s.q.nights ? `${s.q.nights} night${s.q.nights === 1 ? '' : 's'} in ${place}` : 'Choose your dates'}</h2>
      <p className="text-[15px] text-mute mt-1 mb-5">{s.info.minNights && s.info.minNights > 1 ? `Minimum stay ${s.info.minNights} nights. ` : ''}Crossed-out dates are already taken.</p>
      <StayCalendar mode="guest" today={s.today} horizon={s.horizon} unavailable={s.nights} checkin={s.q.checkin} checkout={s.q.checkout} minNights={s.info.minNights} />
    </section>
  );
}

/** Side box: price per night, a Check in / Check out / Guests form, the total and whether it is free. */
export function StayQuote({ s, action, offer }: { s: Loaded; action: string; offer?: Offer }) {
  const { q, info, problem } = s;
  const total = info.price != null && q.nights ? info.price * q.nights : null;
  const cell = 'block px-3 py-2.5 min-w-0';
  const ctl = 'w-full bg-transparent outline-none text-sm';
  return (
    <div className="flex flex-col gap-4">
      <div><span className="text-[26px] font-semibold">{info.price == null ? 'Price on request' : rwf(info.price)}</span>{info.price != null && <span className="text-base text-[#484848]"> {info.unit === 'day' ? 'day' : 'night'}</span>}</div>
      <form action={action} className="border border-[#B0B0B0] rounded-xl overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-[#B0B0B0]">
          <label className={cell}><span className="block text-[10px] font-bold tracking-wide">CHECK-IN</span><input type="date" name="checkin" min={s.today} defaultValue={q.checkin} className={ctl} /></label>
          <label className={cell}><span className="block text-[10px] font-bold tracking-wide">CHECKOUT</span><input type="date" name="checkout" min={addDays(s.today, 1)} defaultValue={q.checkout} className={ctl} /></label>
        </div>
        <label className={cell + ' border-t border-[#B0B0B0]'}><span className="block text-[10px] font-bold tracking-wide">GUESTS</span>
          <select name="guests" defaultValue={q.guests ?? ''} className={ctl}><option value="">Add guests</option>{Array.from({ length: Math.min(info.maxGuests ?? MAX_GUESTS, MAX_GUESTS) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} guest{n === 1 ? '' : 's'}</option>)}</select></label>
        <button className="w-full border-t border-[#B0B0B0] py-3 text-sm font-semibold hover:bg-wash min-h-[44px]">{q.nights ? 'Update' : 'Check availability'}</button>
      </form>
      {problem ? <div role="status" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm flex gap-2.5"><Icon name="info" size={18} className="shrink-0" />{problem}. Try other dates.</div>
        : q.nights > 0 && <div role="status" className="rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm flex gap-2.5"><Icon name="check" size={18} sw={2.4} className="shrink-0" />Free for your dates</div>}
      {offer?.live && !problem && q.nights > 0 && <Link href={offer.href} className="btn btn-primary w-full !min-h-[52px] !text-base">Reserve</Link>}
      {offer && !offer.live && <div className="rounded-xl bg-wash px-4 py-3 text-sm text-[#484848]">Online booking with IsokoX Protect is coming soon. Until then, message the host.</div>}
      {offer?.live && !problem && q.nights > 0 && <p className="text-center text-sm text-mute -mt-1">You won’t be charged until you confirm. The host has {STAY_BOOKING.hostAcceptHours} hours to accept.</p>}
      {total != null && !problem && (
        <div className="flex flex-col gap-2 text-[15px]">
          <div className="flex justify-between"><span className="underline">{rwf(info.price)} × {q.nights} {info.unit === 'day' ? 'day' : 'night'}{q.nights === 1 ? '' : 's'}</span><span>{rwf(total)}</span></div>
          {offer?.q && offer.q.guestFee > 0 && <div className="flex justify-between"><span className="underline">IsokoX service fee</span><span>{rwf(offer.q.guestFee)}</span></div>}
          <div className="flex justify-between font-semibold border-t border-line pt-3"><span>Total</span><span>{rwf(offer?.q ? offer.q.total : total)}</span></div>
        </div>)}
      {offer?.live && <div className="text-sm text-[#484848]"><b className="font-semibold">{offer.policy.label} cancellation.</b> {offer.policy.summary}</div>}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute">
        {info.maxGuests && <span className="flex items-center gap-1.5"><Icon name="users" size={15} />Sleeps up to {info.maxGuests}</span>}
        {info.minNights && info.minNights > 1 && <span className="flex items-center gap-1.5"><Icon name="calendar" size={15} />{info.minNights} nights minimum</span>}
      </div>
    </div>
  );
}

/** Phones: Airbnb-style bar pinned to the bottom with the price (or the total for the dates) and the main action. */
export function StayMobileBar({ s, href, label, offer }: { s: Loaded; href: string; label: string; offer?: Offer }) {
  const { q, info, problem } = s;
  const total = info.price != null && q.nights && !problem ? (offer?.q ? offer.q.total : info.price * q.nights) : null;
  const book = offer?.live && !problem && q.nights > 0;
  return (
    <div className="md:hidden action-bar fixed inset-x-0 bottom-0 z-30 bg-white border-t border-line px-4 py-3 flex items-center justify-between gap-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <a href="#avail" className="min-w-0 no-underline">
        {total != null ? <><div className="font-semibold">{rwf(total)}</div><div className="text-sm underline">{q.nights} night{q.nights === 1 ? '' : 's'}</div></>
          : <><div className="font-semibold">{info.price == null ? 'Price on request' : `${rwf(info.price)} night`}</div><div className="text-sm underline">{problem ?? 'Add dates'}</div></>}
      </a>
      {book ? <a href={offer!.href} className="btn btn-primary !min-h-[48px] !px-6 shrink-0">Reserve</a> : <a href={href} className="btn btn-primary !min-h-[48px] !px-6 shrink-0">{label}</a>}
    </div>
  );
}

/** Reviews section on a stay page: overall rating, category averages and the latest reviews (Airbnb layout). */
export async function StayReviews({ kind, id, viewerId }: { kind: 'listing' | 'product'; id: string; viewerId?: string }) {
  const { rating, rows } = await stayReviews(kind, id);
  if (!rows.length) return (
    <section className="py-8 border-b border-line" aria-labelledby="reviews"><h2 id="reviews" className="text-[22px] font-semibold tracking-tight flex items-center gap-2"><Star size={18} />No reviews yet</h2>
      <p className="text-[15px] text-mute mt-1">Guests who book on IsokoX can review their stay after check-out.</p></section>);
  const head = showAvg(rating) ? `${fmtAvg(rating)} · ${rating.count} review${rating.count === 1 ? '' : 's'}` : `${rating.count} review${rating.count === 1 ? '' : 's'}`;
  const card = (r: (typeof rows)[number]) => <ReviewCard key={r.id} r={r} author={r.author} replyAs={viewerId} />;
  return (
    <section className="py-8 border-b border-line" aria-labelledby="reviews">
      <h2 id="reviews" className="text-[22px] font-semibold tracking-tight flex items-center gap-2"><Star size={18} />{head}</h2>
      {showAvg(rating) && <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-3 mt-5">{REVIEW_CATEGORIES.guest.map(([k, label]) => rating.cats[k] != null && (
        <div key={k} className="flex flex-col gap-1.5"><div className="flex justify-between text-[15px]"><span>{label}</span><span className="font-semibold">{rating.cats[k].toFixed(1)}</span></div>
          <div className="h-1 rounded-full bg-[#DDDDDD] overflow-hidden"><div className="h-full bg-ink" style={{ width: `${(rating.cats[k] / 5) * 100}%` }} /></div></div>))}</div>}
      <div className="grid md:grid-cols-2 gap-x-12 gap-y-8 mt-8">{rows.slice(0, 6).map(card)}</div>
      {rows.length > 6 && <details className="mt-6 group"><summary className="btn btn-outline list-none cursor-pointer w-fit group-open:hidden">Show all {rows.length} reviews</summary>
        <div className="grid md:grid-cols-2 gap-x-12 gap-y-8 mt-2">{rows.slice(6).map(card)}</div></details>}
    </section>
  );
}

/** "★ 4.86 · 12 reviews" for the line under a stay's title. */
export async function StayRatingLine({ kind, id }: { kind: 'listing' | 'product'; id: string }) {
  const { rating } = await stayReviews(kind, id);
  if (!rating.count) return <span className="inline-flex items-center gap-1"><Star size={12} />New</span>;
  return <a href="#reviews" className="inline-flex items-center gap-1 font-semibold text-ink"><Star size={12} />{showAvg(rating) ? fmtAvg(rating) + ' · ' : ''}<span className="underline">{rating.count} review{rating.count === 1 ? '' : 's'}</span></a>;
}
