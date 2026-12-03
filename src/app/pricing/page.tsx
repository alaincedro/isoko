import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { FeeCalculator } from '@/components/FeeCalculator';
import { AUCTION, FOOD, POLICY, PRICING, PROTECT, STAY_BOOKING, auctionFeeText, auctionFreeUntil, inAuctionLaunchOffer } from '@/lib/config';
import { rwf } from '@/lib/util';

export const metadata = { title: 'What IsokoX costs · IsokoX', description: 'Every IsokoX fee in one place: free to list, browse and contact; you only pay for extras or when IsokoX handles the money.' };

const Row = ({ what, price, note }: { what: string; price: string; note?: string }) => (
  <li className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
    <span className="sm:flex-1 min-w-0"><span className="font-semibold block">{what}</span>{note && <span className="text-sm text-mute block mt-0.5">{note}</span>}</span>
    <span className="font-semibold sm:text-right sm:max-w-[45%]">{price}</span>
  </li>);

/** Every fee, by who pays it (eBay "Selling fees", Airbnb "Service fees", Etsy "Fees & payments"). Numbers come from config. */
export default function Pricing() {
  const freeUntil = inAuctionLaunchOffer() ? auctionFreeUntil() : null;
  return (
    <Shell><main className="max-w-[920px] mx-auto px-4 md:px-6 pt-10 pb-16">
      <h1 className="text-[34px] md:text-[44px] font-bold tracking-tight leading-[1.1]">What IsokoX costs</h1>
      <p className="text-subhead md:text-lg text-ink-soft mt-3 max-w-[680px] leading-relaxed">Free to list, free to browse, free to contact. You only pay when you choose an extra, or when IsokoX handles the money for you.</p>
      <div className="grid sm:grid-cols-3 gap-3 mt-7">{[['check', 'Free', 'Posting, browsing, calling, WhatsApp and requests'], ['shield', 'Only when IsokoX holds money', 'Stays, auctions, Protect and Pay now food'], ['wallet', 'No commission on classifieds', 'You deal with the owner at the price you agree']].map(([i, a, b]) => (
        <div key={a} className="rounded-2xl bg-surface-muted p-4"><Icon name={i} size={22} sw={2} /><div className="font-semibold mt-2">{a}</div><div className="text-sm text-mute">{b}</div></div>))}</div>

      <section className="mt-12" aria-labelledby="buyers"><h2 id="buyers" className="text-2xl font-semibold tracking-tight">Buyers and guests</h2>
        <ul className="divide-y divide-line border-y border-line mt-4">
          <Row what="Browsing, calling, WhatsApp, saving and requests" price="Free" />
          <Row what="IsokoX Protect (rent, deposit or reservation held until handover)" price={`${PROTECT.feePct}%, min ${rwf(PROTECT.feeMin)}`} note="Paid on top. Refunded with a full refund." />
          <Row what="Booking a stay" price={`${STAY_BOOKING.guestFeePct}% service fee`} note="Shown before you pay. Some hotels pay the whole fee, so you pay none." />
          <Row what="Winning an auction" price="Free" note={`Pay within ${AUCTION.payHours} hours. Homes, land and vehicles go through IsokoX Protect.`} />
          <Row what="Food orders (Pay now or WhatsApp)" price="Free" note="You pay the menu price and delivery." />
        </ul></section>

      <section className="mt-12" aria-labelledby="sellers"><h2 id="sellers" className="text-2xl font-semibold tracking-tight">Sellers, hosts and businesses</h2>
        <ul className="divide-y divide-line border-y border-line mt-4">
          <Row what="Posting a listing" price="Free" note={`Live for ${POLICY.listingLiveDays} days, renew for free. Homes, land and vehicles get a free verification visit. Up to ${POLICY.maxLivePerUser} live listings without a Business plan.`} />
          <Row what="Premium Express (top of search, Urgent or Quick deal tag)" price={PRICING.premium.map((p) => `${rwf(p.amount)} / ${p.days} days`).join(' · ')} note={`Refunded within ${POLICY.refundWindowHours} hours, or if we remove the listing.`} />
          <Row what="Business Pro" price={`${rwf(PRICING.businessYear)} / year`} note={`Unlimited products (free plan: ${POLICY.businessFreeProducts}), featured products, top placement, ${AUCTION.proDiscountPct}% off auction fees. The Verified badge is free: it comes from our document check.`} />
          <Row what="Hosting a stay" price={`${STAY_BOOKING.hostFeePct}% of the nights`} note={`Or host-only: ${STAY_BOOKING.hostOnlyFeePct}% and guests pay no fee (usual for hotels). Paid ${STAY_BOOKING.payoutHoursAfterCheckin} h after check-in.`} />
          <Row what="Selling by auction" price="Only if it sells" note={`${auctionFeeText()}. Free to start. No fee with no bids, reserve not met or an unpaid winner. Private homes, land and vehicles pay no auction fee (the buyer pays IsokoX Protect).${freeUntil ? ` Launch offer: no fee on auctions started before ${freeUntil}.` : ''}`} />
          <Row what="Restaurant orders paid on IsokoX (Pay now)" price={`${FOOD.payFeePct}% of the food, min ${rwf(FOOD.payFeeMin)}`} note={`Paid to you as soon as you accept (within ${FOOD.acceptMinutes} minutes). WhatsApp orders are free.`} />
        </ul></section>

      <section className="mt-12" aria-labelledby="calc"><h2 id="calc" className="text-2xl font-semibold tracking-tight mb-4">Fee calculator</h2><FeeCalculator /></section>

      <section className="mt-12" aria-labelledby="faq"><h2 id="faq" className="text-2xl font-semibold tracking-tight mb-2">Questions</h2>
        {[['What does “no commission” mean?', 'When you find a home, plot, car or product and deal with the owner directly, IsokoX takes nothing from either of you. Fees apply only to extras you choose and to deals where IsokoX holds the money.'],
          ['Why do stays, auctions and Pay now cost something?', 'IsokoX collects the money, protects it, sends refunds when something goes wrong and pays the other side. The fee covers Mobile Money costs, the team that handles problems, and keeps IsokoX running.'],
          ['When are fees refunded?', `IsokoX Protect and stay service fees come back with a full refund. Premium Express is refunded within ${POLICY.refundWindowHours} hours or if we remove your listing. An unanswered Pay now order is refunded in full automatically.`],
          ['Can prices change?', 'We will announce any change on this page and by text message before it applies. Deals already started keep the price they started with.']].map(([q, a]) => (
          <details key={q} className="border-b border-line py-4"><summary className="cursor-pointer font-semibold list-none flex justify-between gap-4 min-h-[28px]">{q}<Icon name="chevR" size={16} sw={2.4} className="shrink-0 mt-1" /></summary><p className="text-body text-ink-soft mt-2 leading-relaxed">{a}</p></details>))}
      </section>
      <p className="text-sm text-mute mt-8">Full rules: <Link href="/legal/terms" className="underline">Terms</Link>, <Link href="/legal/protect" className="underline">IsokoX Protect Terms</Link>, <Link href="/legal/auctions" className="underline">Auction Rules</Link>, <Link href="/legal/sellers" className="underline">Seller and Business Terms</Link> (drafts).</p>
    </main></Shell>
  );
}
