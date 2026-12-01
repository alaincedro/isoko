import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { LEGAL_DATE, LEGAL_DOCS, LEGAL_VERSION } from '@/content/legal';

export const metadata = { title: 'Legal · IsokoX' };
export default function Legal() {
  return (
    <Shell staffView><main className="max-w-[880px] mx-auto px-5 md:px-10 pt-10 pb-16">
      <h1 className="text-[36px] font-bold tracking-tight">Legal</h1>
      <p className="text-lg text-[#484848] mt-2">The rules for using IsokoX, how we handle your data, and how protected payments work.</p>
      <div role="note" className="rounded-2xl bg-[#FFF1D6] text-[#5C3A00] px-5 py-4 flex gap-3 items-start mt-6 text-sm leading-relaxed"><Icon name="info" size={20} className="shrink-0 mt-0.5" /><span><b>Drafts for review, not yet in force.</b> {LEGAL_VERSION} · {LEGAL_DATE}. To be reviewed by a Rwandan lawyer before launch.</span></div>
      <div className="grid sm:grid-cols-2 gap-4 mt-8">{LEGAL_DOCS.map((d) => (
        <Link key={d.slug} href={`/legal/${d.slug}`} className="card p-6 no-underline hover:border-ink transition flex flex-col gap-2">
          <div className="text-lg font-semibold">{d.title}</div><p className="text-sm text-[#484848] leading-relaxed">{d.summary}</p><span className="text-sm font-semibold mt-auto pt-2">Read <Icon name="chevR" size={12} sw={2.6} className="inline -mt-0.5" /></span></Link>))}</div>
    </main></Shell>
  );
}
