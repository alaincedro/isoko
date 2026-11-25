import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { loadCatalog } from '@/lib/catalog';
import { CategoryBar, CategorySections, Results, SpaceSearch } from '@/components/Browse';
import { Icon } from '@/components/Icon';
import { DISTRICTS, type Space } from '@/lib/config';
import { getT } from '@/lib/i18n';
import { resolveSpace, spaceInfo } from '@/lib/space';
import type { SearchParams } from '@/lib/listings';

/** Per-tab copy for the home page: the request banner and the three reassurances. */
const COPY: Record<Space, { ask: [string, string, string]; trust: [string, string, string][] }> = {
  stays: {
    ask: ['Travelling with a group?', 'Tell us where and when.', 'Weddings, conferences, family visits: say how many people, which dates and your budget. We find rooms and call you back within 24 hours.'],
    trust: [['shield', 'Registered places', 'Hotels and guesthouses are businesses whose registration we checked.'], ['chat', 'Talk to the host', 'Call or WhatsApp in one tap to confirm your dates and price.'], ['pin', 'Local help', 'Our Kigali team answers Monday to Saturday.']],
  },
  rentbuy: {
    ask: ['Can’t find it?', 'Tell us what you need.', 'Describe the place, car or plot, where you want it and your budget. We search our owner network and call you back within 24 hours.'],
    trust: [['shield', 'Visited and photographed', 'Our team checks listings before they go live.'], ['chat', 'Talk to owners directly', 'Call or WhatsApp in one tap, with the listing reference pre-filled.'], ['wallet', 'No commission', 'We introduce you, then step out of the deal.']],
  },
  shop: {
    ask: ['Looking for something specific?', 'We will find a seller.', 'Tell us the product, the quantity and your budget. We ask verified businesses near you and call you back within 24 hours.'],
    trust: [['shield', 'Verified businesses', 'Stores show a badge once we have checked their RDB or RCA registration.'], ['chat', 'Talk to the seller', 'Call or WhatsApp with the product pre-filled.'], ['wallet', 'No commission', 'Prices are set by the seller; you pay them directly.']],
  },
};

export const dynamic = 'force-dynamic';
export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  await loadCatalog();
  const { t } = await getT();
  const space = await resolveSpace(sp);
  const info = spaceInfo(space), copy = COPY[space];
  const browsing = Object.entries(sp).some(([k, v]) => v && k !== 'space');
  return (
    <Shell space={space} search={<SpaceSearch sp={sp} space={space} />}>
      <CategoryBar sp={sp} base="/" space={space} />
      <main className="max-w-[1360px] mx-auto px-4 md:px-10 pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h1 className="text-[22px] font-semibold tracking-tight">{space === 'rentbuy' ? t('heroTitle') : space === 'stays' ? 'Stays across Rwanda' : 'Shop across Rwanda'}</h1>
          <span className="text-sm text-mute">{space === 'rentbuy' ? t('heroSub') : info.blurb}</span>
        </div>
        {/* No search or filter yet: one section per category in this tab. Otherwise: the filtered results. */}
        {browsing ? <Results sp={{ ...sp, space }} base="/" sortBar /> : <CategorySections space={space} />}
      </main>
      <section className="max-w-[1360px] mx-auto px-4 md:px-10 pt-12">
        <div className="flex flex-wrap bg-wash rounded-3xl overflow-hidden">
          <div className="flex-[1_1_420px] p-8 md:p-14 flex flex-col gap-4 justify-center">
            <h2 className="text-[32px] md:text-4xl font-bold tracking-tight leading-[1.1]">{copy.ask[0]}<br />{copy.ask[1]}</h2>
            <p className="text-[17px] leading-relaxed text-[#484848] max-w-[460px]">{copy.ask[2]}</p>
            <div className="mt-2"><Link href="/request" className="btn btn-primary">Make a request</Link></div>
          </div>
          <div className="flex-[1_1_360px] min-h-[220px] bg-[#EFE8E1] flex items-center justify-center"><Icon name={space === 'stays' ? 'bed' : 'chat'} size={96} sw={0.9} className="opacity-35" /></div>
        </div>
      </section>
      <section className="max-w-[1360px] mx-auto px-4 md:px-10 pt-12">
        <h2 className="text-[22px] font-semibold tracking-tight mb-5">{space === 'stays' ? 'Stay in' : 'Browse by district'}</h2>
        <div className="flex flex-wrap gap-3">{DISTRICTS.slice(0, 12).map((d) => (
          <Link key={d} href={`/search?space=${space}&district=${d}`} className="inline-flex items-center gap-2 border border-line rounded-full px-5 py-3 text-[15px] font-medium no-underline min-h-[44px]"><Icon name="pin" size={16} />{d}</Link>))}</div>
      </section>
      <section className="border-y border-[#EBEBEB] mt-12 py-10 px-4 md:px-10">
        <div className="max-w-[1280px] mx-auto grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-8">
          {copy.trust.map(([i, a, b]) => (
            <div key={a} className="flex gap-4"><Icon name={i} size={32} sw={1.5} /><div><div className="font-semibold">{a}</div><div className="text-sm text-mute leading-relaxed mt-1">{b}</div></div></div>))}
        </div>
      </section>
    </Shell>
  );
}
