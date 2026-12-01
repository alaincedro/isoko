import Link from 'next/link';
import { desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Tile, Tiles } from '@/components/AdminUi';
import { ConfirmButton } from '@/components/AdminClient';
import { Countdown } from '@/components/Countdown';
import { requireStaff } from '@/lib/session';
import { rolesFor, DONE_MSG } from '@/lib/adminNav';
import { AUCTION_STATUS, CANCEL_REASONS, OUTCOME, bidHistory, fmtEnd, loadItem, reserveMet, sweepAuctions } from '@/lib/auctions';
import { rwf, timeAgo } from '@/lib/util';
import { staffCancelAuction, staffCancelBid } from '../actions';

export const dynamic = 'force-dynamic';
const BID_REASONS = ['Shill bidding: linked to the seller', 'Bidder account looks fake or compromised', 'Bidder asked: clear typo in the amount', 'Breaks the IsokoX auction rules'];
const VIEWS = [['live', 'Live'], ['action', 'Waiting on a buyer'], ['ended', 'Ended'], ['all', 'All']] as const;

/** Auctions: watch live auctions and their real bidders, remove suspicious bids, cancel auctions with a reason. */
export default async function AuctionsAdmin({ searchParams }: { searchParams: Promise<{ show?: string; done?: string; error?: string; q?: string }> }) {
  await requireStaff(rolesFor('/admin/auctions'));
  const sp = await searchParams;
  await sweepAuctions(true);
  const all = await db.select().from(schema.auctions).orderBy(desc(schema.auctions.createdAt)).limit(400);
  const show = VIEWS.some(([k]) => k === sp.show) ? sp.show! : 'live';
  const q = (sp.q ?? '').trim().toLowerCase();
  let list = show === 'live' ? all.filter((a) => ['LIVE', 'SCHEDULED'].includes(a.status)) : show === 'action' ? all.filter((a) => ['AWAITING_PAYMENT', 'OFFERED'].includes(a.status)) : show === 'ended' ? all.filter((a) => ['PAID', 'ENDED', 'CANCELLED'].includes(a.status)) : all;
  if (q) list = list.filter((a) => a.ref.toLowerCase().includes(q) || a.title.toLowerCase().includes(q));
  if (show === 'live') list.sort((x, y) => (x.endsAt?.getTime() ?? Infinity) - (y.endsAt?.getTime() ?? Infinity));
  const sellers = new Map((list.length ? await db.select({ id: schema.users.id, name: schema.users.name, username: schema.users.username }).from(schema.users).where(inArray(schema.users.id, [...new Set(list.map((a) => a.sellerId))])) : []).map((u) => [u.id, u]));
  const detail = await Promise.all(list.slice(0, 60).map(async (a) => ({ a, item: await loadItem(a.itemKind, a.itemId), bids: await bidHistory(a, null, true) })));
  const live = all.filter((a) => a.status === 'LIVE');
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const fees = all.filter((a) => a.status === 'PAID' && a.fee && a.updatedAt >= month).reduce((s, a) => s + (a.fee ?? 0), 0);
  const tab = (k: string, l: string) => <Link key={k} href={`/admin/auctions?show=${k}`} className={'rounded-full px-4 min-h-[40px] inline-flex items-center text-sm font-semibold no-underline ' + (show === k ? 'bg-ink text-white' : 'border border-line')}>{l}</Link>;
  const btn = 'border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px] bg-white';
  return (<>
    <PageHead title="Auctions" sub="eBay-style auctions on listings and business products. Staff see real bidder names; the public sees masked ones. Cancel only with a reason: the seller and every bidder get an SMS." />
    {sp.done && DONE_MSG[sp.done] && <div role="status" className="mb-5 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">{DONE_MSG[sp.done]}</div>}
    {sp.error === 'reason' && <div role="alert" className="mb-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Choose a reason first.</div>}
    <Tiles>
      <Tile label="Live auctions" value={live.length} icon="gavel" />
      <Tile label="Bids on live auctions" value={live.reduce((s, a) => s + a.bidCount, 0)} icon="users" />
      <Tile label="Waiting on a buyer" value={all.filter((a) => ['AWAITING_PAYMENT', 'OFFERED'].includes(a.status)).length} note="Unpaid items move to the next bidder" icon="clock" />
      <Tile label="Auction fees this month" value={rwf(fees)} note="Final value fee on direct payments" icon="wallet" />
    </Tiles>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><div className="flex flex-wrap gap-2">{VIEWS.map(([k, l]) => tab(k, l))}</div>
      <form className="flex gap-2"><input type="hidden" name="show" value={show} /><input name="q" defaultValue={sp.q} placeholder="Ref or title" aria-label="Search auctions" className="field !min-h-[40px] !py-1 !w-[200px]" /><button className={btn}>Search</button></form></div>
    {detail.length === 0 ? <Box><div className="p-8 text-mute">No auctions here.</div></Box> : (
      <div className="flex flex-col gap-4">{detail.map(({ a, item, bids }) => { const st = AUCTION_STATUS[a.status]; const s = sellers.get(a.sellerId); const activeBids = bids.filter((b) => b.status === 'ACTIVE'); return (
        <Box key={a.id}>
          <div className="px-6 py-5 flex flex-wrap items-start justify-between gap-4 border-b border-[#EBEBEB]">
            <div className="min-w-0"><div className="text-xs text-mute">{a.ref} · {a.itemKind === 'listing' ? 'Private listing' : 'Business product'} · seller {s?.name || '@' + s?.username}</div>
              <div className="text-lg font-semibold">{item ? <Link href={item.href} className="no-underline hover:underline">{a.title}</Link> : a.title}</div>
              <div className="text-sm text-mute mt-0.5">{rwf(a.status === 'LIVE' ? a.price : a.winningPrice ?? a.price)} · {a.bidCount} bids · {a.bidders} bidders · start {rwf(a.startPrice)}{a.reserve != null ? ` · reserve ${rwf(a.reserve)} (${reserveMet(a) ? 'met' : 'not met'})` : ''}{a.buyNow ? ` · Buy It Now ${rwf(a.buyNow)}` : ''}</div></div>
            <div className="flex flex-col items-end gap-1.5"><Chip t={a.status === 'ENDED' ? OUTCOME[a.outcome ?? ''] ?? st.label : st.label} k={st.tone} />
              {a.status === 'LIVE' && a.endsAt && <span className="text-sm">Ends {fmtEnd(a.endsAt)} · <Countdown until={a.endsAt.toISOString()} variant="text" now={Date.now()} className="font-semibold" /></span>}
              {a.cancelReason && <span className="text-xs text-[#8C1D18]">{a.cancelReason}</span>}
              <Link href={`/auctions/${a.id}`} className="text-sm font-semibold underline">Timeline</Link></div>
          </div>
          <details className="px-6 py-4" open={show === 'live' && activeBids.length > 0 && detail.length <= 6}>
            <summary className="cursor-pointer font-semibold min-h-[36px] flex items-center">Bid history ({bids.length})</summary>
            {bids.length === 0 ? <p className="text-sm text-mute mt-2">No bids.</p> : <div className="overflow-x-auto mt-2"><table className="w-full min-w-[640px] border-collapse text-sm"><thead><tr><th className="th">Bidder</th><th className="th">Shown</th><th className="th">Maximum</th><th className="th">When</th><th className="th">Action</th></tr></thead><tbody>
              {bids.map((b) => <tr key={b.id} className={b.status !== 'ACTIVE' ? 'opacity-60' : ''}><td className="td">{b.who}{a.leaderId && b.status === 'ACTIVE' && b.amount === a.price && b.max === a.leaderMax ? <span className="chip chip-live ml-1.5">Leading</span> : null}</td><td className="td">{rwf(b.amount)}</td><td className="td">{rwf(b.max)}</td><td className="td whitespace-nowrap">{timeAgo(b.at)}</td>
                <td className="td">{b.status !== 'ACTIVE' ? <span className="text-xs text-[#8C1D18]">Removed: {b.cancelReason}</span> : a.status === 'LIVE' && (
                  <form action={staffCancelBid} className="flex gap-2"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="back" value={`/admin/auctions?show=${show}`} />
                    <select name="reason" required defaultValue="" aria-label="Reason" className="field !min-h-[36px] !py-1 !text-sm !w-[200px]"><option value="" disabled>Reason…</option>{BID_REASONS.map((x) => <option key={x}>{x}</option>)}</select>
                    <ConfirmButton message="Remove this bid? The price is recalculated and the bidder gets an SMS." className={btn}>Remove bid</ConfirmButton></form>)}</td></tr>)}</tbody></table></div>}
          </details>
          {['SCHEDULED', 'LIVE', 'AWAITING_PAYMENT', 'OFFERED'].includes(a.status) && <form action={staffCancelAuction} className="px-6 pb-5 flex flex-wrap gap-2 items-center"><input type="hidden" name="id" value={a.id} /><input type="hidden" name="back" value={`/admin/auctions?show=${show}`} />
            <select name="reason" required defaultValue="" aria-label="Reason to cancel" className="field !min-h-[40px] !py-1 !text-sm !w-[300px] max-w-full"><option value="" disabled>Reason to cancel…</option>{CANCEL_REASONS.map((x) => <option key={x}>{x}</option>)}</select>
            <ConfirmButton message={`Cancel auction ${a.ref}? The seller and all ${a.bidders} bidders are told by SMS. This can't be undone.`} className={btn}>Cancel auction</ConfirmButton></form>}
        </Box>); })}</div>)}
  </>);
}
