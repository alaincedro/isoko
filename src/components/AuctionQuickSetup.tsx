'use client';
import { useState } from 'react';
import { AUCTION, AUCTION_PRESETS, suggestTerms } from '@/lib/config';

type Filled = ReturnType<typeof suggestTerms>;
const num = (v: string) => Number(v.replace(/\D/g, '')) || 0;
const fmt = (n: number | null) => (n ? n.toLocaleString('en-US') : '');

/**
 * "What is it worth?" + three presets that fill the starting bid, reserve, Buy It Now and duration in one tap.
 * Controlled forms pass `onApply`; plain server-rendered forms pass the input `ids` to fill.
 */
export function AuctionQuickSetup({ onApply, ids, worth: initial }: { onApply?: (t: Filled) => void; ids?: { start: string; reserve: string; buyNow: string; days: string }; worth?: number | null }) {
  const [worth, setWorth] = useState(fmt(initial ?? null));
  const [picked, setPicked] = useState<string | null>(null);
  const w = num(worth);
  function apply(key: (typeof AUCTION_PRESETS)[number]['key']) {
    const t = suggestTerms(w, key);
    setPicked(key);
    if (onApply) return onApply(t);
    if (!ids) return;
    const put = (id: string, v: string) => { const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null; if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    put(ids.start, fmt(t.start)); put(ids.reserve, fmt(t.reserve)); put(ids.buyNow, fmt(t.buyNow)); put(ids.days, String(t.days));
  }
  return (
    <div className="sm:col-span-2 rounded-2xl bg-primary-soft/60 border border-primary/20 p-4 md:p-5 flex flex-col gap-3">
      <div>
        <label htmlFor="aq-worth" className="block font-semibold">Quick setup: roughly what is it worth?</label>
        <p className="text-sm text-ink-soft mt-0.5">We fill in the starting bid, reserve and Buy It Now for you. You can change anything after.</p>
      </div>
      <div className="flex items-center gap-2 max-w-[320px]"><span className="text-sm font-semibold">RWF</span>
        <input id="aq-worth" inputMode="numeric" value={worth} onChange={(e) => { setWorth(fmt(num(e.target.value))); setPicked(null); }} placeholder="e.g. 500,000" className="field !min-h-[48px] bg-surface" /></div>
      {w >= 1000 && <div role="group" aria-label="Auction style" className="grid sm:grid-cols-3 gap-2">{AUCTION_PRESETS.map((p) => {
        const t = suggestTerms(w, p.key);
        return (
          <button key={p.key} type="button" onClick={() => apply(p.key)} aria-pressed={picked === p.key}
            className={'text-left rounded-xl border bg-surface p-3 min-h-[44px] transition ' + (picked === p.key ? 'border-2 border-ink' : 'border-line hover:border-ink')}>
            <span className="block font-semibold text-body">{p.label}{p.key === 'balanced' && <span className="ml-1.5 chip chip-primary align-middle">Recommended</span>}</span>
            <span className="block text-xs text-mute mt-0.5">{p.hint}</span>
            <span className="block text-xs mt-1.5">Starts at <b>RWF {fmt(t.start)}</b>{t.reserve ? <> · reserve RWF {fmt(t.reserve)}</> : ''}{t.buyNow ? <> · Buy It Now RWF {fmt(t.buyNow)}</> : ''}</span>
          </button>); })}</div>}
      {picked && <p role="status" className="text-sm text-success font-medium">Filled in below. Runs {AUCTION.defaultDays} days; change it if you like.</p>}
    </div>
  );
}
