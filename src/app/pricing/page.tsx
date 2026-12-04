import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { FeeCalculator } from '@/components/FeeCalculator';
import { AUCTION, FOOD, LISTING_PLANS, POLICY, PRICING, PRO_DISCOUNT_PCT, PROTECT, STAY_BOOKING, auctionFeeText, auctionFreeUntil, hostFreeUntil, inAuctionLaunchOffer, inHostLaunchOffer } from '@/lib/config';
import { rwf } from '@/lib/util';

export const metadata = { title: 'What IsokoX costs · IsokoX', description: 'Every IsokoX fee in one place: free for buyers and guests; sellers, hosts and businesses pay only when they earn.' };

const Row = ({ what, price, note }: { what: string; price: string; note?: string }) => (
  <li className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
    <span className="sm:flex-1 min-w-0"><span className="font-semibold block">{what}</span>{note && <span className="text-sm text-mute block mt-0.5">{note}</span>}</span>
    <span className="font-semibold sm:text-right sm:max-w-[45%]">{price}</span>
  </li>);

/** Every fee, by who pays it (eBay "Selling fees", Airbnb "Service fees", Etsy "Fees & payments"). Numbers come from config. */
export default function Pricing() {
  const freeUntil = inAuctionLaunchOffer() ? auctionFreeUntil() : null;
  const hostFree = inHostLaunchOffer() ? hostFreeUntil() : null;
  return (
    <Shell><main className="max-w-[920px] mx-auto px-4 md:px-6 pt-10 pb-16">
      <h1 className="text-[34px] md:text-[44px] font-bold tracking-tight leading-[1.1]">What IsokoX costs</h1>
      <p className="text-subhead md:text-lg text-ink-soft mt-3 max-w-[680px] leading-relaxed">Free to list, browse and contact. Buyers and guests pay the price they see. Sellers, hosts and businesses pay only when they earn, or for extra reach.</p>
      <div className="grid sm:grid-cols-3 gap-3 mt-7">{[['check', 'Free for buyers and guests', 'The price you see is the price you pay'], ['wallet', 'Sellers pay on success', 'A share of what IsokoX collects for you, taken from the payout'], ['zap', 'Pay for reach', 'Premium Express, listing plans and Business Pro, only if you want them']].map(([i, a, b]) => (
        <div key={a} className="rounded-2xl bg-surface-muted p-4"><Icon name={i} size={22} sw={2} /><div className="font-semibold mt-2">{a}</div><div className="text-sm text-mute">{b}</div></div>))}</div>

      <section className="mt-12" aria-labelledby="buyers"><h2 id="buyers" className="text-2xl font-semibold tracking-tight">Buyers and guests</h2>
        <ul className="divide-y divide-line border-y border-line mt-4">
          <Row what="Browsing, calling, WhatsApp, messages, saving and requests" price="Free" />
          <Row what="Booking a stay" price="Free" note="You pay the nights you see. No service fee." />
          <Row what="Paying through IsokoX Protect (rent, deposit or reservation held until handover)" price="Free" note="You pay the amount you agreed; the owner pays IsokoX's fee." />
          <Row what="Winning an auction" price="Free" note={`Pay within ${AUCTION.payHours} hours. Homes, land and vehicles go through IsokoX Protect.`} />
          <Row what="Food orders (Pay now or WhatsApp)" price="Free" note="You pay the menu price and delivery." />
        </ul></section>

      <section className="mt-12" aria-labelledby="sellers"><h2 id="sellers" className="text-2xl font-semibold tracking-tight">Sellers, hosts and businesses</h2>
        <p className="text-body text-mute mt-1">Success fees are taken from what IsokoX pays you, never charged up front. Business Pro stores pay {PRO_DISCOUNT_PCT}% less on each of them.</p>
        <ul className="divide-y divide-line border-y border-line mt-4">
          <Row what="Posting a listing" price="Free" note={`Live for ${POLICY.listingLiveDays} days, renew for free. Homes, land and vehicles get a free verification visit. Up to ${POLICY.maxLivePerUser} active listings on a free account; listing plans below give more.`} />
          <Row what="Hosting a stay" price={`${STAY_BOOKING.hostFeePct}% of the nights`} note={`The only fee on a booking: guests pay nothing on top. Paid ${STAY_BOOKING.payoutHoursAfterCheckin} h after check-in.${hostFree ? ` Launch offer: no host fee on stays booked before ${hostFree}.` : ''}`} />
          <Row what="Receiving a payment through IsokoX Protect" price={`${PROTECT.feePct}%, min ${rwf(PROTECT.feeMin)}`} note="Taken from the payout at handover. Nothing if the deal doesn't go ahead." />
          <Row what="Selling by auction" price="Only if it sells" note={`${auctionFeeText()}. Free to start. No fee with no bids, reserve not met or an unpaid winner. Private homes, land and vehicles pay the IsokoX Protect fee instead.${freeUntil ? ` Launch offer: no fee on auctions started before ${freeUntil}.` : ''}`} />
          <Row what="Restaurant orders paid on IsokoX (Pay now)" price={`${FOOD.payFeePct}% of the food, min ${rwf(FOOD.payFeeMin)}`} note={`Paid to you as soon as you accept (within ${FOOD.acceptMinutes} minutes). WhatsApp orders are free.`} />
          <Row what="Premium Express (top of search, Urgent or Quick deal tag)" price={PRICING.premium.map((p) => `${rwf(p.amount)} / ${p.days} days`).join(' · ')} note={`Refunded within ${POLICY.refundWindowHours} hours, or if we remove the listing.`} />
          <Row what="Business Pro" price={`${rwf(PRICING.businessYear)} / year`} note={`Unlimited products (free plan: ${POLICY.businessFreeProducts}), featured products, top placement, ${PRO_DISCOUNT_PCT}% off every success fee, and the ${LISTING_PLANS.tiers.find((t) => t.key === LISTING_PLANS.businessProTier)!.label} listing plan included. The Verified badge is free: it comes from our document check.`} />
        </ul></section>

      <section className="mt-12" aria-labelledby="plans"><h2 id="plans" className="text-2xl font-semibold tracking-tight">Listing plans for agents, dealers and landlords</h2>
        <p className="text-body text-mute mt-1 max-w-[680px]">More active listings, with verification visits included every month. Pay monthly, or save {LISTING_PLANS.periods.map((p) => p.offPct).filter(Boolean).join('% or ')}% with {LISTING_PLANS.periods.filter((p) => p.offPct).map((p) => (p.months === 12 ? '1 year' : `${p.months} months`)).join(' or ')}.</p>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <li className="rounded-2xl border border-line p-5 flex flex-col"><span className="font-semibold">Free</span><span className="text-sm text-mute">Everyone</span><span className="text-2xl font-bold mt-3">RWF 0</span><span className="text-sm mt-3">{POLICY.maxLivePerUser} active listings</span><span className="text-sm">Free verification visits</span></li>
          {LISTING_PLANS.tiers.map((t) => (
          <li key={t.key} className="rounded-2xl border border-line p-5 flex flex-col"><span className="font-semibold">{t.label}</span><span className="text-sm text-mute">{t.who}</span><span className="text-2xl font-bold mt-3">{rwf(t.monthly)}<span className="text-sm font-normal text-mute"> / month</span></span><span className="text-sm mt-3">{t.live} active listings</span><span className="text-sm">{t.visits} verification visits a month</span>
            <Link href={`/account/plan?tier=${t.key}`} className="btn btn-soft mt-4 self-start" aria-label={`Choose ${t.label}`}>Choose</Link></li>))}
        </ul></section>

      <section className="mt-12" aria-labelledby="calc"><h2 id="calc" className="text-2xl font-semibold tracking-tight mb-4">Fee calculator</h2><FeeCalculator /></section>

      <section className="mt-12" aria-labelledby="faq"><h2 id="faq" className="text-2xl font-semibold tracking-tight mb-2">Questions</h2>
        {[['Why don’t buyers and guests pay fees?', 'The price you see should be the price you pay. Sellers, hosts and businesses pay a share only when IsokoX brings them a sale or a booking and handles the money. When you deal with an owner directly, IsokoX takes nothing from either of you.'],
          ['What does a success fee pay for?', 'IsokoX collects the money, protects it, sends refunds when something goes wrong and pays you. The fee covers Mobile Money costs, the team that handles problems, and keeps IsokoX running. Mobile Money and card costs are never added on top.'],
          ['When are fees refunded?', `When a booking or protected payment is fully refunded, the host or owner pays no fee. Premium Express is refunded within ${POLICY.refundWindowHours} hours or if we remove your listing. An unanswered Pay now order is refunded in full automatically.`],
          ['Can prices change?', 'We will announce any change on this page and by text message before it applies. Deals already started keep the price they started with.']].map(([q, a]) => (
          <details key={q} className="border-b border-line py-4"><summary className="cursor-pointer font-semibold list-none flex justify-between gap-4 min-h-[28px]">{q}<Icon name="chevR" size={16} sw={2.4} className="shrink-0 mt-1" /></summary><p className="text-body text-ink-soft mt-2 leading-relaxed">{a}</p></details>))}
      </section>
      <p className="text-sm text-mute mt-8">Full rules: <Link href="/legal/terms" className="underline">Terms</Link>, <Link href="/legal/protect" className="underline">IsokoX Protect Terms</Link>, <Link href="/legal/auctions" className="underline">Auction Rules</Link>, <Link href="/legal/sellers" className="underline">Seller and Business Terms</Link> (drafts).</p>
    </main></Shell>
  );
}
