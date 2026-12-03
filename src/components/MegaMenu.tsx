'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from './Icon';

type MenuCat = { slug: string; space: string; name: string; icon: string; blurb: string; subs: string[] };
type Suggest = { title: string; href: string; price: string; where: string };
type Recent = { q: string; space: string };
const RECENT_KEY = 'isoko_recent_searches';
const catHref = (c: MenuCat) => `/search?space=${c.space}&category=${c.slug}`;

/**
 * "Looking for" field with an Alibaba / AliExpress-style category mega menu.
 * Opens on focus: categories on the left, the hovered one's sub-categories on the right.
 * Typing turns it into suggestions: matching categories and sub-categories, then matching items (/api/suggest, ranked
 * like Best match, typos and Kinyarwanda included), then "Search for …". Empty, it shows recent searches above the categories.
 * Categories come from the database (Admin → Categories), so the menu follows admin changes.
 */
export function LookingFor({ cats, defaultQ, placeholder = 'House, car, phone, cement…' }: { cats: MenuCat[]; defaultQ?: string; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(defaultQ ?? '');
  const [active, setActive] = useState(cats[0]?.slug ?? '');
  const [mobileCat, setMobileCat] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [items, setItems] = useState<Suggest[]>([]);
  const [recent, setRecent] = useState<Recent[]>([]);
  // Recent searches live in this browser only (a convenience; nothing breaks without storage).
  useEffect(() => { try { setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 5)); } catch { /* storage off */ } }, []);
  useEffect(() => {
    const form = box.current?.closest('form');
    if (!form) return;
    const save = () => {
      const v = (form.elements.namedItem('q') as HTMLInputElement | null)?.value.trim(); if (!v) return;
      const space = (form.elements.namedItem('space') as HTMLInputElement | null)?.value ?? '';
      try { const next = [{ q: v, space }, ...(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') as Recent[]).filter((r) => r.q.toLowerCase() !== v.toLowerCase())].slice(0, 5); localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage off */ }
    };
    form.addEventListener('submit', save); return () => form.removeEventListener('submit', save);
  }, []);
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
  // Item suggestions, 200 ms after the last key.
  useEffect(() => {
    if (term.length < 2) { setItems([]); return; }
    const ctl = new AbortController();
    const space = (box.current?.closest('form')?.elements.namedItem('space') as HTMLInputElement | null)?.value ?? '';
    const t = setTimeout(() => { fetch(`/api/suggest?q=${encodeURIComponent(term)}&space=${encodeURIComponent(space)}`, { signal: ctl.signal }).then((r) => r.json()).then((d) => setItems(d.items ?? [])).catch(() => {}); }, 200);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [term]);
  const forget = () => { try { localStorage.removeItem(RECENT_KEY); } catch { /* storage off */ } setRecent([]); };
  const subHref = (c: MenuCat, s: string) => `${catHref(c)}&sub=${encodeURIComponent(s)}`;
  const go = () => setOpen(false);

  return (
    <div ref={box} className="flex-1 min-w-[120px]">
      <label className="block px-5 py-1.5 border-r border-line"><span className="block text-xs font-semibold">Looking for</span>
        <input name="q" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} autoComplete="off"
          placeholder={placeholder} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={panelId} aria-haspopup="dialog" className="w-full text-sm outline-none placeholder:text-mute bg-transparent" /></label>
      {open && cats.length > 0 && (
        <div id={panelId} role="dialog" aria-label="Browse categories" className="absolute left-0 right-0 sm:right-auto top-[calc(100%+10px)] z-40 w-auto sm:w-[min(820px,calc(100vw-40px))] bg-surface rounded-3xl border border-line shadow-pop overflow-hidden text-left">
          {term ? (
            <div className="p-3 max-h-[70vh] overflow-y-auto">
              {hits.length > 0 && items.length > 0 && <div className="px-3 pt-1 pb-1 text-xs font-semibold text-mute">CATEGORIES</div>}
              {hits.map((h) => (
                <Link key={h.href} href={h.href} onClick={go} className="flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline hover:bg-surface-muted">
                  <span className="w-10 h-10 rounded-xl bg-surface-muted grid place-items-center shrink-0"><Icon name={h.icon} size={18} /></span>
                  <span><span className="block text-body font-medium">{h.label}</span><span className="block text-xs text-mute">{h.sub}</span></span></Link>))}
              {items.length > 0 && <div className="px-3 pt-3 pb-1 text-xs font-semibold text-mute">ITEMS</div>}
              {items.map((it) => (
                <Link key={it.href} href={it.href} onClick={go} className="flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline hover:bg-surface-muted">
                  <span className="w-10 h-10 rounded-xl bg-surface-muted grid place-items-center shrink-0"><Icon name="grid" size={18} /></span>
                  <span className="min-w-0"><span className="block text-body font-medium truncate">{it.title}</span><span className="block text-xs text-mute truncate">{it.price} · {it.where}</span></span></Link>))}
              <button type="submit" onClick={go} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-surface-muted text-left">
                <span className="w-10 h-10 rounded-xl bg-ink text-white grid place-items-center shrink-0"><Icon name="search" size={18} sw={2.2} /></span>
                <span className="text-body">Search for <b>&ldquo;{q.trim()}&rdquo;</b></span></button>
            </div>
          ) : (<>
            {recent.length > 0 && mobileCat === null && <div className="px-5 pt-4 pb-3 border-b border-line">
              <div className="flex items-center justify-between gap-3 mb-2"><span className="text-xs font-semibold text-mute">RECENT SEARCHES</span><button type="button" onClick={forget} className="text-xs font-semibold underline min-h-[32px]">Clear</button></div>
              <div className="flex flex-wrap gap-2">{recent.map((r) => (
                <Link key={r.q + r.space} href={`/search?${r.space ? `space=${encodeURIComponent(r.space)}&` : ''}q=${encodeURIComponent(r.q)}`} onClick={go} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 min-h-[36px] text-sm no-underline hover:border-ink"><Icon name="clock" size={14} />{r.q}</Link>))}</div>
            </div>}
            {/* Desktop: two columns, hover to switch */}
            <div className="hidden md:grid grid-cols-[250px_1fr] max-h-[min(520px,70vh)]">
              <ul className="border-r border-line py-3 overflow-y-auto">{cats.map((c) => (
                <li key={c.slug}><Link href={catHref(c)} onClick={go} onMouseEnter={() => setActive(c.slug)} onFocus={() => setActive(c.slug)}
                  className={'flex items-center gap-3 px-5 py-2.5 text-body no-underline ' + (c.slug === cur?.slug ? 'bg-surface-muted font-semibold' : 'hover:bg-surface-muted')}>
                  <Icon name={c.icon} size={18} />{c.name}<Icon name="chevR" size={12} sw={2.4} className="ml-auto opacity-40" /></Link></li>))}</ul>
              {cur && <div className="p-6 overflow-y-auto">
                <div className="flex items-baseline justify-between gap-4"><div className="text-lg font-semibold">{cur.name}</div>
                  <Link href={catHref(cur)} onClick={go} className="text-sm font-semibold underline whitespace-nowrap">See all {cur.name.toLowerCase()}</Link></div>
                {cur.blurb && <p className="text-sm text-mute mt-1">{cur.blurb}</p>}
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 mt-5">{cur.subs.map((s) => (
                  <Link key={s} href={subHref(cur, s)} onClick={go} className="rounded-xl border border-line px-4 py-3 text-sm font-medium no-underline hover:border-ink hover:bg-surface-muted transition">{s}</Link>))}
                  {cur.subs.length === 0 && <span className="text-sm text-mute">No sub-categories yet.</span>}</div>
              </div>}
            </div>
            {/* Phone: list, then tap through to sub-categories */}
            <div className="md:hidden max-h-[70vh] overflow-y-auto py-2">
              {mobileCat === null ? cats.map((c) => (
                <button key={c.slug} type="button" onClick={() => setMobileCat(c.slug)} className="w-full flex items-center gap-3 px-5 py-3 text-body hover:bg-surface-muted text-left">
                  <Icon name={c.icon} size={18} />{c.name}<Icon name="chevR" size={12} sw={2.4} className="ml-auto opacity-40" /></button>))
                : (() => { const c = cats.find((x) => x.slug === mobileCat)!; return (<>
                  <button type="button" onClick={() => setMobileCat(null)} className="flex items-center gap-2 px-5 py-3 text-sm font-semibold"><Icon name="chevL" size={14} sw={2.4} />All categories</button>
                  <Link href={catHref(c)} onClick={go} className="block px-5 py-3 text-body font-semibold no-underline">All {c.name.toLowerCase()}</Link>
                  {c.subs.map((s) => <Link key={s} href={subHref(c, s)} onClick={go} className="block px-5 py-3 text-body no-underline hover:bg-surface-muted">{s}</Link>)}</>); })()}
            </div>
          </>)}
        </div>)}
    </div>
  );
}
