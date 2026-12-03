'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

/** Horizontal row with snap scrolling; arrow buttons on pointer devices (Airbnb-style section rows, 12px between cards). */
export function Carousel({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = () => { const el = ref.current; if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 }); };
  useEffect(() => { update(); const el = ref.current; el?.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update); return () => { el?.removeEventListener('scroll', update); window.removeEventListener('resize', update); }; }, []);
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.9, behavior: 'smooth' });
  const btn = 'w-8 h-8 rounded-full border border-line bg-surface grid place-items-center disabled:opacity-30 disabled:cursor-not-allowed hover:shadow-card transition';
  return (
    <div className="relative">
      <div className="hidden md:flex gap-2 absolute -top-[44px] right-0">
        <button type="button" aria-label={`Previous ${label}`} onClick={() => go(-1)} disabled={edge.start} className={btn}><Icon name="chevL" size={14} sw={2.4} /></button>
        <button type="button" aria-label={`Next ${label}`} onClick={() => go(1)} disabled={edge.end} className={btn}><Icon name="chevR" size={14} sw={2.4} /></button>
      </div>
      <div ref={ref} role="list" aria-label={label} className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth scroll-px-4 md:scroll-px-0 pb-2 -mx-4 px-4 md:mx-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>
    </div>
  );
}
