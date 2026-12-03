'use client';
import { useEffect, useState } from 'react';
import { Icon } from './Icon';

const span = (ms: number, secs = false) => {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${mm}m` : secs ? `${mm}m ${String(s % 60).padStart(2, '0')}s` : `${mm}m`;
};

/**
 * Live timer. Pill (default): an online window, "Starts in 2d 4h", "5d 3h left", or "Ended". Ticks every 30 seconds.
 * `variant="text"`: plain text for auction cards and bid boxes ("2d 4h left", red under 24 hours, seconds in the last hour).
 * `now`: the server's clock, so the first render already shows the right time (then it goes live).
 */
export function Countdown({ from, until, className = '', variant = 'pill', now: serverNow, endedText }: { from?: string | null; until?: string | null; className?: string; variant?: 'pill' | 'text'; now?: number; endedText?: string }) {
  const [now, setNow] = useState<number | null>(null);
  const u = until ? Date.parse(until) : null;
  const fast = variant === 'text' && !!u && u - (now ?? serverNow ?? 0) < 3.6e6;
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), fast ? 1000 : 30_000); return () => clearInterval(t); }, [fast]);
  const n = now ?? serverNow ?? Date.parse(from ?? until ?? '') - 1; // stable first render (server and client agree), then live
  const f = from ? Date.parse(from) : null;
  if (variant === 'text') {
    const left = u ? u - n : 0;
    const ended = !u || left <= 0;
    const tone = ended ? 'text-mute' : left < 864e5 ? 'text-danger' : '';
    return <span suppressHydrationWarning className={`whitespace-nowrap ${tone} ${className}`}>{ended ? endedText ?? 'Ended' : `${span(left, left < 3.6e6)} left`}</span>;
  }
  let text = 'No time limit', tone = 'bg-surface-muted text-ink';
  if (f && n < f) { text = `Starts in ${span(f - n)}`; tone = 'bg-info-soft text-info'; }
  else if (u && n >= u) { text = endedText ?? 'Ended, offline'; tone = 'bg-surface-sunken text-mute'; }
  else if (u) { text = `${span(u - n)} left`; tone = u - n < 864e5 ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'; }
  return <span suppressHydrationWarning className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tone} ${className}`}><Icon name="clock" size={12} sw={2.4} />{now === null && u && serverNow == null ? 'Online timer' : text}</span>;
}
