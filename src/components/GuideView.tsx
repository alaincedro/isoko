import Link from 'next/link';
import { Icon } from './Icon';
import type { Section } from '@/content/guide';

/** Manual layout: a contents list (sticky on wide screens), then sections of short topics with optional "Open" links. */
export function GuideView({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  return (
    <div className="max-w-[1180px] mx-auto px-4 md:px-10 pt-8 pb-16">
      <h1 className="text-[34px] md:text-[44px] font-bold tracking-tight leading-[1.1]">{title}</h1>
      <p className="text-subhead text-ink-soft mt-3 max-w-[680px] leading-relaxed">{intro}</p>
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-10 mt-10 items-start">
        <nav aria-label="Contents" className="lg:sticky lg:top-6 min-w-0">
          <div className="text-xs font-semibold text-mute mb-2">CONTENTS</div>
          <ol className="flex lg:flex-col gap-1 overflow-x-auto -mx-4 px-4 lg:mx-0 lg:px-0 pb-2">{sections.map((s) => (
            <li key={s.id} className="shrink-0"><a href={`#${s.id}`} className="flex items-center gap-2.5 rounded-xl px-3 min-h-[44px] text-body no-underline hover:bg-surface-muted whitespace-nowrap lg:whitespace-normal lg:py-2"><Icon name={s.icon} size={18} className="shrink-0" />{s.title}</a></li>))}</ol>
        </nav>
        <div className="flex flex-col gap-12 min-w-0">{sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`h-${s.id}`} className="scroll-mt-6">
            <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl bg-primary-soft text-primary-deep grid place-items-center shrink-0"><Icon name={s.icon} size={20} sw={2} /></span>
              <div><h2 id={`h-${s.id}`} className="text-2xl font-semibold tracking-tight">{s.title}</h2><div className="text-sm text-mute">For {s.for.toLowerCase()}</div></div></div>
            <dl className="mt-4 border-t border-line">{s.topics.map(([h, t, href]) => (
              <div key={h} className="py-4 border-b border-line grid md:grid-cols-[220px_1fr] gap-1 md:gap-6">
                <dt className="font-semibold">{h}</dt>
                <dd className="text-body text-ink-soft leading-relaxed">{t}{href && <> <Link href={href} className="font-semibold text-ink underline whitespace-nowrap">Open</Link></>}</dd>
              </div>))}</dl>
          </section>))}</div>
      </div>
    </div>
  );
}
