import Link from 'next/link';
import type { Metadata } from 'next';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { DESTINATIONS, SPACES } from '@/lib/config';
import { clientCats, loadCatalog } from '@/lib/catalog';
import { stayTypes } from '@/lib/doors';

export const metadata: Metadata = { title: 'All categories · IsokoX' };
export const dynamic = 'force-dynamic';

/** Both doors on one page (Alibaba's and eBay's "All categories"): Market's categories and sub-categories, Stays' types and destinations. */
export default async function Categories() {
  await loadCatalog();
  const cats = clientCats();
  const href = (space: string, cat: string, sub?: string) => `/search?space=${space}&category=${cat}${sub ? `&sub=${encodeURIComponent(sub)}` : ''}`;
  return (
    <Shell>
      <main className="max-w-[1440px] mx-auto px-4 md:px-10 pt-8 md:pt-12">
        <h1 className="page-title">All categories</h1>
        <p className="text-body md:text-subhead text-mute mt-1">Everything on IsokoX, in one place.</p>
        <nav aria-label="Market and Stays" className="flex gap-2 mt-6 overflow-x-auto [scrollbar-width:none]">{SPACES.map((s) => <a key={s.key} href={`#${s.key}`} className="shrink-0 inline-flex items-center gap-2 border border-line rounded-full px-4 min-h-[44px] text-body font-medium no-underline hover:border-ink"><Icon name={s.icon} size={18} />{s.label}</a>)}</nav>
        {SPACES.map((s) => { const list = cats.filter((c) => c.space === s.key); return list.length > 0 && (
          <section key={s.key} id={s.key} className="pt-12 scroll-mt-28">
            <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3 mb-6">
              <h2 className="text-heading md:text-[26px] font-bold flex items-center gap-2.5"><Icon name={s.icon} size={24} className="text-primary-deep" />{s.label}</h2>
              <Link href={s.href} className="text-sm font-semibold underline whitespace-nowrap">Go to {s.label}</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-8">
              {list.map((c) => (
                <div key={c.slug}>
                  <Link href={href(s.key, c.slug)} className="flex items-center gap-3 no-underline group">
                    <span className="w-11 h-11 rounded-xl bg-surface-muted grid place-items-center shrink-0 group-hover:bg-primary-soft group-hover:text-primary-deep transition-colors"><Icon name={c.icon} size={22} /></span>
                    <span className="min-w-0"><span className="block font-semibold group-hover:underline">{c.name}</span><span className="block text-small text-mute line-clamp-1">{c.blurb}</span></span>
                  </Link>
                  {c.subs.length > 0 && <ul className="mt-3 ml-14 flex flex-col gap-1.5">{c.subs.map((sub) => <li key={sub}><Link href={href(s.key, c.slug, sub)} className="text-[14px] text-ink/75 hover:text-ink no-underline hover:underline">{sub}</Link></li>)}</ul>}
                </div>))}
              {s.key === 'stays' && stayTypes().filter((t) => !list.some((c) => c.slug === t.slug)).map((t) => (
                <Link key={t.href} href={t.href} className="flex items-center gap-3 no-underline group self-start">
                  <span className="w-11 h-11 rounded-xl bg-surface-muted grid place-items-center shrink-0 group-hover:bg-primary-soft group-hover:text-primary-deep transition-colors"><Icon name={t.icon} size={22} /></span>
                  <span className="min-w-0"><span className="block font-semibold group-hover:underline">{t.label}</span><span className="block text-small text-mute line-clamp-1">{t.blurb}</span></span>
                </Link>))}
            </div>
            {s.key === 'stays' && <div className="mt-8"><h3 className="eyebrow mb-3">Destinations</h3>
              <ul className="flex flex-wrap gap-2">{DESTINATIONS.map((d) => <li key={d.key}><Link href={`/search?space=stays&dest=${d.key}`} className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 min-h-[44px] text-body font-medium no-underline hover:border-ink"><Icon name="pin" size={16} />{d.label}</Link></li>)}</ul></div>}
          </section>); })}
      </main>
    </Shell>
  );
}
