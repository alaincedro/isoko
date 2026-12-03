'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

/** Compare up to four items side by side (Alibaba, Amazon). The list lives on this device only. */
const KEY = 'isoko_compare', MAX = 4;
const read = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.slice(0, MAX) : []; } catch { return []; } };

export function CompareButton({ item }: { item: string }) {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => setList(read()), []);
  const on = list.includes(item);
  const toggle = () => {
    const next = on ? list.filter((x) => x !== item) : [...list.filter((x) => x !== item), item].slice(-MAX);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
    setList(next);
  };
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={toggle} aria-pressed={on} className={'inline-flex items-center gap-1.5 text-sm font-semibold rounded-full px-3 min-h-[36px] border transition-colors ' + (on ? 'bg-ink text-white border-ink' : 'border-line hover:border-ink')}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d={on ? 'M5 12l5 5L20 7' : 'M12 5v14M5 12h14'} /></svg>Compare</button>
      {list.length > 1 && <Link href={`/compare?items=${encodeURIComponent(list.join(','))}`} className="text-sm font-semibold underline whitespace-nowrap">View {list.length}</Link>}
    </span>
  );
}
