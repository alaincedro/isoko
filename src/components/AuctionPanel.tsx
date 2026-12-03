import Link from 'next/link';
import { Icon } from './Icon';
import { Countdown } from './Countdown';
import { BidBox } from './BidBox';
import { buyNowAction, toggleWatchAction } from '@/app/auctions/actions';
import { AUCTION, bidIncrement } from '@/lib/config';
import { OUTCOME, auctionFor, bidHistory, buyNowOpen, endAuction, fmtEnd, getAuction, isRunning, minNextBid, reserveMet, sweepAuctions, watchCount, watching } from '@/lib/auctions';
import { rwf, timeAgo } from '@/lib/util';
import type { Auction, User } from '@/db/schema';

/** The item's latest auction (closing it first if its end time has passed), or null. */
export async function loadAuctionView(kind: 'listing' | 'product', itemId: string) {
  await sweepAuctions();
  let a = await auctionFor(kind, itemId);
  if (!a) return null;
  if (a.status === 'LIVE' && a.endsAt && a.endsAt.getTime() <= Date.now()) { await endAuction(a); a = (await getAuction(a.id))!; }
  return a;
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Bid box side panel (eBay pattern: time left, current bid, bids, reserve, bid, Buy It Now, watch). Never shows the reserve or other bidders' maximums. */
export async function AuctionPanel({ a, user, back, notice }: { a: Auction; user: Pick<User, 'id' | 'role'> | null; back: string; notice?: string }) {
  const staff = user?.role === 'STAFF';
  const now = Date.now();
  const running = isRunning(a, now);
  const [watched, watchers] = await Promise.all([watching(user?.id, a.id), watchCount(a.id)]);
  const isSeller = user?.id === a.sellerId, leading = !!user && a.leaderId === user.id;
  const myBids = user && !leading && running ? (await bidHistory(a, user.id)).some((b) => b.mine && b.status === 'ACTIVE') : false;
  const min = minNextBid(a), inc = bidIncrement(Math.max(min, a.price));
  const quick = [min, min + inc * 2, min + inc * 5];
  const label = running ? (a.bidCount ? 'Current bid' : 'Starting bid') : a.status === 'SCHEDULED' ? 'Starting bid' : ['AWAITING_PAYMENT', 'OFFERED', 'PAID'].includes(a.status) ? (a.outcome === 'buy_now' ? 'Bought with Buy It Now' : 'Winning bid') : 'Final bid';
  const shown = ['AWAITING_PAYMENT', 'OFFERED', 'PAID'].includes(a.status) ? a.winningPrice ?? a.price : a.price;
  return (
    <section id="auction" aria-label="Auction" className="flex flex-col gap-4 scroll-mt-4">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-3 py-1 text-xs font-semibold"><Icon name="gavel" size={13} sw={2.4} stroke="#fff" />Auction</span>
        {running ? <Countdown until={a.endsAt!.toISOString()} variant="text" now={now} className="text-[15px] font-semibold" />
          : <span className="text-sm text-mute font-semibold">{a.status === 'SCHEDULED' ? 'Starts once verified' : a.status === 'CANCELLED' ? 'Cancelled' : 'Bidding ended'}</span>}
      </div>
      {notice && <div role="alert" className="rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm">{notice}</div>}
      <div>
        <div className="text-sm text-mute">{label}</div>
        <div className="flex flex-wrap items-baseline gap-x-2"><span className="text-[30px] font-bold tracking-tight">{rwf(shown)}</span>
          {a.bidCount > 0 && <a href="#bids" className="text-[15px] underline font-semibold">{plural(a.bidCount, 'bid')}</a>}</div>
        <div className="flex flex-wrap gap-2 mt-2">
          {a.reserve != null && <span className={'chip ' + (reserveMet(a) ? 'chip-live' : 'chip-pending')}>{reserveMet(a) ? 'Reserve met' : 'Reserve not met'}</span>}
          {watchers > 0 && <span className="chip chip-off">{watchers} watching</span>}
        </div>
        {running && <div className="text-sm text-mute mt-2">Ends {fmtEnd(a.endsAt!)} · Kigali time, no extension</div>}
        {a.status === 'SCHEDULED' && <div className="text-sm text-mute mt-2">Runs {a.durationDays} day{a.durationDays === 1 ? '' : 's'} from the moment the listing goes live.</div>}
      </div>

      {running && leading && <div className="rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm flex gap-2"><Icon name="check" size={18} sw={2.4} /><span><b>You&apos;re the highest bidder.</b> Your maximum: {rwf(a.leaderMax)}.{!reserveMet(a) && ' The reserve hasn’t been met yet.'}</span></div>}
      {running && myBids && <div className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm"><b>You&apos;ve been outbid.</b> Bid again to get back in the lead.</div>}

      {running && staff && <div className="rounded-xl bg-wash px-4 py-3 text-sm">Staff view: bidding, Buy It Now and the watchlist are off for staff accounts. Manage this auction in <Link href="/admin/auctions" className="underline font-semibold">Admin → Auctions</Link>.</div>}
      {running && !isSeller && !staff && (user
        ? <BidBox auctionId={a.id} back={back} minNext={min} quick={quick} leaderMax={leading ? a.leaderMax : null} />
        : <Link href={`/login?next=${encodeURIComponent(back + '#auction')}`} className="btn btn-primary w-full">Log in to bid</Link>)}
      {running && isSeller && <div className="rounded-xl bg-wash px-4 py-3 text-sm">This is your auction. You can&apos;t bid on it. Follow it from <Link href="/account?mode=hosting&tab=auctions" className="underline font-semibold">Hosting → Auctions</Link>.</div>}

      {buyNowOpen(a) && !isSeller && !staff && (<>
        <div className="flex items-center gap-3 text-xs text-mute"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <form action={buyNowAction}><input type="hidden" name="auctionId" value={a.id} /><input type="hidden" name="back" value={back} />
          <button className="btn btn-outline w-full !border-ink">Buy It Now · {rwf(a.buyNow)}</button></form>
        <p className="text-xs text-mute -mt-2">{a.reserve ? 'Available until bids reach the reserve.' : 'Disappears once someone bids.'} Ends the auction at once; pay within {AUCTION.payHours} hours.</p>
      </>)}

      {!running && a.status !== 'SCHEDULED' && <AuctionOutcome a={a} userId={user?.id} />}

      {(running || a.status === 'SCHEDULED') && !staff && <form action={toggleWatchAction}><input type="hidden" name="auctionId" value={a.id} /><input type="hidden" name="back" value={back} />
        <button aria-pressed={watched} className="btn btn-soft w-full"><Icon name="heart" size={18} sw={2} fill={watched ? '#13D0AA' : 'none'} stroke={watched ? '#06463A' : 'currentColor'} />{watched ? 'Watching' : 'Add to watchlist'}</button></form>}

      <details className="text-sm"><summary className="cursor-pointer font-semibold underline list-none min-h-[44px] flex items-center gap-2"><Icon name="info" size={16} />How bidding works</summary>
        <ul className="mt-1 flex flex-col gap-1.5 text-[#484848] leading-relaxed list-disc pl-5">
          <li>Enter the most you&apos;d pay. IsokoX bids for you, one step at a time, only as much as needed to keep you in the lead.</li>
          <li>If two people enter the same maximum, the earlier bid wins.</li>
          <li>The auction ends exactly at the time shown. There is no extra time.</li>
          {a.reserve != null && <li>The seller set a hidden reserve price. Below it, the item doesn&apos;t sell.</li>}
          <li>The winner pays within {AUCTION.payHours} hours. <Link href="/legal/auctions" className="underline">Auction rules</Link></li>
        </ul></details>
    </section>
  );
}

function AuctionOutcome({ a, userId }: { a: Auction; userId?: string }) {
  const mine = !!userId && a.winnerId === userId, seller = userId === a.sellerId;
  const tone = a.status === 'PAID' || a.status === 'AWAITING_PAYMENT' ? 'bg-[#E3F4EA] text-[#0B5D33]' : 'bg-wash';
  return (
    <div className={'rounded-xl px-4 py-3 text-sm flex flex-col gap-2 ' + tone}>
      <div><b>{a.status === 'PAID' ? 'Sold' : a.status === 'CANCELLED' ? 'Cancelled by IsokoX' : OUTCOME[a.outcome ?? ''] ?? 'Ended'}</b>{a.endedAt && <span className="text-mute"> · {fmtEnd(a.endedAt)}</span>}</div>
      {mine && a.status === 'AWAITING_PAYMENT' && <Link href={`/auctions/${a.id}`} className="btn btn-primary w-full">You won · pay now</Link>}
      {mine && a.status === 'OFFERED' && <Link href={`/auctions/${a.id}`} className="btn btn-primary w-full">Second chance: see your offer</Link>}
      {(seller || (mine && a.status === 'PAID')) && <Link href={`/auctions/${a.id}`} className="font-semibold underline">See the details</Link>}
    </div>);
}

/** eBay-style bid history: masked bidders, amounts, times. Losing bids show the maximum the proxy reached. */
export async function AuctionHistory({ a, viewerId }: { a: Auction; viewerId?: string | null }) {
  if (a.status === 'SCHEDULED') return null;
  const rows = (await bidHistory(a, viewerId)).filter((r) => r.status === 'ACTIVE');
  const Row = ({ r }: { r: (typeof rows)[number] }) => (
    <tr className={r.mine ? 'bg-wash' : ''}><td className="py-2.5 pr-3">{r.who}{r.mine && <span className="text-mute"> (you{r.max ? `, max ${rwf(r.max)}` : ''})</span>}</td><td className="py-2.5 pr-3 font-semibold whitespace-nowrap">{rwf(r.amount)}</td><td className="py-2.5 text-mute whitespace-nowrap">{timeAgo(r.at)}</td></tr>);
  return (
    <section id="bids" className="py-6 border-b border-line scroll-mt-4">
      <h2 className="text-[22px] font-semibold tracking-tight">Bid history</h2>
      <p className="text-sm text-mute mt-1 mb-4">{plural(a.bidCount, 'bid')} · {plural(a.bidders, 'bidder')} · {a.durationDays}-day auction · names are hidden for privacy</p>
      {rows.length === 0 ? <p className="text-[15px] text-mute">No bids yet. Be the first: bidding starts at {rwf(a.startPrice)}.</p> : (
        <table className="w-full text-[15px] border-collapse"><thead><tr className="text-left text-xs text-mute uppercase tracking-wide"><th className="pb-2 font-semibold">Bidder</th><th className="pb-2 font-semibold">Bid</th><th className="pb-2 font-semibold">When</th></tr></thead>
          <tbody className="divide-y divide-line">{rows.slice(0, 8).map((r) => <Row key={r.id} r={r} />)}</tbody></table>)}
      {rows.length > 8 && <details className="mt-2"><summary className="cursor-pointer font-semibold underline min-h-[44px] flex items-center">Show all {rows.length} bids</summary>
        <table className="w-full text-[15px] border-collapse"><tbody className="divide-y divide-line">{rows.slice(8).map((r) => <Row key={r.id} r={r} />)}</tbody></table></details>}
      <div className="text-sm text-mute mt-3">Starting bid {rwf(a.startPrice)}{a.startsAt ? ` · started ${fmtEnd(a.startsAt)}` : ''}</div>
    </section>
  );
}

/** Phones: current bid and time left stay on screen, with a Bid button that jumps to the bid box. */
export function AuctionMobileBar({ a, isSeller, staff }: { a: Auction; isSeller: boolean; staff?: boolean }) {
  if (!isRunning(a) || isSeller || staff) return null;
  return (<>
    <div className="h-20 md:hidden" />
    <div className="md:hidden action-bar fixed inset-x-0 bottom-0 z-30 bg-white border-t border-line px-4 py-3 flex items-center justify-between gap-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="min-w-0"><div className="font-semibold">{rwf(a.price)} <span className="text-sm text-mute font-normal">· {plural(a.bidCount, 'bid')}</span></div>
        <Countdown until={a.endsAt!.toISOString()} variant="text" now={Date.now()} className="text-sm font-semibold" /></div>
      <a href="#auction" className="btn btn-primary !min-h-[48px] !px-7">Bid</a>
    </div></>);
}
