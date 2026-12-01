import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { requireUser } from '@/lib/session';
import { CANCEL_POLICIES, MAX_GUESTS, PRICING, STAY_BOOKING, protectMode } from '@/lib/config';
import { bookingProblem, loadStayItem, quote } from '@/lib/bookings';
import { parseStay } from '@/lib/stays';
import { rwf } from '@/lib/util';
import { bookStay } from '@/app/bookings/actions';

const ERR: Record<string, string> = {
  off: 'Online booking is not open yet. Message the host instead.', gone: 'This stay is no longer available.', own: 'You can’t book your own place.',
  dates: 'Those dates can’t be booked any more. Choose other dates.', open: 'You already have a booking waiting for this place. Open it from Trips.',
  phone: 'Choose how you pay and enter a valid Mobile Money number.', agree: 'Please accept the cancellation policy and booking terms.',
};

export const dynamic = 'force-dynamic';
/** Airbnb-style "Confirm and pay": trip details and payment on the left, the stay and price details on the right. */
export default async function BookStay({ searchParams }: { searchParams: Promise<{ kind?: string; ref?: string; checkin?: string; checkout?: string; guests?: string; error?: string }> }) {
  const sp = await searchParams;
  const q = parseStay(sp);
  const here = `/stays/book?kind=${sp.kind}&ref=${sp.ref}&checkin=${q.checkin ?? ''}&checkout=${q.checkout ?? ''}&guests=${q.guests ?? 1}`;
  const u = await requireUser(here);
  const item = await loadStayItem(sp.kind ?? '', sp.ref ?? '');
  if (!item) notFound();
  const guests = q.guests ?? 1;
  const problem = item.hostId === u.id ? ERR.own : protectMode() !== 'live' ? ERR.off : await bookingProblem(item, q.checkin, q.checkout, guests);
  const money = q.nights ? quote(item, q.nights) : null;
  const policy = CANCEL_POLICIES[item.policy];
  const back = `${item.href}?checkin=${q.checkin ?? ''}&checkout=${q.checkout ?? ''}&guests=${guests}`;
  return (
    <Shell space="stays"><main className="max-w-[1120px] mx-auto px-4 md:px-10 pt-6 pb-16">
      <Link href={back} className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />Back</Link>
      <h1 className="text-[28px] md:text-[32px] font-bold tracking-tight mt-1">Confirm and pay</h1>
      {(sp.error && ERR[sp.error]) && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{ERR[sp.error]}</div>}
      {problem && !sp.error && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{problem} <Link href={back} className="underline font-semibold">Change dates</Link></div>}

      <div className="grid md:grid-cols-[1fr_400px] gap-10 lg:gap-16 mt-6 items-start">
        <form action={bookStay} className="flex flex-col order-2 md:order-1">
          {(['kind', 'ref'] as const).map((k) => <input key={k} type="hidden" name={k} value={sp[k]} />)}
          <section className="pb-7 border-b border-line">
            <h2 className="text-[22px] font-semibold tracking-tight mb-4">Your trip</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <label><span className="lbl">Check-in</span><input type="date" name="checkin" defaultValue={q.checkin} className="field" required /></label>
              <label><span className="lbl">Check-out</span><input type="date" name="checkout" defaultValue={q.checkout} className="field" required /></label>
              <label className="sm:col-span-2"><span className="lbl">Guests</span><select name="guests" defaultValue={guests} className="field">{Array.from({ length: Math.min(item.maxGuests ?? MAX_GUESTS, MAX_GUESTS) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} guest{n === 1 ? '' : 's'}</option>)}</select></label>
            </div>
          </section>
          <section className="py-7 border-b border-line">
            <h2 className="text-[22px] font-semibold tracking-tight mb-1">Pay with</h2>
            <p className="text-sm text-mute mb-4">You approve the payment on your phone. IsokoX holds it and pays the host only after you check in.</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <label><span className="lbl">Method</span><select name="method" className="field">{PRICING.methods.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select></label>
              <label><span className="lbl">Mobile Money number</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={u.phone ?? ''} placeholder="078 123 4567" required className="field" /></label>
            </div>
          </section>
          <section className="py-7 border-b border-line">
            <h2 className="text-[22px] font-semibold tracking-tight mb-1">Message the host</h2>
            <p className="text-sm text-mute mb-4">Say who is coming and roughly when you arrive.</p>
            <textarea name="message" rows={3} maxLength={500} placeholder="Hello! We are two friends visiting Lake Kivu, arriving around 4 pm." className="field" />
          </section>
          <section className="py-7 border-b border-line">
            <h2 className="text-[22px] font-semibold tracking-tight mb-2">Cancellation policy: {policy.label}</h2>
            <p className="text-[15px] text-[#484848] leading-relaxed">{policy.summary} If the host declines, doesn’t reply within {STAY_BOOKING.hostAcceptHours} hours or cancels, you get everything back.</p>
          </section>
          <section className="py-7 flex flex-col gap-5">
            <label className="flex items-start gap-3 text-[15px] cursor-pointer"><input type="checkbox" name="agree" required className="mt-1 w-5 h-5 accent-[#222] shrink-0" />
              <span>I agree to the cancellation policy, the <Link href="/legal/protect" className="underline">IsokoX Protect terms</Link> and the <Link href="/legal/terms" className="underline">Terms</Link>. The host has {STAY_BOOKING.hostAcceptHours} hours to accept; IsokoX holds my payment until then.</span></label>
            <button disabled={!!problem} className="btn btn-primary self-stretch sm:self-start !px-10 !min-h-[52px] !text-base disabled:opacity-40">{money ? `Request to book · ${rwf(money.total)}` : 'Request to book'}</button>
          </section>
        </form>

        <aside className="order-1 md:order-2 border border-line rounded-2xl p-6 flex flex-col gap-5 md:sticky md:top-4">
          <div className="flex gap-4">
            <div className="w-[110px] h-[96px] rounded-xl overflow-hidden bg-wash shrink-0 grid place-items-center">{/* eslint-disable-next-line @next/next/no-img-element */}
              {item.photo ? <img src={item.photo} alt="" className="w-full h-full object-cover" /> : <Icon name="bed" size={36} sw={1.2} className="opacity-40" />}</div>
            <div className="min-w-0"><div className="font-semibold leading-snug">{item.title}</div><div className="text-sm text-mute mt-1">{item.place}</div><div className="text-sm text-mute">Hosted by {item.hostName}</div></div>
          </div>
          <div className="border-t border-line pt-5">
            <div className="font-semibold mb-1">{q.label || 'Choose dates'}</div>
          </div>
          {money && <div className="border-t border-line pt-5 flex flex-col gap-2.5 text-[15px]">
            <div className="font-semibold text-lg mb-1">Price details</div>
            <div className="flex justify-between"><span>{rwf(money.nightly)} × {money.nights} night{money.nights === 1 ? '' : 's'}</span><span>{rwf(money.subtotal)}</span></div>
            {money.guestFee > 0 && <div className="flex justify-between"><span>IsokoX service fee</span><span>{rwf(money.guestFee)}</span></div>}
            <div className="flex justify-between font-semibold border-t border-line pt-3 mt-1"><span>Total (RWF)</span><span>{rwf(money.total)}</span></div>
          </div>}
          <div className="rounded-xl bg-wash p-4 flex gap-3 text-sm text-[#484848]"><Icon name="shield" size={20} className="shrink-0" /><span><b className="text-ink">IsokoX Protect.</b> Your money is held by IsokoX, not sent to the host, and paid to them {STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in if nothing is wrong.</span></div>
        </aside>
      </div>
    </main></Shell>
  );
}
