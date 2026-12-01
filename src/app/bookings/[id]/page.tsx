import Link from 'next/link';
import { openConversation } from '@/lib/messages';
import { notFound } from 'next/navigation';
import { asc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { ConfirmButton } from '@/components/AdminClient';
import { requireUser } from '@/lib/session';
import { CANCEL_POLICIES, DEFAULT_CANCEL_POLICY, PRICING, STAY_BOOKING, isCancelPolicy } from '@/lib/config';
import { BOOKING_STATUS, cancellationQuote, checkinAt, sweepBookings } from '@/lib/bookings';
import { rwf } from '@/lib/util';
import { fmtAvg, guestRating, reviewOpen, reviewsFor, windowOf } from '@/lib/reviews';
import { ReviewCard } from '@/components/ReviewCard';
import { Star } from '@/components/Stars';
import { guestCancel, guestReport, hostAccept, hostCancel, hostDecline } from '../actions';

export const dynamic = 'force-dynamic';
const DONE: Record<string, string> = {
  sent: 'Request sent. IsokoX is holding your payment; the host has 24 hours to accept.', accepted: 'Accepted. The guest has been told.',
  declined: 'Declined. The guest is being refunded in full.', cancelled: 'Cancelled. Refunds and payouts are on their way.', reported: 'Problem reported. The payout is on hold and our team will call you both.',
  'review-waiting': 'Thanks for your review. It appears once the other side reviews too, or when the review window closes.', 'review-published': 'Thanks! Both reviews are now published.',
};
const day = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const when = (d: Date) => d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' });

/** One stay booking, for the guest, the host and staff. Each sees their own numbers and actions. */
export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const u = await requireUser(`/bookings/${id}`);
  await sweepBookings();
  const b = await db.query.bookings.findFirst({ where: eq(schema.bookings.id, id), with: { guest: { columns: { name: true, username: true } }, events: { orderBy: asc(schema.bookingEvents.createdAt) } } });
  const role = b?.guestId === u.id ? 'guest' : b?.hostId === u.id ? 'host' : u.role === 'STAFF' ? 'staff' : null;
  if (!b || !role) notFound();
  // The stay may be hidden later; the booking still shows what was booked.
  const [stay] = b.itemKind === 'listing'
    ? await db.select({ title: schema.listings.title, ref: schema.listings.ref, place: schema.listings.district, slug: schema.listings.ref }).from(schema.listings).where(eq(schema.listings.id, b.itemId)).limit(1)
    : await db.select({ title: schema.products.title, ref: schema.products.ref, place: schema.businesses.district, slug: schema.businesses.slug }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(eq(schema.products.id, b.itemId)).limit(1);
  const href = stay ? (b.itemKind === 'listing' ? `/listings/${stay.ref}` : `/b/${stay.slug}/p/${stay.ref}`) : '#';
  const st = BOOKING_STATUS[b.status];
  const policy = CANCEL_POLICIES[isCancelPolicy(b.policy) ? b.policy : DEFAULT_CANCEL_POLICY];
  const cq = cancellationQuote(b);
  const started = new Date() >= checkinAt(b);
  const canReport = role === 'guest' && b.status === 'CONFIRMED' && started && (!b.releaseAfter || new Date() < b.releaseAfter);
  const back = role === 'host' ? '/account?mode=hosting&tab=reservations' : role === 'guest' ? '/account?tab=trips' : '/admin/protect';
  const guestName = b.guest.name || '@' + b.guest.username;
  const revs = await reviewsFor(b.id);
  const by = role === 'guest' ? 'guest' : role === 'host' ? 'host' : null;
  const mine = revs.find((r) => r.by === by), theirs = revs.find((r) => r.by !== by);
  const canWrite = !!by && !mine && reviewOpen(b);
  const gr = role === 'host' && ['REQUESTED', 'CONFIRMED'].includes(b.status) ? await guestRating(b.guestId) : null;
  const authors = revs.length ? await db.select({ id: schema.users.id, name: schema.users.name, username: schema.users.username }).from(schema.users).where(inArray(schema.users.id, revs.map((r) => r.authorId))) : [];
  const authorOf = (id: string) => authors.find((a) => a.id === id) ?? { name: null, username: 'user' };
  // Guest and host talk on IsokoX; once the host has accepted (money held by IsokoX), their phones show here too.
  const chat = role !== 'staff' ? await openConversation({ kind: b.itemKind as 'listing' | 'product', id: b.itemId }, b.guestId) : null;
  const chatHref = chat && !('error' in chat) ? `/messages/${chat.id}` : null;
  const accepted = ['CONFIRMED', 'DISPUTED', 'COMPLETED'].includes(b.status);
  const otherPhone = !accepted || role === 'staff' ? null : role === 'guest'
    ? (b.itemKind === 'listing' ? (await db.select({ p: schema.listings.contactPhone }).from(schema.listings).where(eq(schema.listings.id, b.itemId)).limit(1))[0]?.p
      : (await db.select({ p: schema.businesses.phone }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(eq(schema.products.id, b.itemId)).limit(1))[0]?.p) ?? null
    : b.guestPhone;
  const btn = 'btn !min-h-[44px]';
  const row = (a: string, v: string, strong = false) => <div className={'flex justify-between gap-4 ' + (strong ? 'font-semibold border-t border-line pt-3 mt-1' : '')}><span>{a}</span><span>{v}</span></div>;
  return (
    <Shell staffView space="stays"><main className="max-w-[1000px] mx-auto px-4 md:px-10 pt-6 pb-16">
      <Link href={back} className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />{role === 'host' ? 'Reservations' : role === 'guest' ? 'Trips' : 'IsokoX Protect'}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-1">
        <h1 className="text-[28px] md:text-[32px] font-bold tracking-tight">{role === 'host' ? `Reservation ${b.ref}` : `Your stay ${b.ref}`}</h1>
        <span className={`chip chip-${st.tone} !text-sm`}>{role === 'guest' ? st.guest : st.label}</span></div>
      {sp.done && DONE[sp.done] && <div role="status" className="mt-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">{DONE[sp.done]}</div>}
      {sp.error === 'payout' && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Choose MTN MoMo or Airtel Money and enter a valid number to receive the money.</div>}
      {sp.error === 'reason' && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Tell us what is wrong in a sentence or two.</div>}

      {chatHref && <div className="mt-4 card p-4 flex flex-wrap items-center gap-3 justify-between">
        <span className="text-sm">{otherPhone ? <><b>{role === 'guest' ? 'Host' : 'Guest'}:</b> contact details are unlocked for this stay.</> : <>Questions? Message the {role === 'guest' ? 'host' : 'guest'} on IsokoX. Phone numbers unlock once the booking is accepted.</>}</span>
        <span className="flex flex-wrap gap-2"><Link href={chatHref} className="btn btn-outline !min-h-[40px]"><Icon name="chat" size={16} sw={2} />Message</Link>
          {otherPhone && <><a href={`tel:${otherPhone}`} className="btn btn-outline !min-h-[40px]"><Icon name="phone" size={16} sw={2} />Call</a><a href={`https://wa.me/${otherPhone.replace(/\D/g, '')}`} className="btn btn-outline !min-h-[40px]">WhatsApp</a></>}</span></div>}
      <div className="grid md:grid-cols-[1fr_340px] gap-8 mt-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          <section className="card p-6">
            <Link href={href} className="text-lg font-semibold no-underline hover:underline">{stay?.title ?? 'Stay'}</Link>
            <div className="text-sm text-mute">{stay?.place} · Ref {stay?.ref}</div>
            <div className="grid grid-cols-2 gap-4 mt-5 border-t border-line pt-5">
              <div><div className="text-xs font-bold tracking-wide">CHECK-IN</div><div className="text-[15px] mt-0.5">{day(b.checkin)}</div><div className="text-sm text-mute">from {STAY_BOOKING.checkinHour}:00</div></div>
              <div><div className="text-xs font-bold tracking-wide">CHECKOUT</div><div className="text-[15px] mt-0.5">{day(b.checkout)}</div></div>
              <div><div className="text-xs font-bold tracking-wide">GUESTS</div><div className="text-[15px] mt-0.5">{b.guests}</div></div>
              <div><div className="text-xs font-bold tracking-wide">{role === 'host' ? 'GUEST' : 'NIGHTS'}</div><div className="text-[15px] mt-0.5">{role === 'host' ? guestName : b.nights}</div>{gr && <div className="text-sm text-mute flex items-center gap-1 mt-0.5">{gr.count ? <><Star size={11} className="text-ink" />{fmtAvg(gr)} · {gr.count} review{gr.count === 1 ? '' : 's'} from hosts</> : 'No reviews from hosts yet'}</div>}</div>
            </div>
            {b.message && <div className="mt-5 rounded-xl bg-wash px-4 py-3 text-[15px]"><b className="font-semibold">{role === 'host' ? 'Message from the guest' : 'Your message'}:</b> {b.message}</div>}
          </section>

          {/* Host: accept or decline a request */}
          {role === 'host' && b.status === 'REQUESTED' && (
            <section className="card p-6 flex flex-col gap-4">
              <h2 className="text-xl font-semibold">Accept this request?</h2>
              <p className="text-[15px] text-[#484848]">The guest has paid. Accept before <b>{b.acceptBy ? when(b.acceptBy) : ''}</b> or they are refunded automatically. You receive <b>{rwf(b.payout)}</b> {STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in.</p>
              <form action={hostAccept} className="flex flex-col gap-3"><input type="hidden" name="id" value={b.id} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <label><span className="lbl">Receive with</span><select name="payoutMethod" className="field">{PRICING.methods.filter((m) => m.key !== 'CARD').map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select></label>
                  <label><span className="lbl">Mobile Money number</span><input name="payoutPhone" type="tel" required className="field" placeholder="078 123 4567" /></label>
                </div>
                <div className="flex flex-wrap gap-3"><button className={btn + ' btn-dark'}>Accept and confirm</button></div>
              </form>
              <form action={hostDecline}><input type="hidden" name="id" value={b.id} /><ConfirmButton message="Decline this request? The guest gets a full refund and the nights open again." className="text-sm font-semibold underline min-h-[44px]">Decline</ConfirmButton></form>
            </section>)}

          {/* Guest: report a problem once the stay has started */}
          {canReport && (
            <section className="card p-6 flex flex-col gap-3">
              <h2 className="text-xl font-semibold">Something wrong with the place?</h2>
              <p className="text-[15px] text-[#484848]">Tell us before {b.releaseAfter ? when(b.releaseAfter) : ''} and we hold the host’s payout while our team helps.</p>
              <form action={guestReport} className="flex flex-col gap-3"><input type="hidden" name="id" value={b.id} />
                <textarea name="reason" rows={3} minLength={10} maxLength={500} required placeholder="e.g. No hot water and the second bedroom in the photos is locked." className="field" />
                <button className={btn + ' btn-soft self-start'}>Report a problem</button></form>
            </section>)}

          {/* Reviews: write yours, wait for theirs, then read both */}
          {(canWrite || revs.length > 0) && <section className="card p-6 flex flex-col gap-5">
            <h2 className="text-lg font-semibold">Reviews</h2>
            {canWrite && <div className="rounded-xl bg-wash p-5 flex flex-wrap items-center justify-between gap-4">
              <div><div className="font-semibold">{role === 'guest' ? 'How was your stay?' : `How was hosting ${guestName}?`}</div>
                <div className="text-sm text-mute">Open until {windowOf(b).closes.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Kigali' })}. {theirs ? (role === 'guest' ? 'The host has reviewed you: write yours to read it.' : 'The guest has reviewed the stay: write yours to read it.') : ''}</div></div>
              <Link href={`/bookings/${b.id}/review`} className="btn btn-dark !min-h-[44px]">Write a review</Link></div>}
            {mine?.status === 'WAITING' && <div className="text-[15px] text-[#484848]">You reviewed this stay. Your review appears when {role === 'guest' ? 'the host' : 'the guest'} reviews too, or on {windowOf(b).closes.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Kigali' })}.</div>}
            {revs.filter((r) => r.status === 'PUBLISHED').map((r) => (
              <div key={r.id} className="border-t border-line pt-5 first:border-0 first:pt-0">
                <div className="text-xs font-bold tracking-wide text-mute mb-2">{r.by === 'guest' ? 'THE GUEST ABOUT THE STAY' : 'THE HOST ABOUT THE GUEST'}</div>
                <ReviewCard r={r} author={authorOf(r.authorId)} replyAs={u.id} back={`/bookings/${b.id}`} replyLabel={r.by === 'guest' ? 'Response from the host' : 'Response from the guest'} />
                {r.privateNote && r.subjectId === u.id && <div className="mt-3 rounded-xl bg-wash px-4 py-3 text-sm"><b>Private note to you:</b> {r.privateNote}</div>}
              </div>))}
          </section>}

          <section className="card p-6">
            <h2 className="text-lg font-semibold mb-3">History</h2>
            <ol className="flex flex-col gap-3">{b.events.map((e) => (
              <li key={e.id} className="flex gap-3 text-sm"><span className="w-2.5 h-2.5 rounded-full bg-ink mt-1.5 shrink-0" /><span><span className="text-mute">{when(e.createdAt)} · </span>{e.note}</span></li>))}</ol>
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <section className="card p-6 flex flex-col gap-2.5 text-[15px]">
            <h2 className="text-lg font-semibold mb-1">{role === 'host' ? 'Your earnings' : 'Payment'}</h2>
            {row(`${rwf(b.nightly)} × ${b.nights} night${b.nights === 1 ? '' : 's'}`, rwf(b.subtotal))}
            {role === 'host' ? (<>{row(`IsokoX host fee (${b.feeModel === 'host_only' ? STAY_BOOKING.hostOnlyFeePct : STAY_BOOKING.hostFeePct}%)`, '−' + rwf(b.hostFee))}{row('You receive', rwf(b.payout), true)}</>)
              : (<>{b.guestFee > 0 && row('IsokoX service fee', rwf(b.guestFee))}{row('Total paid', rwf(b.total), true)}</>)}
            {role === 'staff' && <div className="text-sm text-mute">Host fee {rwf(b.hostFee)} · payout {rwf(b.payout)} · {b.feeModel}</div>}
            {b.refundAmount ? <div className="text-sm text-mute mt-1">Refunded {rwf(b.refundAmount)} ({b.refundStatus === 'PAID' ? 'sent' : 'in progress'})</div> : null}
            {b.payoutAmount ? <div className="text-sm text-mute">Paid to host {rwf(b.payoutAmount)} ({b.payoutStatus === 'PAID' ? 'sent' : 'in progress'})</div> : null}
          </section>
          <section className="card p-6 text-sm text-[#484848] flex flex-col gap-3">
            <div><b className="text-ink">{policy.label} cancellation.</b> {policy.summary}</div>
            {role === 'guest' && cq.canCancel && <form action={guestCancel}><input type="hidden" name="id" value={b.id} />
              <ConfirmButton message={`Cancel this stay? You get ${rwf(cq.refund)} back. ${cq.note}`} className="font-semibold underline text-ink min-h-[44px]">Cancel stay · {rwf(cq.refund)} back</ConfirmButton></form>}
            {role === 'host' && b.status === 'CONFIRMED' && !started && <form action={hostCancel}><input type="hidden" name="id" value={b.id} />
              <ConfirmButton message="Cancel this confirmed stay? The guest gets a full refund. Cancelling confirmed stays may lower your place in search." className="font-semibold underline text-[#8C1D18] min-h-[44px]">Cancel this reservation</ConfirmButton></form>}
          </section>
          <section className="rounded-2xl bg-wash p-5 flex gap-3 text-sm text-[#484848]"><Icon name="shield" size={20} className="shrink-0" />
            <span><b className="text-ink">IsokoX Protect.</b> {role === 'host' ? `IsokoX holds the guest’s payment and pays you ${STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in unless they report a problem.` : `IsokoX holds your payment and pays the host ${STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in. If something is wrong, report it before then.`}</span></section>
        </aside>
      </div>
    </main></Shell>
  );
}
