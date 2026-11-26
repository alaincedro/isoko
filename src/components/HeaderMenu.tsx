'use client';
import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/** Airbnb-style menu button: a <details> popover that closes on outside click, Escape and navigation. Works without JS. */
export function HeaderMenu({ label, ariaLabel, children }: { label: React.ReactNode; ariaLabel: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname(), sp = useSearchParams();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path, sp]);
  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      const d = ref.current; if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, []);
  return (
    <details ref={ref} className="relative group">
      <summary aria-label={ariaLabel} className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center gap-2.5 bg-white text-ink border border-white rounded-full pl-3.5 pr-1.5 py-1.5 min-h-[44px] hover:shadow-pill transition-shadow">{label}</summary>
      <div className="absolute right-0 top-[calc(100%+8px)] z-50 text-ink w-[260px] max-w-[calc(100vw-32px)] bg-white rounded-2xl border border-line shadow-[0_8px_28px_rgba(0,0,0,.16)] py-2 text-[15px] max-h-[calc(100dvh-96px)] overflow-y-auto">{children}</div>
    </details>
  );
}
