'use client';
import { useEffect } from 'react';

/** Phones: a sideways tab strip scrolls so the current tab is in view (Airbnb / App Store pattern). Renders nothing. */
export function ScrollToActive({ selector }: { selector: string }) {
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>(selector);
    const on = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !on || nav.scrollWidth <= nav.clientWidth) return;
    const a = on.getBoundingClientRect(), n = nav.getBoundingClientRect();
    nav.scrollLeft += a.left - n.left - (n.width - a.width) / 2;
  }, [selector]);
  return null;
}
