import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { Countdown } from '@/components/Countdown';
import { ConfirmButton } from '@/components/AdminClient';
import { requireUser } from '@/lib/session';
import { AUCTION, PRICING, PROTECT, auctionFee, protectMode } from '@/lib/config';
import { rwf } from '@/lib/util';
import { AUCTION_STATUS, OUTCOME, feeTerms, fmtEnd, getAuction, loadItem, reserveMet, sweepAuctions, usesProtect } from '@/lib/auctions';
import { openConversation } from '@/lib/messages';
import { acceptOfferAction, confirmPaidAction, declineOfferAction, payAuctionAction, relistAction } from '../actions';

export const dynamic = 'force-dynamic';

/** One auction from the winner's, the seller's or staff's side: pay, accept a second-chance offer, confirm payment, relist. */
export default async function AuctionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ bought?: string; paid?: string; error?: string; relisted?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const u = await requireUser(`/auctions/${id}`);
  await sweepAuctions(true);
  const a = await getAuction(id);
  if (!a) notFound();
  const role = a.sellerId === u.id ? 'seller' : a.winnerId === u.id ? 'winner' : u.role === 'STAFF' ? 'staff' : null;
  const bid = role ? null : await db.query.bids.findFirst({ where: (b, { and, eq }) => and(eq(b.auctionId, a.id), eq(b.bidderId, u.id)) }); // other bidders can see the result
  if (!role && !bid) notFound();
  const item = await loadItem(a.itemKind, a.itemId);
  const events = await db.select().from(schema.auctionEvents).where(eq(schema.auctionEvents.auctionId, a.id)).orderBy(asc(schema.auctionEvents.createdAt));
  const st = AUCTION_STATUS[a.status];
  const price = a.winningPrice ?? a.price;
  const terms = await feeTerms(a), fee = auctionFee(price, terms);
  const protect = !!item && usesProtect(a, item);
  const live = protectMode() === 'live';
  const deposit = protect && price > PROTECT.maxAmount ? Math.min(PROTECT.maxAmount, Math.ceil((price * AUCTION.depositPct) / 100)) : null;
  // With payments live, the buyer's phone shows only once they've paid (before that, IsokoX Messages); offline, the seller needs it to collect.
  // Winner and seller can talk on IsokoX from the end of the auction (the seller's link opens the thread with the winner).
  const chat = a.winnerId && ['AWAITING_PAYMENT', 'PAID'].includes(a.status) && (role === 'seller' || role === 'winner') ? await openConversation({ kind: a.itemKind as 'listing' | 'product', id: a.itemId }, a.winnerId) : null;
  const chatHref = chat && !('error' in chat) ? `/messages/${chat.id}` : null;
  const winnerPhone = role === 'seller' && a.winnerId && (protectMode() === 'live' ? ['PAID'] : ['AWAITING_PAYMENT', 'PAID']).includes(a.status) ? (await db.select({ p: schema.users.phone, n: schema.users.name, un: schema.users.username }).from(schema.users).where(eq(schema.users.id, a.winnerId)).limit(1))[0] : null;
  const note = sp.bought ? 'It’s yours. Pay below to complete the purchase.' : sp.paid ? 'Payment received. The seller has been told.' : sp.relisted ? 'Relisted. Your new auction is live with the same terms.' : '';
  return (
    <Shell staffView><main className="max-w-[1000px] mx-auto px-5 md:px-10 pt-6 pb-16">
      <Link href={role === 'seller' ? '/account?mode=hosting&tab=auctions' : '/account?mode=using&tab=bids'} className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />{role === 'seller' ? 'My auctions' : 'Bids & watchlist'}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-1">
        <div className="min-w-0"><div className="text-sm text-mute">Auction {a.ref}</div><h1 className="text-[26px] md:text-[30px] font-bold tracking-tight leading-tight">{a.title}</h1></div>
        <span className={`chip chip-${st.tone} !text-sm`}>{st.label}</span></div>
      {note && <div role="status" className="mt-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">{note}</div>}
      {sp.error === 'phone' && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Choose how you pay and enter a valid Rwandan mobile number.</div>}
      {sp.error === 'pay' && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">The payment didn&apos;t go through. Check the number and try again.</div>}

      <div className="grid md:grid-cols-[1fr_320px] gap-8 mt-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          <section className="card p-6 flex flex-col gap-4">
            {role === 'winner' && a.status === 'AWAITING_PAYMENT' && (<>
              <h2 className="text-xl font-semibold">{a.outcome === 'buy_now' ? 'You bought it' : 'You won'} for {rwf(price)}</h2>
              <p className="text-[15px] text-[#484848]">Pay by <b>{fmtEnd(a.payBy!)}</b> (<Countdown until={a.payBy!.toISOString()} variant="text" now={Date.now()} className="font-semibold" />). If you don&apos;t, the item is offered to the next bidder and it counts against your account.</p>
              {live ? (<>
                <div className="rounded-xl bg-wash p-4 text-sm leading-relaxed flex gap-3"><Icon name="shield" size={20} sw={2} />{protect
                  ? <span><b>Paid through IsokoX Protect.</b> {deposit ? `You pay a ${AUCTION.depositPct}% deposit of ${rwf(deposit)} now; it is held until you have the keys, and the balance of ${rwf(price - deposit)} is paid to the seller at handover.` : 'IsokoX holds your money until you confirm the handover, then pays the seller.'} IsokoX Protect fee: {PROTECT.feePct}% (min {rwf(PROTECT.feeMin)}).</span>
                  : <span><b>Paid through IsokoX.</b> No fee for you. The seller is paid straight away and contacts you to arrange collection or delivery.</span>}</div>
                <form action={payAuctionAction} className="flex flex-col gap-3"><input type="hidden" name="auctionId" value={a.id} />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div><label className="lbl" htmlFor="m">Pay with</label><select id="m" name="method" className="field">{PRICING.methods.filter((m) => m.key !== 'CARD').map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select></div>
                    <div><label className="lbl" htmlFor="ph">Mobile Money number</label><input id="ph" name="phone" type="tel" inputMode="tel" required defaultValue={u.phone ?? ''} placeholder="078 123 4567" className="field" /></div></div>
                  <button className="btn btn-primary self-start !px-8">Pay {rwf(deposit ?? price)}{protect ? ' + fee' : ''}</button>
                  <p className="text-xs text-mute">You&apos;ll get a prompt on your phone to approve.</p></form></>)
                : <p className="text-[15px]">Payments through IsokoX are coming soon. Contact the seller with the buttons on the item page and pay them directly; they confirm here once they have the money.</p>}
              {chatHref ? <Link href={chatHref} className="btn btn-outline self-start"><Icon name="chat" size={16} sw={2} />Message the seller</Link> : item && <Link href={item.href} className="font-semibold underline">See the item and contact the seller</Link>}
            </>)}
            {role === 'winner' && a.status === 'OFFERED' && (<>
              <h2 className="text-xl font-semibold">Second chance: it can be yours for {rwf(price)}</h2>
              <p className="text-[15px] text-[#484848]">The winning bidder didn&apos;t pay. You can buy it at your maximum bid. The offer is open until <b>{fmtEnd(a.payBy!)}</b>; after you accept you have {AUCTION.payHours} hours to pay.</p>
              <div className="flex flex-wrap gap-2">
                <form action={acceptOfferAction}><input type="hidden" name="auctionId" value={a.id} /><button className="btn btn-primary">Accept and pay</button></form>
                <form action={declineOfferAction}><input type="hidden" name="auctionId" value={a.id} /><ConfirmButton message="Decline this offer? The item goes to the next bidder." className="btn btn-soft">No thanks</ConfirmButton></form></div>
            </>)}
            {role === 'winner' && a.status === 'PAID' && <><h2 className="text-xl font-semibold">Paid. It&apos;s yours.</h2><p className="text-[15px] text-[#484848]">{a.dealId ? <>Your money is held by IsokoX Protect until the handover. <Link href={`/protect/${a.dealId}`} className="underline font-semibold">Follow the handover</Link></> : 'The seller will contact you to arrange collection or delivery.'}</p></>}

            {role === 'seller' && (<>
              {a.status === 'LIVE' && <><h2 className="text-xl font-semibold">Live: {rwf(a.price)} · {a.bidCount} bid{a.bidCount === 1 ? '' : 's'}</h2><p className="text-[15px] text-[#484848]">Ends {fmtEnd(a.endsAt!)}. {a.reserve ? (reserveMet(a) ? 'Your reserve has been met.' : `Your reserve (${rwf(a.reserve)}) hasn’t been met yet.`) : 'No reserve: it sells to the highest bidder.'}</p></>}
              {a.status === 'SCHEDULED' && <><h2 className="text-xl font-semibold">Starts when your listing is live</h2><p className="text-[15px] text-[#484848]">After the verification visit, the auction opens and runs {a.durationDays} days.</p></>}
              {a.status === 'AWAITING_PAYMENT' && <><h2 className="text-xl font-semibold">Sold for {rwf(price)}: waiting for payment</h2>
                <p className="text-[15px] text-[#484848]">The buyer has until <b>{fmtEnd(a.payBy!)}</b>. {winnerPhone && <>Buyer: {winnerPhone.n || '@' + winnerPhone.un}{winnerPhone.p && <> · <a href={`tel:${winnerPhone.p}`} className="underline font-semibold">{winnerPhone.p}</a></>}.</>} If they don&apos;t pay, we offer it to the next bidder.</p>
                {chatHref && <Link href={chatHref} className="btn btn-outline self-start"><Icon name="chat" size={16} sw={2} />Message the buyer</Link>}
                {!live && <form action={confirmPaidAction}><input type="hidden" name="auctionId" value={a.id} /><ConfirmButton message="Confirm the buyer paid you in full?" className="btn btn-dark">The buyer paid me</ConfirmButton></form>}</>}
              {a.status === 'OFFERED' && <><h2 className="text-xl font-semibold">Offered to the next bidder</h2><p className="text-[15px] text-[#484848]">The winner didn&apos;t pay, so we offered it for {rwf(price)} until {fmtEnd(a.payBy!)}.</p></>}
              {a.status === 'PAID' && <><h2 className="text-xl font-semibold">Paid: {rwf(price)}</h2><p className="text-[15px] text-[#484848]">{a.dealId ? <>Held by IsokoX Protect until the handover. <Link href={`/protect/${a.dealId}`} className="underline font-semibold">Accept and arrange the handover</Link></> : a.payVia === 'offline' ? 'You confirmed the buyer paid you.' : `${rwf(a.payoutAmount)} ${a.payoutStatus === 'PAID' ? 'was sent' : 'is on its way'} to you, after the ${rwf(a.fee)} IsokoX fee.`}</p>
                {winnerPhone && <p className="text-sm">Buyer: {winnerPhone.n || '@' + winnerPhone.un}{winnerPhone.p && <> · <a href={`tel:${winnerPhone.p}`} className="underline font-semibold">{winnerPhone.p}</a></>}</p>}</>}
              {a.status === 'ENDED' && <><h2 className="text-xl font-semibold">Not sold: {OUTCOME[a.outcome ?? ''] ?? 'ended'}</h2><p className="text-[15px] text-[#484848]">Relist with the same terms, or edit the item first. A lower starting bid or no reserve usually brings more bids.</p>
                <form action={relistAction}><input type="hidden" name="auctionId" value={a.id} /><button className="btn btn-dark">Relist auction</button></form></>}
              {a.status === 'CANCELLED' && <><h2 className="text-xl font-semibold">Cancelled by IsokoX</h2><p className="text-[15px] text-[#484848]">{a.cancelReason}</p></>}
            </>)}
            {!role && <><h2 className="text-xl font-semibold">{['AWAITING_PAYMENT', 'OFFERED', 'PAID'].includes(a.status) ? 'This auction has ended. You didn’t win this time.' : 'You bid on this auction.'}</h2>{item && <Link href={item.href} className="font-semibold underline">See the item</Link>}</>}
            {role === 'staff' && <p className="text-[15px]">Staff view. Manage it in <Link href="/admin/auctions" className="underline font-semibold">Admin → Auctions</Link>.</p>}
          </section>

          <section><h2 className="text-lg font-semibold mb-3">Timeline</h2>
            <ol className="flex flex-col gap-3 border-l-2 border-line pl-5">{events.map((e) => (
              <li key={e.id} className="relative"><span className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-ink" />
                <div className="text-[15px]">{e.note}</div><div className="text-xs text-mute">{fmtEnd(e.createdAt)}</div></li>))}</ol></section>
        </div>
        <aside className="card p-6 flex flex-col gap-3 text-[15px]">
          <div className="flex justify-between"><span className="text-mute">{['AWAITING_PAYMENT', 'OFFERED', 'PAID'].includes(a.status) ? 'Price' : 'Current bid'}</span><b>{rwf(price)}</b></div>
          <div className="flex justify-between"><span className="text-mute">Bids</span><span>{a.bidCount}</span></div>
          <div className="flex justify-between"><span className="text-mute">Starting bid</span><span>{rwf(a.startPrice)}</span></div>
          {role === 'seller' && a.reserve != null && <div className="flex justify-between"><span className="text-mute">Your reserve</span><span>{rwf(a.reserve)}</span></div>}
          {a.endsAt && <div className="flex justify-between gap-3"><span className="text-mute">{a.status === 'LIVE' ? 'Ends' : 'Ended'}</span><span className="text-right">{fmtEnd(a.endedAt ?? a.endsAt)}</span></div>}
          {role === 'seller' && a.status === 'AWAITING_PAYMENT' && a.payVia !== 'protect' && live && !protect && <div className="flex justify-between border-t border-line pt-3"><span className="text-mute">IsokoX fee{terms.free ? ' (launch offer)' : terms.pro ? ` (Pro, ${AUCTION.proDiscountPct}% off)` : ''}</span><span>{fee ? rwf(fee) : 'Free'}</span></div>}
          {role === 'seller' && a.status === 'AWAITING_PAYMENT' && a.payVia !== 'protect' && live && !protect && <div className="flex justify-between font-semibold"><span>You receive</span><span>{rwf(price - fee)}</span></div>}
          {item && <Link href={item.href} className="btn btn-soft w-full mt-2">View item</Link>}
        </aside>
      </div>
    </main></Shell>
  );
}
