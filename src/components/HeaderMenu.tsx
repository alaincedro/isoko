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
      <summary aria-label={ariaLabel} className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center gap-2.5 bg-white text-ink border border-line rounded-full pl-3.5 pr-1.5 py-1.5 min-h-[44px] hover:shadow-pill group-open:shadow-pill transition-shadow">{label}</summary>
      <div className="absolute right-0 top-[calc(100%+8px)] z-50 text-ink w-[288px] max-w-[calc(100vw-32px)] bg-white rounded-2xl border border-line shadow-[0_2px_4px_rgba(18,18,20,.04),0_16px_40px_-8px_rgba(18,18,20,.18)] py-1.5 text-[15px] max-h-[calc(100dvh-96px-64px-env(safe-area-inset-bottom))] md:max-h-[calc(100dvh-96px)] overflow-y-auto overscroll-contain">{children}</div>
    </details>
  );
}
