import Link from 'next/link';
import { desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table, Tile, Tiles } from '@/components/AdminUi';
import { ConfirmButton } from '@/components/AdminClient';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';
import { protectMode } from '@/lib/config';
import { rwf, timeAgo } from '@/lib/util';
import { DEAL_STATUS, dealPaid, sweepDeals } from '@/lib/protect';
import { staffConfirmBookingTransfer, staffConfirmTransfer, staffRefundBookingAction, staffRefundDeal, staffResolveBooking, staffResolveDeal } from '../actions';
import { BOOKING_STATUS, sweepBookings } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
const btn = 'border border-line rounded-lg px-3 py-2 text-small font-semibold min-h-[36px] bg-surface';

export default async function ProtectAdmin({ searchParams }: { searchParams: Promise<{ id?: string; bk?: string; error?: string }> }) {
  await requireStaff(rolesFor('/admin/protect'));
  const sp = await searchParams;
  await sweepDeals(); await sweepBookings();
  const bookings = await db.query.bookings.findMany({ with: { guest: { columns: { name: true, username: true } } }, orderBy: desc(schema.bookings.updatedAt), limit: 200 });
  const bHeld = bookings.filter((b) => ['REQUESTED', 'CONFIRMED', 'DISPUTED'].includes(b.status));
  const bDisputes = bookings.filter((b) => b.status === 'DISPUTED');
  const bTransfers = bookings.filter((b) => ['PENDING', 'FAILED'].includes(b.payoutStatus ?? '') || ['PENDING', 'FAILED'].includes(b.refundStatus ?? ''));
  const bSel = bDisputes.find((b) => b.id === sp.bk) ?? bDisputes[0];
  const deals = await db.query.deals.findMany({ with: { listing: { columns: { ref: true, title: true } }, buyer: { columns: { name: true, username: true } } }, orderBy: desc(schema.deals.updatedAt), limit: 200 });
  const held = deals.filter((d) => ['HELD', 'ACCEPTED', 'DISPUTED'].includes(d.status));
  const disputes = deals.filter((d) => d.status === 'DISPUTED');
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const fees = deals.filter((d) => d.status === 'RELEASED' && d.updatedAt >= monthStart).reduce((a, d) => a + d.fee, 0);
  // Stay fees earned: guest fee kept + host fee on what the host was paid.
  const stayFees = bookings.filter((b) => ['COMPLETED', 'CANCELLED'].includes(b.status) && b.updatedAt >= monthStart).reduce((a, b) => a + (b.total - (b.refundAmount ?? 0)) - (b.payoutAmount ?? 0), 0);
  const transfers = deals.filter((d) => d.payoutStatus === 'PENDING' || d.payoutStatus === 'FAILED' || d.refundStatus === 'PENDING' || d.refundStatus === 'FAILED');
  const sel = disputes.find((d) => d.id === sp.id) ?? disputes[0];
  const who = (d: (typeof deals)[number]) => d.buyer.name || '@' + d.buyer.username;
  return (<>
    <PageHead title="IsokoX Protect" sub="Money held for buyers until handover and for guests until after check-in. Resolve problems and confirm transfers." right={<Chip t={protectMode() === 'live' ? 'Live' : protectMode() === 'preview' ? 'Coming soon (preview)' : 'Off'} k={protectMode() === 'live' ? 'success' : 'info'} />} />
    <Tiles>
      <Tile label="Money held now" value={rwf(held.reduce((a, d) => a + dealPaid(d), 0) + bHeld.reduce((a, b) => a + b.total, 0))} note={`${held.length} payments · ${bHeld.length} stays`} icon="shield" />
      <Tile label="Problems to resolve" value={disputes.length + bDisputes.length} icon="flag" />
      <Tile label="Transfers to check" value={transfers.length + bTransfers.length} note="Pending or failed payouts and refunds" icon="clock" />
      <Tile label="Fees this month" value={rwf(fees + stayFees)} note={`Protect ${rwf(fees)} · stays ${rwf(stayFees)}`} icon="wallet" />
    </Tiles>

    {sel && <div className="mb-6"><Box title={`Problem: ${sel.ref} · ${sel.listing.ref}`} right={<Link href={`/protect/${sel.id}`} className="text-sm font-semibold underline">Open payment</Link>}>
      <div className="p-6 grid lg:grid-cols-2 gap-8">
        <div className="flex flex-col gap-2 text-sm">
          <div><span className="text-mute">Buyer:</span> {who(sel)} · {sel.buyerPhone}</div>
          <div><span className="text-mute">Owner payout:</span> {sel.payoutPhone ?? '–'}</div>
          <div><span className="text-mute">Held:</span> {rwf(sel.amount)} · fee {rwf(sel.fee)} ({sel.feePayer === 'owner' ? 'from the owner' : 'paid by the buyer'}) · handover {sel.handoverDate}</div>
          <div className="rounded-xl bg-danger-soft text-danger px-4 py-3 mt-2"><b>Buyer says:</b> {sel.disputeReason}</div>
          <p className="text-mute mt-2">Call both sides, then decide. A full refund also returns the fee; any split pays the rest to the owner.</p>
        </div>
        <form action={staffResolveDeal} className="flex flex-col gap-3"><input type="hidden" name="id" value={sel.id} />
          {sp.error === 'note' && <div role="alert" className="note note-danger">Write what you decided and why. Both sides see it.</div>}
          <label className="lbl !mb-0" htmlFor="rf">Refund to the buyer (RWF)</label>
          <input id="rf" name="refund" inputMode="numeric" defaultValue="0" className="field" />
          <div className="text-xs text-mute -mt-1">0 = pay the owner everything. {sel.amount.toLocaleString('en-US')} = full refund to the buyer.</div>
          <label className="lbl !mb-0" htmlFor="nt">Decision note</label><textarea id="nt" name="note" rows={3} required className="field !text-sm" />
          <ConfirmButton message="Move the money as decided? This cannot be undone." className={btn + ' !bg-ink !text-white !border-ink self-start'}>Apply decision</ConfirmButton>
        </form>
      </div></Box></div>}

    {transfers.length > 0 && <div className="mb-6"><Box title="Transfers to confirm"><Table min={760} heads={['Payment', 'Transfer', 'Amount', 'To', 'Status', 'Action']}>{transfers.flatMap((d) => [
      ...(d.payoutStatus === 'PENDING' || d.payoutStatus === 'FAILED' ? [['payout', d.amount - (d.refundAmount ?? 0), d.payoutPhone, d.payoutStatus] as const] : []),
      ...(d.refundStatus === 'PENDING' || d.refundStatus === 'FAILED' ? [['refund', d.refundAmount ?? 0, d.buyerPhone, d.refundStatus] as const] : []),
    ].map(([kind, amt, to, status]) => (
      <tr key={d.id + kind}><td className="td"><Link href={`/protect/${d.id}`} className="font-semibold underline">{d.ref}</Link></td><td className="td">{kind === 'payout' ? 'Payout to owner' : 'Refund to buyer'}</td><td className="td">{rwf(amt)}</td><td className="td">{to}</td><td className="td"><Chip t={status ?? ''} k={status === 'FAILED' ? 'danger' : 'warning'} /></td>
        <td className="td"><form action={staffConfirmTransfer} className="flex gap-2"><input type="hidden" name="id" value={d.id} /><input type="hidden" name="kind" value={kind} /><button name="ok" value="1" className={btn}>Mark sent</button></form></td></tr>)))}</Table></Box></div>}

    {bSel && <div className="mb-6"><Box title={`Stay problem: ${bSel.ref}`} right={<Link href={`/bookings/${bSel.id}`} className="text-sm font-semibold underline">Open booking</Link>}>
      <div className="p-6 grid lg:grid-cols-2 gap-8">
        <div className="flex flex-col gap-2 text-sm">
          <div><span className="text-mute">Guest:</span> {bSel.guest.name || '@' + bSel.guest.username} · {bSel.guestPhone}</div>
          <div><span className="text-mute">Host payout:</span> {bSel.payoutPhone ?? '–'}</div>
          <div><span className="text-mute">Stay:</span> {bSel.checkin} → {bSel.checkout} · {bSel.nights} nights · nights {rwf(bSel.subtotal)} + guest fee {rwf(bSel.guestFee)}</div>
          <div className="rounded-xl bg-danger-soft text-danger px-4 py-3 mt-2"><b>Guest says:</b> {bSel.disputeReason}</div>
          <p className="text-mute mt-2">Call both sides, then decide how much of the nights goes back to the guest. The host gets the rest, less their fee. A full refund also returns the guest fee.</p>
        </div>
        <form action={staffResolveBooking} className="flex flex-col gap-3"><input type="hidden" name="id" value={bSel.id} />
          {sp.error === 'note' && sp.bk && <div role="alert" className="note note-danger">Write what you decided and why. Both sides see it.</div>}
          <label className="lbl !mb-0" htmlFor="brf">Refund of the nights to the guest (RWF)</label>
          <input id="brf" name="refund" inputMode="numeric" defaultValue="0" className="field" />
          <div className="text-xs text-mute -mt-1">0 = pay the host in full. {bSel.subtotal.toLocaleString('en-US')} = full refund.</div>
          <label className="lbl !mb-0" htmlFor="bnt">Decision note</label><textarea id="bnt" name="note" rows={3} required className="field !text-sm" />
          <ConfirmButton message="Move the money as decided? This cannot be undone." className={btn + ' !bg-ink !text-white !border-ink self-start'}>Apply decision</ConfirmButton>
        </form>
      </div></Box></div>}

    {bTransfers.length > 0 && <div className="mb-6"><Box title="Stay transfers to confirm"><Table min={760} heads={['Booking', 'Transfer', 'Amount', 'To', 'Status', 'Action']}>{bTransfers.flatMap((b) => [
      ...(['PENDING', 'FAILED'].includes(b.payoutStatus ?? '') ? [['payout', b.payoutAmount ?? 0, b.payoutPhone, b.payoutStatus] as const] : []),
      ...(['PENDING', 'FAILED'].includes(b.refundStatus ?? '') ? [['refund', b.refundAmount ?? 0, b.guestPhone, b.refundStatus] as const] : []),
    ].map(([kind, amt, to, status]) => (
      <tr key={b.id + kind}><td className="td"><Link href={`/bookings/${b.id}`} className="font-semibold underline">{b.ref}</Link></td><td className="td">{kind === 'payout' ? 'Payout to host' : 'Refund to guest'}</td><td className="td">{rwf(amt)}</td><td className="td">{to ?? '–'}</td><td className="td"><Chip t={status ?? ''} k={status === 'FAILED' ? 'danger' : 'warning'} /></td>
        <td className="td"><form action={staffConfirmBookingTransfer} className="flex gap-2"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="kind" value={kind} /><button name="ok" value="1" className={btn}>Mark sent</button></form></td></tr>)))}</Table></Box></div>}

    <div className="mb-6"><Box title="Stay bookings"><Table min={900} heads={['Booking', 'Dates', 'Guest', 'Guest paid', 'Host gets', 'Status', 'Updated', '']}>{bookings.length === 0 ? <tr><td className="td text-mute" colSpan={8}>No stay bookings yet.</td></tr> : bookings.map((b) => { const st = BOOKING_STATUS[b.status]; return (
      <tr key={b.id}><td className="td"><Link href={`/bookings/${b.id}`} className="font-semibold underline">{b.ref}</Link></td><td className="td whitespace-nowrap">{b.checkin} → {b.checkout}</td><td className="td">{b.guest.name || '@' + b.guest.username}</td>
        <td className="td whitespace-nowrap">{rwf(b.total)}</td><td className="td whitespace-nowrap">{rwf(b.payout)}</td><td className="td"><Chip t={st.label} k={st.tone} /></td><td className="td">{timeAgo(b.updatedAt)}</td>
        <td className="td">{['REQUESTED', 'CONFIRMED'].includes(b.status) && <form action={staffRefundBookingAction}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="note" value="Cancelled and refunded by IsokoX staff." /><ConfirmButton message={`Cancel ${b.ref} and refund ${rwf(b.total)} to the guest?`} className={btn}>Refund</ConfirmButton></form>}</td></tr>); })}</Table></Box></div>

    <Box title="All protected payments"><Table min={900} heads={['Payment', 'Listing', 'Buyer', 'Amount · fee', 'Handover', 'Status', 'Updated', '']}>{deals.map((d) => { const st = DEAL_STATUS[d.status]; return (
      <tr key={d.id}><td className="td"><Link href={`/protect/${d.id}`} className="font-semibold underline">{d.ref}</Link></td><td className="td">{d.listing.ref}<div className="text-xs text-mute">{d.listing.title}</div></td><td className="td">{who(d)}</td>
        <td className="td whitespace-nowrap">{rwf(d.amount)} · fee {rwf(d.fee)}{d.feePayer === 'owner' ? '' : ' (buyer)'}</td><td className="td">{d.handoverDate}</td><td className="td"><Chip t={st.label} k={st.tone} /></td><td className="td">{timeAgo(d.updatedAt)}</td>
        <td className="td">{['HELD', 'ACCEPTED'].includes(d.status) && <form action={staffRefundDeal}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="note" value="Refunded by IsokoX staff." /><ConfirmButton message={`Refund ${rwf(d.amount + d.fee)} to the buyer and cancel ${d.ref}?`} className={btn}>Refund</ConfirmButton></form>}</td></tr>); })}</Table></Box>
  </>);
}
