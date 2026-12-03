'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Icon } from './Icon';

type Cat = { slug: string; space: string; name: string; icon: string; subs: string[] };
type Space = { key: string; label: string; icon: string; blurb: string };

/**
 * "All categories" mega menu (Alibaba, eBay): spaces down the left, the hovered space's categories and sub-categories
 * on the right. Opens on hover or click, closes on Escape, outside click and navigation. The full page stays at /categories.
 */
export function CategoryMenu({ spaces, cats, initial }: { spaces: Space[]; cats: Cat[]; initial: string }) {
  const [open, setOpen] = useState(false);
  const [space, setSpace] = useState(initial);
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const byHover = useRef(false); // opened by hovering: a click then keeps it open instead of closing it
  const path = usePathname(), sp = useSearchParams();
  useEffect(() => setOpen(false), [path, sp]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  const hover = (v: boolean) => { clearTimeout(timer.current); timer.current = setTimeout(() => { byHover.current = v; setOpen(v); }, v ? 120 : 200); };
  const list = cats.filter((c) => c.space === space);
  const href = (c: Cat, sub?: string) => `/search?space=${c.space}&category=${c.slug}${sub ? `&sub=${encodeURIComponent(sub)}` : ''}`;
  return (
    <div ref={root} onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)}>
      <button type="button" aria-expanded={open} aria-controls="cat-menu" onClick={() => { clearTimeout(timer.current); const next = open && byHover.current ? true : !open; byHover.current = false; setOpen(next); }}
        className={'flex items-center gap-1.5 px-3 min-h-[40px] rounded-full no-underline whitespace-nowrap transition-colors ' + (open ? 'bg-ink text-white' : 'text-mute hover:text-ink hover:bg-wash')}>
        <Icon name="grid" size={16} />All categories<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className={'transition-transform ' + (open ? 'rotate-180' : '')}><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      {open && (
        <div id="cat-menu" className="absolute left-10 right-10 top-full z-50 mt-1 bg-white rounded-2xl border border-line shadow-[0_2px_4px_rgba(18,18,20,.04),0_24px_56px_-12px_rgba(18,18,20,.22)] overflow-hidden flex max-h-[min(560px,calc(100dvh-160px))]">
          <nav aria-label="Spaces" className="w-[240px] shrink-0 bg-wash p-2 flex flex-col gap-0.5">
            {spaces.map((s) => { const on = s.key === space; return (
              <Link key={s.key} href={`/search?space=${s.key}`} onMouseEnter={() => setSpace(s.key)} onFocus={() => setSpace(s.key)} aria-current={on ? 'true' : undefined}
                className={'flex items-center gap-3 px-3 py-3 rounded-xl no-underline transition-colors ' + (on ? 'bg-white shadow-pill text-ink' : 'text-ink/80 hover:bg-white/60')}>
                <Icon name={s.icon} size={20} className={on ? 'text-brand-dark' : ''} />
                <span className="min-w-0 flex-1"><span className="block font-semibold text-[15px]">{s.label}</span><span className="block text-xs text-mute line-clamp-1">{s.blurb}</span></span>
                <svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className={on ? 'text-ink' : 'text-transparent'}><path d="M2 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </Link>); })}
            <Link href="/categories" className="mt-auto flex items-center gap-2 px-3 py-3 text-sm font-semibold underline">See all categories</Link>
          </nav>
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-7">
              {list.map((c) => (
                <div key={c.slug} className="min-w-0">
                  <Link href={href(c)} className="flex items-center gap-2.5 no-underline group">
                    <span className="w-9 h-9 rounded-lg bg-wash grid place-items-center shrink-0 group-hover:bg-brand-soft group-hover:text-brand-dark transition-colors"><Icon name={c.icon} size={18} /></span>
                    <span className="font-semibold text-[15px] group-hover:underline truncate">{c.name}</span>
                  </Link>
                  {c.subs.length > 0 && <ul className="mt-2 ml-[46px] flex flex-col gap-1">{c.subs.slice(0, 6).map((s) => <li key={s}><Link href={href(c, s)} className="text-[14px] text-ink/70 hover:text-ink no-underline hover:underline">{s}</Link></li>)}
                    {c.subs.length > 6 && <li><Link href={href(c)} className="text-[14px] font-semibold underline">All {c.name}</Link></li>}</ul>}
                </div>))}
            </div>
          </div>
        </div>)}
    </div>
  );
}
