'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from './Icon';

type MenuCat = { slug: string; space: string; name: string; icon: string; blurb: string; subs: string[] };
const catHref = (c: MenuCat) => `/search?space=${c.space}&category=${c.slug}`;

/**
 * "Looking for" field with an Alibaba / AliExpress-style category mega menu.
 * Opens on focus: categories on the left, the hovered one's sub-categories on the right.
 * Typing turns it into suggestions (matching categories and sub-categories) plus "Search for …".
 * Categories come from the database (Admin → Categories), so the menu follows admin changes.
 */
export function LookingFor({ cats, defaultQ, placeholder = 'House, car, phone, cement…' }: { cats: MenuCat[]; defaultQ?: string; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(defaultQ ?? '');
  const [active, setActive] = useState(cats[0]?.slug ?? '');
  const [mobileCat, setMobileCat] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const panelId = useId();
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  const cur = cats.find((c) => c.slug === active) ?? cats[0];
  const term = q.trim().toLowerCase();
  const hits = useMemo(() => !term ? [] : cats.flatMap((c) => [
    ...(c.name.toLowerCase().includes(term) ? [{ href: catHref(c), label: c.name, sub: 'Category', icon: c.icon }] : []),
    ...c.subs.filter((s) => s.toLowerCase().includes(term)).map((s) => ({ href: `${catHref(c)}&sub=${encodeURIComponent(s)}`, label: s, sub: `in ${c.name}`, icon: c.icon })),
  ]).slice(0, 8), [term, cats]);
  const subHref = (c: MenuCat, s: string) => `${catHref(c)}&sub=${encodeURIComponent(s)}`;
  const go = () => setOpen(false);

  return (
    <div ref={box} className="flex-1 min-w-[120px]">
      <label className="block px-5 py-1.5 border-r border-line"><span className="block text-xs font-semibold">Looking for</span>
        <input name="q" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} autoComplete="off"
          placeholder={placeholder} aria-expanded={open} aria-controls={panelId} aria-haspopup="dialog" className="w-full text-sm outline-none placeholder:text-mute bg-transparent" /></label>
      {open && cats.length > 0 && (
        <div id={panelId} role="dialog" aria-label="Browse categories" className="absolute left-0 right-0 sm:right-auto top-[calc(100%+10px)] z-40 w-auto sm:w-[min(820px,calc(100vw-40px))] bg-white rounded-3xl border border-line shadow-[0_8px_28px_rgba(0,0,0,.16)] overflow-hidden text-left">
          {term ? (
            <div className="p-3 max-h-[70vh] overflow-y-auto">
              {hits.map((h) => (
                <Link key={h.href} href={h.href} onClick={go} className="flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline hover:bg-wash">
                  <span className="w-10 h-10 rounded-xl bg-wash grid place-items-center shrink-0"><Icon name={h.icon} size={18} /></span>
                  <span><span className="block text-[15px] font-medium">{h.label}</span><span className="block text-xs text-mute">{h.sub}</span></span></Link>))}
              <button type="submit" onClick={go} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-wash text-left">
                <span className="w-10 h-10 rounded-xl bg-ink grid place-items-center shrink-0"><Icon name="search" size={18} stroke="#fff" sw={2.2} /></span>
                <span className="text-[15px]">Search for <b>&ldquo;{q.trim()}&rdquo;</b></span></button>
            </div>
          ) : (<>
            {/* Desktop: two columns, hover to switch */}
            <div className="hidden md:grid grid-cols-[250px_1fr] max-h-[min(520px,70vh)]">
              <ul className="border-r border-line py-3 overflow-y-auto">{cats.map((c) => (
                <li key={c.slug}><Link href={catHref(c)} onClick={go} onMouseEnter={() => setActive(c.slug)} onFocus={() => setActive(c.slug)}
                  className={'flex items-center gap-3 px-5 py-2.5 text-[15px] no-underline ' + (c.slug === cur?.slug ? 'bg-wash font-semibold' : 'hover:bg-wash')}>
                  <Icon name={c.icon} size={18} />{c.name}<Icon name="chevR" size={12} sw={2.4} className="ml-auto opacity-40" /></Link></li>))}</ul>
              {cur && <div className="p-6 overflow-y-auto">
                <div className="flex items-baseline justify-between gap-4"><div className="text-lg font-semibold">{cur.name}</div>
                  <Link href={catHref(cur)} onClick={go} className="text-sm font-semibold underline whitespace-nowrap">See all {cur.name.toLowerCase()}</Link></div>
                {cur.blurb && <p className="text-sm text-mute mt-1">{cur.blurb}</p>}
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 mt-5">{cur.subs.map((s) => (
                  <Link key={s} href={subHref(cur, s)} onClick={go} className="rounded-xl border border-line px-4 py-3 text-sm font-medium no-underline hover:border-ink hover:bg-wash transition">{s}</Link>))}
                  {cur.subs.length === 0 && <span className="text-sm text-mute">No sub-categories yet.</span>}</div>
              </div>}
            </div>
            {/* Phone: list, then tap through to sub-categories */}
            <div className="md:hidden max-h-[70vh] overflow-y-auto py-2">
              {mobileCat === null ? cats.map((c) => (
                <button key={c.slug} type="button" onClick={() => setMobileCat(c.slug)} className="w-full flex items-center gap-3 px-5 py-3 text-[15px] hover:bg-wash text-left">
                  <Icon name={c.icon} size={18} />{c.name}<Icon name="chevR" size={12} sw={2.4} className="ml-auto opacity-40" /></button>))
                : (() => { const c = cats.find((x) => x.slug === mobileCat)!; return (<>
                  <button type="button" onClick={() => setMobileCat(null)} className="flex items-center gap-2 px-5 py-3 text-sm font-semibold"><Icon name="chevL" size={14} sw={2.4} />All categories</button>
                  <Link href={catHref(c)} onClick={go} className="block px-5 py-3 text-[15px] font-semibold no-underline">All {c.name.toLowerCase()}</Link>
                  {c.subs.map((s) => <Link key={s} href={subHref(c, s)} onClick={go} className="block px-5 py-3 text-[15px] no-underline hover:bg-wash">{s}</Link>)}</>); })()}
            </div>
          </>)}
        </div>)}
    </div>
  );
}
