import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { POLICY } from '@/lib/config';

const faq = [
  ['How does verification work?', 'Our team visits the property, confirms the details with the owner and takes the photos before a listing shows the Verified badge.'],
  ['Do you charge a commission?', 'No. We introduce buyers to owners and step out of the deal.'],
  ['How do I post an ad?', 'Create an account, choose a category, add details and photos, book a free verification visit, and publish.'],
  ['How long does my listing stay live?', `Standard listings stay live for ${POLICY.listingLiveDays} days. You can renew from your account for free.`],
  ['What does a request cost?', `Requests are free. We search our owner network and call you back within ${POLICY.requestCallbackHours} hours.`],
  ['Can I get a refund on a promotion?', `Yes, within ${POLICY.refundWindowHours} hours of payment, or any time if we reject or remove your listing.`],
  ['How do I report a listing?', 'Open the listing and choose Report this listing. Our team reviews every report.'],
];
export default function Help() {
  const wa = process.env.WHATSAPP_NUMBER || '250780000000';
  return (
    <Shell active="Help">
      <section className="max-w-[1080px] mx-auto px-5 md:px-10 pt-14 text-center"><h1 className="text-4xl md:text-[40px] font-bold tracking-tight">How can we help?</h1></section>
      <section className="max-w-[1080px] mx-auto px-5 md:px-10 pt-8"><h2 className="text-2xl font-bold tracking-tight mb-4">Common questions</h2>
        <div className="border-t border-line">{faq.map(([q, a]) => (<details key={q} className="border-b border-line py-5"><summary className="text-[17px] font-semibold cursor-pointer list-none flex justify-between items-center">{q}<Icon name="chevD" /></summary><p className="mt-3 text-[15px] leading-relaxed text-[#484848]">{a}</p></details>))}</div></section>
      <section className="max-w-[1080px] mx-auto px-5 md:px-10 pt-10 flex flex-wrap gap-6">
        <div className="flex-[1_1_360px] card p-8"><h3 className="text-xl font-semibold mb-4">Talk to us</h3>
          <div className="flex flex-col gap-4 text-[15px]"><div className="flex gap-3 items-center"><Icon name="phone" />+{wa}</div><a href={`https://wa.me/${wa}`} className="flex gap-3 items-center no-underline"><Icon name="chat" />Message us on WhatsApp</a><div className="flex gap-3 items-center"><Icon name="clock" />Mon–Sat · 08:00–19:00</div></div></div>
      </section>
      <section className="max-w-[1080px] mx-auto px-5 md:px-10 pt-10 grid gap-8 md:grid-cols-2">
        <div id="terms"><h2 className="text-2xl font-bold tracking-tight mb-3">Terms of use</h2><p className="text-[15px] leading-relaxed text-[#484848]">DRAFT, pending legal review. Isoko connects buyers with owners and does not take part in deals. Listings must be accurate and posted by the owner or an authorised person. We may remove listings that are fraudulent, misleading or duplicated.</p></div>
        <div id="privacy"><h2 className="text-2xl font-bold tracking-tight mb-3">Privacy</h2><p className="text-[15px] leading-relaxed text-[#484848]">DRAFT, pending legal review. We store your phone number, name and the listings and requests you create. Owner phone numbers are shown only through the Call and WhatsApp buttons. We do not sell personal data.</p></div>
      </section>
    </Shell>
  );
}
