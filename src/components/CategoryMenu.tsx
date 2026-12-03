'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Icon } from './Icon';

type Cat = { slug: string; name: string; icon: string; subs: string[] };
type Door = { key: string; label: string; icon: string; href: string };
export type StaysMenu = { provinces: { name: string; districts: string[] }[]; types: { label: string; icon: string; href: string }[] };

/**
 * The two doors, Market and Stays, as one segmented control (Trade Me's section bar, Airbnb's tabs). Each tab goes to
 * its landing page; hovering it (or its arrow button, for keyboard and touch) opens its mega menu: Market shows the
 * categories and sub-categories, Stays shows all 30 districts by province, and the types. Closes on Escape, outside click and navigation.
 */
export function DoorTabs({ doors, active, market, stays, extras = [], menus = true, className = '' }: { doors: Door[]; active?: string; market: Cat[]; stays: StaysMenu; extras?: { href: string; label: string; icon: string }[]; menus?: boolean; className?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const path = usePathname(), sp = useSearchParams();
  useEffect(() => setOpen(null), [path, sp]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  const hover = (k: string | null) => { if (!menus) return; clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(k), k ? 150 : 200); };
  const catHref = (c: Cat, sub?: string) => `/search?space=market&category=${c.slug}${sub ? `&sub=${encodeURIComponent(sub)}` : ''}`;
  return (
    <div ref={root} onMouseLeave={() => hover(null)} className={className}>
      <nav aria-label="Market and Stays" className="flex bg-surface-muted rounded-full p-1 w-full md:w-auto">
        {doors.map((d) => { const on = d.key === active; return (
          <div key={d.key} onMouseEnter={() => hover(d.key)} className={'flex-1 md:flex-none flex items-center rounded-full transition-all ' + (on ? 'bg-surface shadow-pill' : '')}>
            <Link href={d.href} aria-current={on ? 'page' : undefined}
              className={'flex-1 flex items-center justify-center gap-2 min-h-[40px] pl-4 md:pl-5 rounded-full no-underline text-body whitespace-nowrap ' + (menus ? 'pr-1 ' : 'pr-4 md:pr-5 ') + (on ? 'text-ink font-semibold' : 'text-mute font-medium hover:text-ink')}>
              <Icon name={d.icon} size={18} sw={on ? 2 : 1.7} />{d.label}</Link>
            {menus && <button type="button" aria-expanded={open === d.key} aria-controls={`door-menu-${d.key}`} aria-label={`${d.label} menu`} onClick={() => { clearTimeout(timer.current); setOpen(open === d.key ? null : d.key); }}
              className={'w-8 h-10 mr-1 grid place-items-center rounded-full ' + (on ? 'text-ink' : 'text-mute hover:text-ink')}>
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className={'transition-transform ' + (open === d.key ? 'rotate-180' : '')}><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg></button>}
          </div>); })}
      </nav>
      {menus && open === 'market' && (
        <div id="door-menu-market" onMouseEnter={() => hover('market')} className="absolute left-10 right-10 top-full z-50 mt-1 bg-surface rounded-3xl border border-line shadow-pop overflow-y-auto max-h-[min(600px,calc(100dvh-160px))] p-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-7">
            {market.map((c) => (
              <div key={c.slug} className="min-w-0">
                <Link href={catHref(c)} className="flex items-center gap-2.5 no-underline group">
                  <span className="w-9 h-9 rounded-lg bg-surface-muted grid place-items-center shrink-0 group-hover:bg-primary-soft group-hover:text-primary-deep transition-colors"><Icon name={c.icon} size={18} /></span>
                  <span className="font-semibold text-body group-hover:underline truncate">{c.name}</span>
                </Link>
                {c.subs.length > 0 && <ul className="mt-2 ml-[46px] flex flex-col gap-1">{c.subs.slice(0, 5).map((s) => <li key={s}><Link href={catHref(c, s)} className="text-[14px] text-ink-soft hover:text-ink no-underline hover:underline">{s}</Link></li>)}
                  {c.subs.length > 5 && <li><Link href={catHref(c)} className="text-[14px] font-semibold underline">All {c.name}</Link></li>}</ul>}
              </div>))}
          </div>
          <div className="mt-6 pt-4 border-t border-line flex flex-wrap items-center gap-x-6 gap-y-2">
            {extras.map((x) => <Link key={x.href} href={x.href} className="flex items-center gap-1.5 text-sm font-semibold no-underline hover:underline min-h-[40px]"><Icon name={x.icon} size={16} />{x.label}</Link>)}
            <Link href="/categories" className="sm:ml-auto text-sm font-semibold underline min-h-[40px] flex items-center">See all categories</Link></div>
        </div>)}
      {menus && open === 'stays' && (
        <div id="door-menu-stays" onMouseEnter={() => hover('stays')} className="absolute left-10 right-10 top-full z-50 mt-1 bg-surface rounded-3xl border border-line shadow-pop overflow-y-auto max-h-[min(600px,calc(100dvh-160px))] p-6 grid lg:grid-cols-[3fr_1fr] gap-8">
          <div>
            <h2 className="eyebrow mb-3">Districts</h2>
            <div className="grid grid-cols-3 xl:grid-cols-5 gap-x-6 gap-y-5">{stays.provinces.map((p) => (
              <div key={p.name} className="min-w-0"><h3 className="text-small font-semibold text-ink mb-1.5">{p.name}</h3>
                <ul className="flex flex-col gap-0.5">{p.districts.map((d) => <li key={d}><Link href={`/search?space=stays&district=${encodeURIComponent(d)}`} className="block py-1 text-[14px] text-ink-soft hover:text-ink no-underline hover:underline">{d}</Link></li>)}</ul></div>))}</div>
          </div>
          <div>
            <h2 className="eyebrow mb-3">Types</h2>
            <ul className="flex flex-col gap-1">{stays.types.map((t) => (
              <li key={t.href}><Link href={t.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline hover:bg-surface-muted">
                <span className="w-10 h-10 rounded-xl bg-surface-muted grid place-items-center shrink-0"><Icon name={t.icon} size={18} /></span><span className="font-semibold text-body">{t.label}</span></Link></li>))}</ul>
          </div>
        </div>)}
    </div>
  );
}
