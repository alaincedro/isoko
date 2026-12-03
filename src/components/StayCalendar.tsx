'use client';
import { useMemo, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Icon } from './Icon';

const add = (iso: string, n: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const monthStart = (iso: string, plus = 0) => { const d = new Date(iso.slice(0, 7) + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + plus); return d.toISOString().slice(0, 10); };
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** Day cells of one month, Monday first, with blanks before the 1st. */
function cells(first: string) {
  const dow = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const out: (string | null)[] = Array(dow).fill(null);
  for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = add(d, 1)) out.push(d);
  return out;
}

type Props = {
  today: string; horizon: string; unavailable: string[]; booked?: string[];
  /** guest: pick check-in / check-out (kept in the URL). host: pick nights to block or open. */
  mode: 'guest' | 'host';
  checkin?: string; checkout?: string; minNights?: number | null;
  /** host mode: server action receiving start, end (exclusive) and op=block|open */
  action?: (fd: FormData) => void | Promise<void>; hidden?: Record<string, string>;
};

/** Airbnb-style availability calendar: two months on wide screens, one on phones. Nights are [date, date+1). */
export function StayCalendar({ today, horizon, unavailable, booked = [], mode, checkin, checkout, minNights, action, hidden = {} }: Props) {
  const off = useMemo(() => new Set(unavailable), [unavailable]);
  const bookedSet = useMemo(() => new Set(booked), [booked]);
  const monthsFrom = (x: string, y: string) => (Number(y.slice(0, 4)) - Number(x.slice(0, 4))) * 12 + Number(y.slice(5, 7)) - Number(x.slice(5, 7));
  const [page, setPage] = useState(() => (checkin && checkin > today ? Math.max(0, monthsFrom(today, checkin)) : 0)); // open on the chosen month
  const [a, setA] = useState<string | undefined>(checkin);
  const [b, setB] = useState<string | undefined>(mode === 'guest' ? checkout : undefined);
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const [busy, start] = useTransition();
  const first = monthStart(today, page);
  const lastPage = Math.max(0, (new Date(horizon).getUTCFullYear() - new Date(today).getUTCFullYear()) * 12 + new Date(horizon).getUTCMonth() - new Date(today).getUTCMonth() - 1);

  // Guest: after choosing check-in, check-out can go up to the first unavailable night (that day itself is fine to leave on).
  const limit = useMemo(() => { if (mode !== 'guest' || !a || b) return undefined; for (let d = a; d < horizon; d = add(d, 1)) if (off.has(d)) return d; return horizon; }, [mode, a, b, off, horizon]);
  const pushDates = (ci?: string, co?: string) => {
    const q = new URLSearchParams(sp.toString());
    if (ci && co) { q.set('checkin', ci); q.set('checkout', co); } else { q.delete('checkin'); q.delete('checkout'); }
    start(() => router.replace(`${path}?${q.toString()}`, { scroll: false }));
  };

  const disabled = (d: string) => {
    if (d < today || d > horizon) return true;
    if (mode === 'host') return bookedSet.has(d);
    if (a && !b && d > a) return !!limit && d > limit; // choosing check-out
    return off.has(d);
  };
  const pick = (d: string) => {
    if (mode === 'guest') {
      if (!a || b || d <= a) { setA(d); setB(undefined); return; }
      setB(d); pushDates(a, d); return;
    }
    if (!a || b || d < a) { setA(d); setB(undefined); } else setB(d);
  };
  const lo = a, hi = b ?? a; // host selection is inclusive; guest range is [a, b]
  const inRange = (d: string) => !!lo && !!hi && d > lo && d < hi;
  const nights = mode === 'guest' && a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000) : 0;
  const hostNights = mode === 'host' && a ? Math.round((Date.parse(hi!) - Date.parse(a)) / 86_400_000) + 1 : 0;
  const status = mode === 'guest'
    ? (a && b ? `${fmt(a, { day: 'numeric', month: 'short' })} – ${fmt(b, { day: 'numeric', month: 'short', year: 'numeric' })} · ${nights} night${nights === 1 ? '' : 's'}${minNights && nights < minNights ? ` (minimum ${minNights})` : ''}` : a ? 'Now choose your check-out date' : 'Choose your check-in date')
    : (a ? `${hostNights} night${hostNights === 1 ? '' : 's'} selected: ${fmt(a, { day: 'numeric', month: 'short' })}${hostNights > 1 ? ` – ${fmt(hi!, { day: 'numeric', month: 'short' })}` : ''}` : 'Tap a night, then another to select a range');

  const Month = ({ m, className = '' }: { m: string; className?: string }) => (
    <div className={className}>
      <div className="text-center font-semibold text-body mb-3">{fmt(m, { month: 'long', year: 'numeric' })}</div>
      <div className="grid grid-cols-7 text-center text-xs text-mute font-semibold mb-1">{WEEK.map((w) => <div key={w} className="py-1">{w}</div>)}</div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells(m).map((d, i) => {
          if (!d) return <div key={'b' + i} />;
          const dis = disabled(d), isOff = off.has(d), isBooked = bookedSet.has(d);
          const end = d === a || d === (mode === 'guest' ? b : hi);
          const mid = inRange(d);
          return (
            <div key={d} className={'relative h-11 ' + (mid ? 'bg-surface-muted' : '') + (end && lo !== hi && d === lo ? ' bg-gradient-to-r from-transparent from-50% to-surface-muted to-50%' : '') + (end && lo !== hi && d === hi ? ' bg-gradient-to-l from-transparent from-50% to-surface-muted to-50%' : '')}>
              <button type="button" disabled={dis} onClick={() => pick(d)} aria-pressed={end}
                aria-label={`${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}${isBooked ? ', booked' : isOff ? (mode === 'host' ? ', blocked' : ', unavailable') : ''}`}
                className={'mx-auto w-11 h-11 rounded-full text-sm font-medium flex items-center justify-center transition-colors '
                  + (end ? 'bg-ink text-white ' : dis ? 'text-mute ' : 'hover:border hover:border-ink ')
                  + (!end && isOff && mode === 'guest' && dis ? 'line-through ' : '')
                  + (!end && mode === 'host' && isBooked ? 'bg-ink/80 text-white ' : '')
                  + (!end && mode === 'host' && isOff && !isBooked ? 'bg-[repeating-linear-gradient(135deg,#EBEBEB_0_4px,#fff_4px_8px)] text-mute line-through ' : '')}>
                {Number(d.slice(8))}</button>
            </div>);
        })}
      </div>
    </div>);

  return (
    <div className={busy ? 'opacity-70 transition-opacity' : ''}>
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="text-sm text-ink-soft min-h-[20px]" aria-live="polite">{status}</div>
        <div className="flex gap-1 shrink-0">
          <button type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} aria-label="Previous month" className="w-11 h-11 rounded-full grid place-items-center hover:bg-surface-muted disabled:opacity-30"><Icon name="chevL" size={16} sw={2.4} /></button>
          <button type="button" onClick={() => setPage((p) => Math.min(lastPage, p + 1))} disabled={page >= lastPage} aria-label="Next month" className="w-11 h-11 rounded-full grid place-items-center hover:bg-surface-muted disabled:opacity-30"><Icon name="chevR" size={16} sw={2.4} /></button>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-8">
        <Month m={first} />
        <Month m={monthStart(today, page + 1)} className="hidden md:block" />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-xs text-mute">
        {mode === 'host' ? (<>
          <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full border border-line" />Open</span>
          <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-[repeating-linear-gradient(135deg,#EBEBEB_0_3px,#fff_3px_6px)] border border-line" />Blocked by you</span>
          <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-ink/80" />Booked</span>
        </>) : <span className="flex items-center gap-2"><span className="line-through text-mute text-sm">14</span>Unavailable</span>}
        {(a || b) && <button type="button" onClick={() => { setA(undefined); setB(undefined); if (mode === 'guest') pushDates(); }} className="ml-auto font-semibold underline text-ink text-sm min-h-[44px]">Clear dates</button>}
      </div>
      {mode === 'host' && a && action && (
        <form action={action} className="mt-4 flex flex-wrap gap-3 items-center border-t border-line pt-4">
          {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <input type="hidden" name="start" value={a} /><input type="hidden" name="end" value={add(hi!, 1)} />
          <button name="op" value="block" className="btn btn-dark !min-h-[44px]">Block {hostNights} night{hostNights === 1 ? '' : 's'}</button>
          <button name="op" value="open" className="btn btn-soft !min-h-[44px]">Open {hostNights === 1 ? 'it' : 'them'}</button>
        </form>)}
    </div>
  );
}
