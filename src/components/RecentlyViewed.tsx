'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from './Icon';

/** "Recently viewed", as on Amazon, Zillow and Booking: the last items this browser opened, kept on the device only. */
type Seen = { href: string; title: string; img: string | null; price: string; place: string; door?: 'market' | 'stays' };
const KEY = 'isoko_recent', MAX = 12;
const read = (): Seen[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

export function TrackView({ item }: { item: Seen }) {
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify([item, ...read().filter((x) => x.href !== item.href)].slice(0, MAX))); } catch { /* storage blocked */ }
  }, [item]);
  return null;
}

const Img = ({ x }: { x: Seen }) => (
  <span className="block w-full h-full bg-primary-mist">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {x.img ? <img src={x.img} alt="" loading="lazy" className="w-full h-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : <span className="w-full h-full grid place-items-center text-primary-deep/40"><Icon name={x.door === 'stays' ? 'bed' : 'grid'} size={32} sw={1.2} /></span>}
  </span>);

/** A row of recently viewed items (the hallway's personal strip). Renders nothing until something was viewed. */
export function RecentlyViewed({ headingClass = 'section-title' }: { headingClass?: string }) {
  const [items, setItems] = useState<Seen[]>([]);
  useEffect(() => setItems(read()), []);
  if (!items.length) return null;
  return (
    <section aria-labelledby="recent">
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <h2 id="recent" className={headingClass}>Recently viewed</h2>
        <button type="button" onClick={() => { try { localStorage.removeItem(KEY); } catch {} setItems([]); }} className="text-sm font-medium text-mute hover:text-ink underline min-h-[44px]">Clear</button>
      </div>
      <div className="-mx-4 px-4 md:mx-0 md:px-0 flex gap-4 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((x) => (
          <Link key={x.href} href={x.href} className="snap-start shrink-0 w-[150px] md:w-[176px] flex flex-col gap-2 no-underline group">
            <span className="aspect-square rounded-2xl overflow-hidden block"><Img x={x} /></span>
            <span className="text-small font-semibold leading-4 line-clamp-2">{x.title}</span>
            <span className="text-xs text-mute -mt-1">{x.price} · {x.place}</span>
          </Link>))}
      </div>
    </section>
  );
}

/**
 * Amazon's "Pick up where you left off" tile: the last four Market items this browser viewed. New visitors (fewer than
 * two viewed) see `fallback` instead, the category tile rendered on the server.
 */
export function PickUpTile({ fallback, className = '' }: { fallback: React.ReactNode; className?: string }) {
  const [items, setItems] = useState<Seen[] | null>(null);
  useEffect(() => setItems(read().filter((x) => x.door !== 'stays').slice(0, 4)), []);
  if (!items || items.length < 2) return <>{fallback}</>; // one lonely photo looks broken; new visitors get categories
  return (
    <section aria-labelledby="tile-pickup" className={'card p-5 flex flex-col ' + className}>
      <h2 id="tile-pickup" className="text-heading font-bold tracking-tight mb-4">Pick up where you left off</h2>
      <ul className="grid grid-cols-2 gap-3 flex-1">{items.map((x) => (
        <li key={x.href}><Link href={x.href} className="flex flex-col gap-1.5 no-underline group">
          <span className="aspect-square rounded-xl overflow-hidden block"><Img x={x} /></span>
          <span className="text-xs leading-4 font-medium line-clamp-1">{x.title}</span></Link></li>))}</ul>
    </section>
  );
}
