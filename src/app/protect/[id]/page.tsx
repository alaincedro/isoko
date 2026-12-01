import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { Photo } from '@/components/ListingCard';
import { ConfirmButton } from '@/components/AdminClient';
import { requireUser } from '@/lib/session';
import { PRICING } from '@/lib/config';
import { rwf } from '@/lib/util';
import { DEAL_STATUS, sweepDeals } from '@/lib/protect';
import { listingVehicleName } from '@/lib/vehicle';
import { buyerCancel, buyerConfirm, buyerReport, ownerAccept, ownerDecline } from '../actions';

export const dynamic = 'force-dynamic';
const DONE: Record<string, string> = { accepted: 'Accepted. The buyer has been told.', released: 'Done. The owner is being paid.', reported: 'Problem reported. The money stays held and our team will contact you both.' };
const fmt = (d: Date) => d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default async function DealPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const u = await requireUser(`/protect/${id}`);
  await sweepDeals(); // apply any expired accept window / due release before showing the state
  const d = await db.query.deals.findFirst({ where: eq(schema.deals.id, id), with: { listing: { with: { photos: { limit: 1 } } }, buyer: { columns: { name: true, username: true } }, events: { orderBy: asc(schema.dealEvents.createdAt) } } });
  const role = d?.buyerId === u.id ? 'buyer' : d?.ownerId === u.id ? 'owner' : u.role === 'STAFF' ? 'staff' : null;
  if (!d || !role) notFound();
  const st = DEAL_STATUS[d.status];
  const l = d.listing;
  const name = l.category === 'vehicle' ? listingVehicleName(l) : l.title;
  const btn = 'btn !min-h-[44px]';
  return (
    <Shell staffView><main className="max-w-[1000px] mx-auto px-5 md:px-10 pt-6 pb-16">
      <Link href="/account?tab=payments" className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />Protected payments</Link>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-1">
        <h1 className="text-[28px] md:text-[32px] font-bold tracking-tight">Protected payment {d.ref}</h1><span className={`chip chip-${st.tone} !text-sm`}>{st.label}</span></div>
      {sp.done && DONE[sp.done] && <div role="status" className="mt-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">{DONE[sp.done]}</div>}
      {sp.error === 'payout' && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Choose MTN MoMo or Airtel Money and enter a valid number to receive the money.</div>}
      {sp.error === 'reason' && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Tell us what is wrong in a sentence or two.</div>}

      <div className="grid md:grid-cols-[1fr_340px] gap-8 mt-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          {/* What to do next, per role and state */}
          <section className="card p-6 flex flex-col gap-4">
            {d.status === 'AWAITING_PAYMENT' && <p className="text-[15px]">{role === 'buyer' ? 'Approve the payment prompt on your phone. This page updates once the money arrives.' : 'Waiting for the buyer to pay.'}</p>}
            {d.status === 'HELD' && role === 'owner' && (<>
              <h2 className="text-lg font-semibold">{d.buyer.name || '@' + d.buyer.username} paid {rwf(d.amount)} for {l.ref}</h2>
              <p className="text-[15px] text-[#484848]">IsokoX holds the money. Accept by <b>{d.acceptBy ? fmt(d.acceptBy) : '–'}</b> and hand over on <b>{d.handoverDate}</b>. You are paid when the buyer confirms, or {` `}automatically after the handover if they report no problem. If you don&apos;t accept in time, the buyer is refunded.</p>
              {d.message && <blockquote className="border-l-4 border-line pl-4 text-[15px] italic">&ldquo;{d.message}&rdquo;</blockquote>}
              <p className="text-sm">Buyer&apos;s phone: <a href={`tel:${d.buyerPhone}`} className="font-semibold underline">{d.buyerPhone}</a></p>
              <form action={ownerAccept} className="flex flex-col gap-3 border-t border-line pt-4"><input type="hidden" name="id" value={d.id} />
                <div className="text-sm font-semibold">Where should we pay you?</div>
                <div className="grid sm:grid-cols-2 gap-3"><select name="payoutMethod" aria-label="Payout method" className="field">{PRICING.methods.filter((m) => m.key !== 'CARD').map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
                  <input name="payoutPhone" type="tel" required defaultValue={l.contactPhone} aria-label="Payout number" className="field" /></div>
                <div className="flex flex-wrap gap-2"><button className={`${btn} btn-primary`}>Accept and confirm handover date</button>
                  <button formAction={ownerDecline} className={`${btn} btn-soft`}>Decline and refund</button></div></form>
            </>)}
            {d.status === 'HELD' && role === 'buyer' && (<>
              <h2 className="text-lg font-semibold">Waiting for the owner to accept</h2>
              <p className="text-[15px] text-[#484848]">They have until <b>{d.acceptBy ? fmt(d.acceptBy) : '–'}</b>. If they don&apos;t accept, you get {rwf(d.amount + d.fee)} back automatically.</p>
              <form action={buyerCancel}><input type="hidden" name="id" value={d.id} /><ConfirmButton message="Cancel and get a full refund?" className={`${btn} btn-soft`}>Cancel and refund</ConfirmButton></form>
            </>)}
            {d.status === 'ACCEPTED' && role === 'buyer' && (<>
              <h2 className="text-lg font-semibold">Handover on {d.handoverDate}</h2>
              <p className="text-[15px] text-[#484848]">When you have the keys and everything matches the listing, release the payment. If you do nothing, it is released on <b>{d.releaseAfter ? fmt(d.releaseAfter) : '–'}</b>. Report a problem before then to keep the money held.</p>
              <form action={buyerConfirm}><input type="hidden" name="id" value={d.id} /><ConfirmButton message={`Release ${rwf(d.amount)} to the owner? Do this only once you have the keys.`} className={`${btn} btn-primary`}>I have the keys, pay the owner</ConfirmButton></form>
              <details className="border-t border-line pt-4"><summary className="cursor-pointer font-semibold underline list-none">Report a problem</summary>
                <form action={buyerReport} className="flex flex-col gap-3 mt-3"><input type="hidden" name="id" value={d.id} />
                  <textarea name="reason" rows={3} required minLength={10} maxLength={500} placeholder="What is different from the listing, or what went wrong?" className="field" />
                  <button className={`${btn} btn-outline self-start`}>Send to IsokoX</button></form></details>
            </>)}
            {d.status === 'ACCEPTED' && role === 'owner' && <p className="text-[15px]">Hand over on <b>{d.handoverDate}</b>. You will be paid {rwf(d.amount)} to {d.payoutPhone} when the buyer confirms, or automatically on {d.releaseAfter ? fmt(d.releaseAfter) : '–'} if they report no problem.</p>}
            {d.status === 'DISPUTED' && <p className="text-[15px]">The buyer reported a problem: <i>&ldquo;{d.disputeReason}&rdquo;</i>. The money stays held. IsokoX staff will call both of you and decide.</p>}
            {d.status === 'RELEASED' && <p className="text-[15px]">Completed. {d.refundAmount ? `${rwf(d.refundAmount)} went back to the buyer and ` : ''}{rwf(d.amount - (d.refundAmount ?? 0))} {d.payoutStatus === 'PAID' ? 'was paid' : 'is being paid'} to the owner.</p>}
            {d.status === 'REFUNDED' && <p className="text-[15px]">{d.resolution} {rwf(d.refundAmount ?? 0)} {d.refundStatus === 'PAID' ? 'was refunded' : 'is being refunded'} to {d.buyerPhone}.</p>}
            {d.status === 'CANCELLED' && <p className="text-[15px]">This payment did not go through. No money was taken.</p>}
            {role === 'staff' && <Link href="/admin/protect" className="text-sm font-semibold underline">Open in staff console</Link>}
          </section>

          <section><h2 className="text-lg font-semibold mb-3">Timeline</h2>
            <ol className="border-l-2 border-line ml-2 flex flex-col gap-4">{d.events.map((e) => (
              <li key={e.id} className="pl-5 relative"><span className="absolute -left-[7px] top-1.5 w-3 h-3 rounded-full bg-ink" />
                <div className="text-[15px]">{e.note}</div><div className="text-xs text-mute">{fmt(e.createdAt)} · {e.actor}</div></li>))}</ol></section>
        </div>

        <aside className="flex flex-col gap-4 md:sticky md:top-4">
          <Link href={`/listings/${l.ref}`} className="card p-4 flex gap-3 no-underline hover:border-ink"><div className="w-20 h-20 rounded-xl overflow-hidden shrink-0"><Photo l={l} size={28} /></div>
            <div className="min-w-0"><div className="font-semibold leading-snug">{name}</div><div className="text-sm text-mute">{l.district} · Ref {l.ref}</div></div></Link>
          <dl className="card divide-y divide-line text-[15px]">
            <div className="flex justify-between px-5 py-3"><dt className="text-mute">{d.purpose === 'rent' ? 'Rent and deposit' : d.purpose === 'auction' ? 'Winning bid' : d.purpose === 'auction_deposit' ? 'Deposit on your winning bid' : 'Reservation deposit'}</dt><dd>{rwf(d.amount)}</dd></div>
            {role !== 'owner' && <div className="flex justify-between px-5 py-3"><dt className="text-mute">IsokoX Protect fee</dt><dd>{rwf(d.fee)}</dd></div>}
            <div className="flex justify-between px-5 py-3 font-semibold"><dt>{role === 'owner' ? 'You receive' : 'Paid'}</dt><dd>{rwf(role === 'owner' ? d.amount : d.amount + d.fee)}</dd></div>
            <div className="flex justify-between px-5 py-3"><dt className="text-mute">{d.purpose === 'rent' ? 'Move-in' : 'Handover'}</dt><dd>{d.handoverDate}</dd></div>
          </dl>
          <div className="text-xs text-mute leading-relaxed px-1">IsokoX holds the money with its licensed payment partner until the handover is confirmed. <Link href="/legal/protect" className="underline">IsokoX Protect Terms</Link></div>
        </aside>
      </div>
    </main></Shell>
  );
}
