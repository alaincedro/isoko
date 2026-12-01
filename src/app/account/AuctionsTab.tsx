import Link from 'next/link';
import { myBusiness } from '@/lib/business';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Icon } from '@/components/Icon';
import { Countdown } from '@/components/Countdown';
import { thumbUrl } from '@/components/ListingCard';
import { AUCTION } from '@/lib/config';
import { AUCTION_STATUS, OUTCOME, isRunning, reserveMet, sweepAuctions } from '@/lib/auctions';
import { parseJson, rwf } from '@/lib/util';
import type { Auction } from '@/db/schema';

/** Photo and page of each auctioned item (one query per kind). */
async function itemInfo(rows: Auction[]) {
  const ls = rows.filter((a) => a.itemKind === 'listing').map((a) => a.itemId), ps = rows.filter((a) => a.itemKind === 'product').map((a) => a.itemId);
  const [l, p] = await Promise.all([
    ls.length ? db.query.listings.findMany({ where: inArray(schema.listings.id, ls), columns: { id: true, ref: true }, with: { photos: { limit: 1, orderBy: (x, { asc }) => [asc(x.position)] } } }) : [],
    ps.length ? db.select({ id: schema.products.id, ref: schema.products.ref, photos: schema.products.photos, slug: schema.businesses.slug }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(inArray(schema.products.id, ps)) : [],
  ]);
  return new Map<string, { href: string; photo: string | null }>([
    ...l.map((x) => [x.id, { href: `/listings/${x.ref}`, photo: x.photos[0]?.url ?? null }] as const),
    ...p.map((x) => [x.id, { href: `/b/${x.slug}/p/${x.ref}`, photo: parseJson<string[]>(x.photos, [])[0] ?? null }] as const),
  ]);
}

function Row({ a, info, right, sub }: { a: Auction; info?: { href: string; photo: string | null }; right: React.ReactNode; sub: React.ReactNode }) {
  const href = isRunning(a) && info ? info.href : `/auctions/${a.id}`;
  return (
    <div className="card p-4 flex items-center gap-4">
      <Link href={href} className="w-16 h-16 rounded-xl overflow-hidden bg-wash shrink-0 grid place-items-center" aria-label={a.title}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {info?.photo ? <img src={thumbUrl(info.photo)} alt="" className="w-full h-full object-cover" /> : <Icon name="gavel" size={24} sw={1.4} className="opacity-50" />}</Link>
      <div className="min-w-0 flex-1"><Link href={href} className="font-semibold no-underline hover:underline line-clamp-2">{a.title}</Link><div className="text-sm text-mute mt-0.5">{sub}</div></div>
      <div className="text-right shrink-0 flex flex-col items-end gap-1">{right}</div>
    </div>);
}
const bids = (n: number) => `${n} bid${n === 1 ? '' : 's'}`;
const left = (a: Auction) => <Countdown until={a.endsAt?.toISOString()} variant="text" now={Date.now()} className="text-sm font-semibold" />;

/** Using IsokoX → Bids & watchlist: active, won, lost, watching (eBay's "Bids & offers" and "Watchlist"). */
export async function BidsTab({ userId, view }: { userId: string; view?: string }) {
  await sweepAuctions();
  const mineIds = [...new Set((await db.select({ id: schema.bids.auctionId }).from(schema.bids).where(and(eq(schema.bids.bidderId, userId), eq(schema.bids.status, 'ACTIVE')))).map((r) => r.id))];
  const watchIds = (await db.select({ id: schema.watches.auctionId }).from(schema.watches).where(eq(schema.watches.userId, userId))).map((r) => r.id);
  const all = mineIds.length || watchIds.length ? await db.select().from(schema.auctions).where(inArray(schema.auctions.id, [...new Set([...mineIds, ...watchIds])])).orderBy(desc(schema.auctions.endsAt)) : [];
  // Second-chance offers and Buy It Now purchases may not have a bid from me.
  const extra = await db.select().from(schema.auctions).where(and(eq(schema.auctions.winnerId, userId), inArray(schema.auctions.status, ['AWAITING_PAYMENT', 'OFFERED', 'PAID'])));
  const byId = new Map([...all, ...extra].map((a) => [a.id, a]));
  const rows = [...byId.values()];
  const bidOn = new Set(mineIds);
  const groups = {
    active: rows.filter((a) => bidOn.has(a.id) && isRunning(a)).sort((x, y) => (x.endsAt?.getTime() ?? 0) - (y.endsAt?.getTime() ?? 0)),
    won: rows.filter((a) => a.winnerId === userId && ['AWAITING_PAYMENT', 'OFFERED', 'PAID'].includes(a.status)),
    lost: rows.filter((a) => bidOn.has(a.id) && !isRunning(a) && a.status !== 'SCHEDULED' && a.winnerId !== userId),
    watching: rows.filter((a) => watchIds.includes(a.id)).sort((x, y) => Number(isRunning(y)) - Number(isRunning(x)) || (x.endsAt?.getTime() ?? 0) - (y.endsAt?.getTime() ?? 0)),
  };
  type K = keyof typeof groups;
  const tab: K = view && view in groups ? (view as K) : groups.won.some((a) => a.status !== 'PAID') ? 'won' : 'active';
  const info = await itemInfo(groups[tab]);
  const toPay = groups.won.filter((a) => a.status === 'AWAITING_PAYMENT' || a.status === 'OFFERED').length;
  const empty: Record<K, string> = { active: 'You’re not bidding on anything right now.', won: 'Items you win appear here, with a button to pay.', lost: 'Auctions you bid on and didn’t win appear here.', watching: 'Tap “Add to watchlist” on any auction to follow it. We text you before it ends.' };
  return (<>
    <h1 className="text-[32px] font-bold tracking-tight mt-1 mb-2">Bids & watchlist</h1>
    <p className="text-[15px] text-mute mb-5 max-w-[620px]">Auctions you bid on or follow. We text you when you&apos;re outbid, when you win, and {AUCTION.endingSoonHours} hours before a watched auction ends.</p>
    <div role="tablist" className="flex gap-2 overflow-x-auto pb-1 mb-5">{(Object.keys(groups) as K[]).map((k) => (
      <Link key={k} role="tab" aria-selected={tab === k} href={`/account?mode=using&tab=bids&view=${k}`} className={'rounded-full px-4 min-h-[44px] flex items-center gap-1.5 text-sm font-semibold no-underline whitespace-nowrap ' + (tab === k ? 'bg-ink text-white' : 'border border-line')}>
        {{ active: 'Active', won: 'Won', lost: 'Didn’t win', watching: 'Watching' }[k]} <span className="opacity-70">{groups[k].length}</span>{k === 'won' && toPay > 0 && <span className="w-2 h-2 rounded-full bg-brand" aria-label="Needs action" />}</Link>))}</div>
    {groups[tab].length === 0 ? <div className="card p-10 text-center text-mute">{empty[tab]} <Link href="/search?format=auction&sort=ending" className="underline font-semibold text-ink">Browse auctions</Link></div> : (
      <div className="flex flex-col gap-3">{groups[tab].map((a) => {
        const lead = a.leaderId === userId;
        if (tab === 'active' || (tab === 'watching' && isRunning(a))) return <Row key={a.id} a={a} info={info.get(a.itemId)} sub={<>{rwf(a.price)} · {bids(a.bidCount)}{a.reserve != null && !reserveMet(a) ? ' · reserve not met' : ''}</>}
          right={<>{left(a)}{bidOn.has(a.id) && <span className={'chip ' + (lead ? 'chip-live' : 'chip-info')}>{lead ? 'Highest bidder' : 'Outbid'}</span>}</>} />;
        if (tab === 'won') return <Row key={a.id} a={a} info={info.get(a.itemId)} sub={<>{a.outcome === 'buy_now' ? 'Buy It Now' : a.status === 'OFFERED' ? 'Second-chance offer' : 'Winning bid'} · {rwf(a.winningPrice ?? a.price)}</>}
          right={a.status === 'PAID' ? <span className="chip chip-live">Paid</span> : <Link href={`/auctions/${a.id}`} className="btn btn-primary !min-h-[44px] !px-4">{a.status === 'OFFERED' ? 'See offer' : 'Pay now'}</Link>} />;
        return <Row key={a.id} a={a} info={info.get(a.itemId)} sub={<>{a.status === 'ENDED' ? OUTCOME[a.outcome ?? ''] : a.status === 'CANCELLED' ? 'Cancelled by IsokoX' : `Ended at ${rwf(a.winningPrice ?? a.price)}`} · {bids(a.bidCount)}</>} right={<span className="chip chip-off">Ended</span>} />;
      })}</div>)}
  </>);
}

/** Hosting & selling → Auctions: the seller's auctions, live first. */
export async function SellerAuctionsTab({ userId, error }: { userId: string; error?: string }) {
  await sweepAuctions();
  const rows = await db.select().from(schema.auctions).where(eq(schema.auctions.sellerId, userId)).orderBy(desc(schema.auctions.createdAt)).limit(100);
  const order = ['AWAITING_PAYMENT', 'OFFERED', 'LIVE', 'SCHEDULED', 'PAID', 'ENDED', 'CANCELLED'];
  rows.sort((x, y) => order.indexOf(x.status) - order.indexOf(y.status));
  const info = await itemInfo(rows);
  const live = rows.filter((a) => a.status === 'LIVE');
  // Approved stores auction products; everyone else lists an item with Auction pre-picked.
  const biz = await myBusiness(userId);
  const startHref = biz?.status === 'APPROVED' ? '/account/business/products/new?format=auction#format' : '/post?format=auction';
  return (<>
    <div className="flex flex-wrap justify-between items-center gap-3 mt-1 mb-2"><h1 className="text-[32px] font-bold tracking-tight">Auctions</h1><Link href={startHref} className="btn btn-dark"><Icon name="gavel" size={18} stroke="#fff" sw={2} />Start an auction</Link></div>
    <p className="text-[15px] text-mute mb-6 max-w-[640px]">Start one from scratch, or tap <b>Auction it</b> on something you already listed{biz?.status === 'APPROVED' ? ' (My listings or Products)' : ' (My listings)'}. Quick setup fills in the prices from what the item is worth. Auctions run 1 to 10 days, end exactly on time, and you get a text when one ends.</p>
    {error === 'relist' && <div role="alert" className="mb-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">That auction can&apos;t be relisted. The item must still be live.</div>}
    {live.length > 0 && <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-4 mb-6">{[['Live auctions', live.length, 'gavel'], ['Bids', live.reduce((s, a) => s + a.bidCount, 0), 'users'], ['Current value', rwf(live.reduce((s, a) => s + a.price, 0)), 'wallet']].map(([l, v, i]) => (
      <div key={l as string} className="card p-5"><div className="flex justify-between items-center text-sm text-mute font-medium">{l}<Icon name={i as string} size={20} /></div><div className="text-[26px] font-bold tracking-tight mt-2">{typeof v === 'number' ? v.toLocaleString('en-US') : v}</div></div>))}</div>}
    {rows.length === 0 ? <div className="card p-8 md:p-10">
      <ol className="grid sm:grid-cols-3 gap-5">{[['1', 'Say what it’s worth', 'Quick setup suggests a starting bid, an optional reserve and Buy It Now.'], ['2', 'Buyers bid', 'IsokoX bids for them up to their maximum, and texts you as it ends.'], ['3', 'Get paid', `The winner pays through IsokoX within ${AUCTION.payHours} hours. Listing is free.`]].map(([n, h, d]) => (
        <li key={n} className="flex gap-3"><span className="w-8 h-8 rounded-full bg-brand text-white grid place-items-center font-semibold shrink-0">{n}</span><span><b className="block">{h}</b><span className="text-sm text-mute">{d}</span></span></li>))}</ol>
      <Link href={startHref} className="btn btn-primary mt-6">Start your first auction</Link></div> : (
      <div className="flex flex-col gap-3">{rows.map((a) => { const st = AUCTION_STATUS[a.status]; return (
        <Row key={a.id} a={a} info={info.get(a.itemId)}
          sub={<>{a.ref} · {['AWAITING_PAYMENT', 'OFFERED', 'PAID'].includes(a.status) ? rwf(a.winningPrice ?? a.price) : rwf(a.price)} · {bids(a.bidCount)}{a.reserve != null ? ` · ${reserveMet(a) ? 'reserve met' : 'reserve not met'}` : ''}</>}
          right={<>{a.status === 'LIVE' && left(a)}<span className={`chip chip-${st.tone}`}>{a.status === 'ENDED' ? OUTCOME[a.outcome ?? ''] ?? st.label : st.label}</span><Link href={`/auctions/${a.id}`} className="text-sm font-semibold underline min-h-[32px] flex items-center">{a.status === 'ENDED' ? 'Relist' : 'Details'}</Link></>} />); })}</div>)}
  </>);
}
