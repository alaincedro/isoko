import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { LEGAL_DATE, LEGAL_DOCS, LEGAL_VERSION, legalDoc, type Block } from '@/content/legal';

export function generateStaticParams() { return LEGAL_DOCS.map((d) => ({ slug: d.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const d = legalDoc((await params).slug);
  return d ? { title: `${d.title} · IsokoX`, description: d.summary } : {};
}

/** [[placeholder]] → highlighted, so drafts are easy to spot and fill in. */
function Text({ t }: { t: string }) {
  return <>{t.split(/(\[\[.*?\]\])/g).map((part, i) => part.startsWith('[[')
    ? <mark key={i} className="bg-[#FFF1D6] text-[#5C3A00] rounded px-1 py-0.5 text-[0.95em] font-medium">{part.slice(2, -2)}</mark>
    : <span key={i}>{part}</span>)}</>;
}
const B = ({ b }: { b: Block }) => typeof b === 'string'
  ? <p className="text-[16px] leading-[1.7] text-[#2B2B2B]"><Text t={b} /></p>
  : <ul className="list-disc pl-6 flex flex-col gap-2 text-[16px] leading-[1.65] text-[#2B2B2B] marker:text-mute">{b.list.map((x) => <li key={x}><Text t={x} /></li>)}</ul>;

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const d = legalDoc((await params).slug);
  if (!d) notFound();
  return (
    <Shell staffView>
      <main className="max-w-[1120px] mx-auto px-5 md:px-10 pt-8 pb-16">
        <nav aria-label="Legal documents" className="flex gap-2 overflow-x-auto pb-1 mb-6 -mx-5 px-5 md:mx-0 md:px-0">{LEGAL_DOCS.map((x) => (
          <Link key={x.slug} href={`/legal/${x.slug}`} aria-current={x.slug === d.slug ? 'page' : undefined} className={'rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap no-underline min-h-[40px] inline-flex items-center ' + (x.slug === d.slug ? 'bg-ink text-white' : 'border border-line hover:border-ink')}>{x.short}</Link>))}</nav>
        <div role="note" className="rounded-2xl bg-[#FFF1D6] text-[#5C3A00] px-5 py-4 flex gap-3 items-start mb-8">
          <Icon name="info" size={20} className="shrink-0 mt-0.5" />
          <div className="text-sm leading-relaxed"><b>Draft for review, not yet in force.</b> This document has not been reviewed by a lawyer. Highlighted text is still to be filled in. {LEGAL_VERSION} · {LEGAL_DATE}.</div>
        </div>
        <div className="grid lg:grid-cols-[240px_1fr] gap-10 items-start">
          <aside className="hidden lg:block sticky top-6"><div className="text-xs font-semibold text-mute mb-3">ON THIS PAGE</div>
            <ol className="flex flex-col gap-2 text-sm">{d.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-[#484848] no-underline hover:underline">{s.h.replace(/^\d+\.\s*/, '')}</a></li>)}</ol></aside>
          <article className="max-w-[720px] min-w-0">
            <h1 className="text-[34px] md:text-[40px] font-bold tracking-tight leading-tight">{d.title}</h1>
            <p className="text-lg text-[#484848] mt-3 leading-relaxed">{d.summary}</p>
            <div className="text-sm text-mute mt-3">Last updated {LEGAL_DATE}</div>
            <div className="flex flex-col gap-10 mt-10">{d.sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-6 flex flex-col gap-4"><h2 className="text-[22px] font-semibold tracking-tight">{s.h}</h2>{s.body.map((b, i) => <B key={i} b={b} />)}</section>))}</div>
          </article>
        </div>
      </main>
    </Shell>
  );
}
