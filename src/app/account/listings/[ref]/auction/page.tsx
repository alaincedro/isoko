import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { requireCustomer } from '@/lib/session';
import { AUCTION, PROTECT, auctionFreeUntil, inAuctionLaunchOffer } from '@/lib/config';
import { catBySlug, loadCatalog } from '@/lib/catalog';
import { auctionFor } from '@/lib/auctions';
import { rwf } from '@/lib/util';
import { AuctionQuickSetup } from '@/components/AuctionQuickSetup';
import { AuctionFeeNote } from '@/components/AuctionFeeNote';
import { auctionListingAction } from '@/app/auctions/actions';

/** "Auction it": turn a listing you already posted into an auction, in one short form. */
export default async function AuctionListing({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ error?: string }> }) {
  await loadCatalog();
  const [{ ref }, sp] = await Promise.all([params, searchParams]);
  const u = await requireCustomer(`/account/listings/${ref}/auction`);
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, u.id))).limit(1);
  if (!l) notFound();
  const cat = catBySlug(l.category);
  if (l.mode !== 'sale' || !cat?.tools.includes('auctions') || ['REMOVED', 'CLOSED', 'EXPIRED'].includes(l.status)) redirect('/account?mode=hosting&tab=listings');
  const open = await auctionFor('listing', l.id);
  if (open && ['SCHEDULED', 'LIVE', 'AWAITING_PAYMENT', 'OFFERED'].includes(open.status)) redirect(`/auctions/${open.id}`);
  const live = l.status === 'LIVE';
  const protect = PROTECT.categories.includes(l.category);
  return (
    <Shell><main className="max-w-[760px] mx-auto px-4 md:px-5 pt-6 pb-16">
      <Link href="/account?mode=hosting&tab=listings" className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />My listings</Link>
      <h1 className="text-[30px] font-bold tracking-tight mt-1 flex items-center gap-2"><Icon name="gavel" size={26} sw={2} />Auction it</h1>
      <p className="text-[15px] text-[#484848] mt-1">{l.title} · Ref {l.ref}{l.price ? ` · listed at ${rwf(l.price)}` : ''}</p>
      <p className="text-sm text-mute mt-2">{live ? 'The auction starts as soon as you confirm.' : 'The auction starts when your listing goes live after verification.'} Your photos and description stay the same; buyers bid instead of calling about the price.</p>
      {sp.error && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{sp.error}</div>}
      <form action={auctionListingAction} className="card p-5 md:p-8 mt-6 grid sm:grid-cols-2 gap-4">
        <input type="hidden" name="ref" value={l.ref} />
        <AuctionQuickSetup ids={{ start: 'as', reserve: 'ar', buyNow: 'ab', days: 'ad' }} worth={l.price} />
        <div><label className="lbl" htmlFor="as">Starting bid (RWF)</label><input id="as" name="auctionStart" inputMode="numeric" required placeholder="e.g. 150,000" className="field" /><div className="text-xs text-mute mt-1.5">A low start brings more bidders.</div></div>
        <div><label className="lbl" htmlFor="ad">Duration</label><select id="ad" name="auctionDays" defaultValue={AUCTION.defaultDays} className="field">{AUCTION.durations.map((d) => <option key={d} value={d}>{d} day{d === 1 ? '' : 's'}</option>)}</select><div className="text-xs text-mute mt-1.5">Fixed end, no extension.</div></div>
        <div><label className="lbl" htmlFor="ar">Reserve price <span className="text-mute font-normal">(optional, hidden)</span></label><input id="ar" name="auctionReserve" inputMode="numeric" placeholder="Lowest price you accept" className="field" /></div>
        <div><label className="lbl" htmlFor="ab">Buy It Now <span className="text-mute font-normal">(optional)</span></label><input id="ab" name="auctionBuyNow" inputMode="numeric" placeholder={`${AUCTION.buyNowMinPct}%+ above the start`} className="field" /></div>
        {protect ? <p className="sm:col-span-2 text-sm text-mute">No auction fee for you: the winner pays through IsokoX Protect, which holds the money until handover, and pays its fee on top.</p>
          : <AuctionFeeNote ids={{ start: 'as', reserve: 'ar' }} freeUntil={inAuctionLaunchOffer() ? auctionFreeUntil() : null} />}
        <p className="sm:col-span-2 text-sm text-mute">The winner pays within {AUCTION.payHours} hours; if they don&apos;t, the next bidder gets the chance. Once it starts you can&apos;t end it early, and you can&apos;t bid on your own item.</p>
        <button className="btn btn-primary sm:col-span-2 sm:justify-self-start"><Icon name="gavel" size={18} stroke="#fff" sw={2} />Start the auction</button>
      </form>
    </main></Shell>
  );
}
