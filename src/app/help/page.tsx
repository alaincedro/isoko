import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { AUCTION, POLICY, PROTECT, STAY_BOOKING } from '@/lib/config';

/** Answers are built from config, so they change when the numbers do. Grouped the way people arrive: buying, staying, selling. */
const faq = [
  ['How does verification work?', 'Homes, land and vehicles get a free visit: our team confirms the details with the owner and takes the photos. Electronics, furniture and other items are checked by phone. Businesses show a Verified badge once we have checked their RDB or RCA registration.'],
  ['Do you charge a commission?', `Never for buyers and guests: you pay the price you see. When you deal with a seller directly, IsokoX takes nothing from either of you. When IsokoX collects the money (stays, auctions, IsokoX Protect, Pay now food), the seller, host or restaurant pays a share from their payout; for IsokoX Protect that is ${PROTECT.feePct}% (at least RWF ${PROTECT.feeMin.toLocaleString('en-US')}).`],
  ['How does booking a stay work?', `Pick your dates on a stay, then Reserve and pay with Mobile Money. The host has ${STAY_BOOKING.hostAcceptHours} hours to accept, or you get everything back. Guests pay no service fee: the price shown is the price paid. The host is paid ${STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in.`],
  ['How do auctions work?', `Enter the most you are willing to pay; IsokoX bids for you, one step at a time, up to that amount. Auctions end at a fixed time with no extension. If you win, you pay within ${AUCTION.payHours} hours. Buyers pay no auction fee.`],
  ['How do I order food?', 'Open a restaurant, add dishes to your basket and send the order on WhatsApp. The restaurant confirms it with you and you pay them directly.'],
  ['How do I sell or rent something out?', 'Create an account, tap Sell or host and answer “What are you listing?”, choose a category, add details and photos, and book a free verification visit for homes, land and vehicles.'],
  ['How long does my listing stay live?', `Listings stay live for ${POLICY.listingLiveDays} days and you can renew them from your account for free.`],
  ['Can I sell as a business?', 'Yes. Open a business account with your TIN and registration certificate. Once approved you get a store page and can list products.'],
  ['What does a request cost?', `Requests are free. We search our owner network and call you back within ${POLICY.requestCallbackHours} hours.`],
  ['Can I get a refund on a promotion?', `Yes, within ${POLICY.refundWindowHours} hours of payment, or any time if we reject or remove your listing.`],
  ['How do I report a listing?', 'Open the listing and choose Report this listing. Our team reviews every report.'],
];
export default function Help() {
  const wa = process.env.WHATSAPP_NUMBER || '250780000000';
  return (
    <Shell active="Help"><main>
      <section className="max-w-[1080px] mx-auto px-5 md:px-10 pt-14 text-center"><h1 className="page-title">How can we help?</h1></section>
      <section className="max-w-[1080px] mx-auto px-5 md:px-10 pt-8"><h2 className="text-2xl font-bold tracking-tight mb-4">Common questions</h2>
        <Link href="/pricing" className="mb-5 flex items-center gap-3 rounded-2xl bg-surface-muted px-4 py-3 no-underline hover:bg-gray-100"><Icon name="wallet" size={20} sw={2} /><span className="flex-1 text-body"><b>What IsokoX costs:</b> every fee in one place, with a calculator.</span><Icon name="chevR" size={14} sw={2.4} /></Link>
        <Link href="/guide" className="mb-5 -mt-2 flex items-center gap-3 rounded-2xl bg-surface-muted px-4 py-3 no-underline hover:bg-gray-100"><Icon name="list" size={20} sw={2} /><span className="flex-1 text-body"><b>How IsokoX works:</b> the full guide to buying, booking, bidding, selling, hosting and stores.</span><Icon name="chevR" size={14} sw={2.4} /></Link>
        <div className="border-t border-line">{faq.map(([q, a]) => (<details key={q} className="border-b border-line py-5"><summary className="text-subhead font-semibold cursor-pointer list-none flex justify-between items-center">{q}<Icon name="chevD" /></summary><p className="mt-3 text-body leading-relaxed text-ink-soft">{a}</p></details>))}</div></section>
      <section className="max-w-[1080px] mx-auto px-5 md:px-10 pt-10 flex flex-wrap gap-6">
        <div className="flex-[1_1_360px] card p-8"><h3 className="text-xl font-semibold mb-4">Talk to us</h3>
          <div className="flex flex-col gap-4 text-body"><div className="flex gap-3 items-center"><Icon name="phone" />+{wa}</div><a href={`https://wa.me/${wa}`} className="flex gap-3 items-center no-underline"><Icon name="chat" />Message us on WhatsApp</a><div className="flex gap-3 items-center"><Icon name="clock" />Mon–Sat · 08:00–19:00</div></div></div>
      </section>
      <section className="max-w-[1080px] mx-auto px-5 md:px-10 pt-10 grid gap-8 md:grid-cols-2">
        <div id="terms"><h2 className="text-2xl font-bold tracking-tight mb-3">Terms and privacy</h2><p className="text-body leading-relaxed text-ink-soft">Read the <Link href="/legal/terms" className="underline">Terms of Use</Link>, <Link href="/legal/privacy" className="underline">Privacy Policy</Link>, <Link href="/legal/protect" className="underline">IsokoX Protect Terms</Link> and <Link href="/legal/sellers" className="underline">Seller and Business Terms</Link> (drafts pending legal review).</p></div>
        <div id="privacy" />
      </section>
    </main></Shell>
  );
}
