'use client';
import { useEffect, useState } from 'react';
import { Icon } from './Icon';

const span = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${mm}m` : `${mm}m`;
};

/** Live timer for an online window: "Starts in 2d 4h", "5d 3h left", or "Ended". Ticks every 30 seconds. */
export function Countdown({ from, until, className = '' }: { from?: string | null; until?: string | null; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const n = now ?? Date.parse(from ?? until ?? '') - 1; // stable first render (server and client agree), then live
  const f = from ? Date.parse(from) : null, u = until ? Date.parse(until) : null;
  let text = 'No time limit', tone = 'bg-wash text-ink';
  if (f && n < f) { text = `Starts in ${span(f - n)}`; tone = 'bg-[#E4EEFB] text-[#1D4ED8]'; }
  else if (u && n >= u) { text = 'Ended, offline'; tone = 'bg-[#EFEFEF] text-mute'; }
  else if (u) { text = `${span(u - n)} left`; tone = u - n < 864e5 ? 'bg-[#FFF1D6] text-[#5C3A00]' : 'bg-[#E3F4EA] text-[#0B5D33]'; }
  return <span suppressHydrationWarning className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tone} ${className}`}><Icon name="clock" size={12} sw={2.4} />{now === null && u ? 'Online timer' : text}</span>;
}
