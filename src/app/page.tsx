import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { CategoryBar, Results, SearchPill } from '@/components/Browse';
import { Icon } from '@/components/Icon';
import { DISTRICTS } from '@/lib/config';
import { getT } from '@/lib/i18n';
import type { SearchParams } from '@/lib/listings';

export const dynamic = 'force-dynamic';
export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { t } = await getT();
  return (
    <Shell>
      <div className="flex justify-center px-5 py-5 border-b border-[#EBEBEB]"><SearchPill sp={sp} action="/search" /></div>
      <CategoryBar sp={sp} base="/" />
      <main className="max-w-[1360px] mx-auto px-5 md:px-10 pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h1 className="text-[22px] font-semibold tracking-tight">{t('heroTitle')}</h1>
          <span className="text-sm text-mute">{t('heroSub')}</span>
        </div>
        <Results sp={sp} base="/" />
      </main>
      <section className="max-w-[1360px] mx-auto px-5 md:px-10 pt-12">
        <div className="flex flex-wrap bg-wash rounded-3xl overflow-hidden">
          <div className="flex-[1_1_420px] p-8 md:p-14 flex flex-col gap-4 justify-center">
            <h2 className="text-4xl font-bold tracking-tight leading-[1.1]">Can’t find it?<br />Tell us what you need.</h2>
            <p className="text-[17px] leading-relaxed text-[#484848] max-w-[460px]">Describe the place, car or plot, where you want it and your budget. We search our owner network and call you back within 24 hours.</p>
            <div className="mt-2"><Link href="/request" className="btn btn-primary">Make a request</Link></div>
          </div>
          <div className="flex-[1_1_360px] min-h-[260px] bg-[#EFE8E1] flex items-center justify-center"><Icon name="chat" size={96} sw={0.9} className="opacity-35" /></div>
        </div>
      </section>
      <section className="max-w-[1360px] mx-auto px-5 md:px-10 pt-12">
        <h2 className="text-[22px] font-semibold tracking-tight mb-5">Browse by district</h2>
        <div className="flex flex-wrap gap-3">{DISTRICTS.slice(0, 12).map((d) => (
          <Link key={d} href={`/search?district=${d}`} className="inline-flex items-center gap-2 border border-line rounded-full px-5 py-3 text-[15px] font-medium no-underline min-h-[44px]"><Icon name="pin" size={16} />{d}</Link>))}</div>
      </section>
      <section className="border-y border-[#EBEBEB] mt-12 py-10 px-5 md:px-10">
        <div className="max-w-[1280px] mx-auto grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-8">
          {[['shield', 'Visited and photographed', 'Our team checks listings before they go live.'], ['chat', 'Talk to owners directly', 'Call or WhatsApp in one tap, with the listing reference pre-filled.'], ['wallet', 'No commission', 'We introduce you, then step out of the deal.']].map(([i, a, b]) => (
            <div key={a} className="flex gap-4"><Icon name={i} size={32} sw={1.5} /><div><div className="font-semibold">{a}</div><div className="text-sm text-mute leading-relaxed mt-1">{b}</div></div></div>))}
        </div>
      </section>
    </Shell>
  );
}
