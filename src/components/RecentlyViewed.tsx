'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

/** "Recently viewed", as on Amazon, Zillow and Booking: the last items this browser opened, kept on the device only. */
type Seen = { href: string; title: string; img: string | null; price: string; place: string };
const KEY = 'isoko_recent', MAX = 12;
const read = (): Seen[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

export function TrackView({ item }: { item: Seen }) {
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify([item, ...read().filter((x) => x.href !== item.href)].slice(0, MAX))); } catch { /* storage blocked */ }
  }, [item]);
  return null;
}

export function RecentlyViewed() {
  const [items, setItems] = useState<Seen[]>([]);
  useEffect(() => setItems(read()), []);
  if (!items.length) return null;
  return (
    <section className="max-w-[1440px] mx-auto px-4 md:px-10 pt-10">
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <h2 className="text-[20px] md:text-heading font-bold">Recently viewed</h2>
        <button type="button" onClick={() => { try { localStorage.removeItem(KEY); } catch {} setItems([]); }} className="text-sm font-medium text-mute hover:text-ink underline min-h-[44px]">Clear</button>
      </div>
      <div className="-mx-4 px-4 md:mx-0 md:px-0 flex gap-4 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((x) => (
          <Link key={x.href} href={x.href} className="snap-start shrink-0 w-[150px] md:w-[176px] flex flex-col gap-2 no-underline group">
            <span className="aspect-square rounded-2xl overflow-hidden bg-surface-muted block">{x.img && <img src={x.img} alt="" loading="lazy" className="w-full h-full object-cover transition duration-300 group-hover:scale-[1.03]" />}</span>
            <span className="text-small font-semibold leading-4 line-clamp-2">{x.title}</span>
            <span className="text-xs text-mute -mt-1">{x.price} · {x.place}</span>
          </Link>))}
      </div>
    </section>
  );
}
