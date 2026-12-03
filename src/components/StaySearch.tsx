'use client';
import { useState } from 'react';
import { Icon } from './Icon';

const plusDays = (iso: string, n: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/**
 * Stays search, Airbnb-style: Where · Check in · Check out · Guests. Where offers the destinations (?dest=) first, then
 * the other districts (?district=; a destination that is one district, like Musanze, isn't listed twice). Dates and guests go into the URL (?checkin, ?checkout, ?guests) and filter availability.
 * Phone: a stacked card. Wider screens: one pill.
 */
export function StaySearch({ districts, dests, today, maxGuests, init, keep }: {
  districts: readonly string[]; dests: { key: string; label: string }[]; today: string; maxGuests: number;
  init: { district?: string; dest?: string; checkin?: string; checkout?: string; guests?: string }; keep: Record<string, string>;
}) {
  const [inD, setIn] = useState(init.checkin ?? '');
  const [outD, setOut] = useState(init.checkout ?? '');
  // A district that is also a destination (Musanze, Rubavu, Karongi) is shown once, as the destination.
  const same = dests.find((x) => x.label === init.district);
  const [where, setWhere] = useState(init.dest ? '@' + init.dest : same ? '@' + same.key : init.district ?? '');
  const seg = 'block min-w-0 px-5 sm:px-6 py-2.5 rounded-2xl sm:rounded-full hover:bg-surface-muted focus-within:bg-surface-muted transition-colors cursor-pointer';
  const lbl = 'block text-xs font-semibold';
  const ctl = 'w-full bg-transparent outline-none text-sm text-mute appearance-none';
  return (
    <form action="/search" role="search" aria-label="Search stays" className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:items-center gap-1 sm:gap-0 rounded-3xl sm:rounded-full border border-line shadow-pill bg-surface p-2 max-w-[860px] [&_input:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-ink [&_select:focus-visible]:outline [&_select:focus-visible]:outline-2 [&_select:focus-visible]:outline-ink">
      {Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {where.startsWith('@') ? <input type="hidden" name="dest" value={where.slice(1)} /> : where && <input type="hidden" name="district" value={where} />}
      <label className={seg + ' col-span-2 sm:flex-[1.4] sm:min-w-[200px]'}><span className={lbl}>Where</span>
        <select value={where} onChange={(e) => setWhere(e.target.value)} className={ctl}><option value="">Anywhere in Rwanda</option>
          <optgroup label="Destinations">{dests.map((d) => <option key={d.key} value={'@' + d.key}>{d.label}</option>)}</optgroup>
          <optgroup label="Districts">{districts.filter((d) => !dests.some((x) => x.label === d)).map((d) => <option key={d}>{d}</option>)}</optgroup></select></label>
      <span aria-hidden className="hidden sm:block w-px h-8 bg-line" />
      <label className={seg + ' sm:flex-1'}><span className={lbl}>Check in</span>
        <input type="date" name="checkin" min={today} value={inD} onChange={(e) => { const v = e.target.value; setIn(v); if (v && (!outD || outD <= v)) setOut(plusDays(v, 1)); }} className={ctl} aria-label="Check-in date" /></label>
      <span aria-hidden className="hidden sm:block w-px h-8 bg-line" />
      <label className={seg + ' sm:flex-1'}><span className={lbl}>Check out</span>
        <input type="date" name="checkout" min={inD ? plusDays(inD, 1) : plusDays(today, 1)} value={outD} onChange={(e) => setOut(e.target.value)} className={ctl} aria-label="Check-out date" /></label>
      <span aria-hidden className="hidden sm:block w-px h-8 bg-line" />
      <label className={seg + ' col-span-2 sm:flex-1 sm:min-w-[130px]'}><span className={lbl}>Who</span>
        <select name="guests" defaultValue={init.guests ?? ''} className={ctl}><option value="">Add guests</option>{Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} guest{n === 1 ? '' : 's'}</option>)}</select></label>
      <button aria-label="Search stays" className="col-span-2 sm:col-auto h-12 sm:h-12 sm:w-12 lg:w-auto lg:px-5 rounded-full bg-primary text-primary-fg font-semibold flex items-center justify-center gap-2 shrink-0 sm:ml-1">
        <Icon name="search" size={18} sw={2.4} /><span className="sm:hidden lg:inline">Search</span></button>
    </form>
  );
}
