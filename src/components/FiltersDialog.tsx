'use client';
import { useRef } from 'react';
import { Icon } from './Icon';

type SP = Record<string, string | undefined>;
const KEEP = ['q', 'category', 'sub', 'mode', 'sort', 'tag', 'district', 'store', 'space', 'checkin', 'checkout', 'guests'];

/** Airbnb-style "Filters" button and panel. The one place to filter search results. */
export function FiltersDialog({ sp, base, showBeds, showCondition, showStock = true, showFormat = true, showFood = false }: { sp: SP; base: string; showBeds: boolean; showCondition: boolean; showStock?: boolean; showFormat?: boolean; showFood?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Buying format has its own switch above the results, so it doesn't count here (the button would change size).
  const active = ['open', 'delivery', 'pickup', 'seller', 'min', 'max', 'beds', 'condition', 'verified', 'stock'].filter((k) => sp[k]).length;
  const pill = 'cursor-pointer rounded-full border border-line px-4 py-2.5 text-sm font-semibold min-h-[44px] inline-flex items-center has-[:checked]:bg-ink has-[:checked]:text-white has-[:checked]:border-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2';
  const Radio = ({ name, opts }: { name: string; opts: [string, string][] }) => (
    <div className="flex flex-wrap gap-2">{opts.map(([v, l]) => <label key={v} className={pill}><input type="radio" name={name} value={v} defaultChecked={(sp[name] || '') === v} className="sr-only" />{l}</label>)}</div>);
  const H = ({ children }: { children: React.ReactNode }) => <h3 className="text-heading font-semibold tracking-tight mb-4">{children}</h3>;
  const clearHref = base + '?' + new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && KEEP.includes(k) && k !== 'page') as [string, string][]).toString();
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={'flex items-center gap-2 rounded-xl border px-4 min-h-[44px] text-sm font-semibold mb-3 ' + (active ? 'border-ink border-2 bg-surface-muted' : 'border-line')}>
        <Icon name="sliders" size={18} />Filters{active > 0 && <span className="w-5 h-5 rounded-full bg-ink text-white text-xs grid place-items-center">{active}</span>}
      </button>
      <dialog ref={ref} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} className="backdrop:bg-black/50 rounded-3xl p-0 w-[min(680px,calc(100vw-24px))] max-h-[calc(100dvh-48px)] shadow-2xl">
        <form action={base} className="flex flex-col max-h-[calc(100dvh-48px)]">
          {KEEP.filter((k) => sp[k]).map((k) => <input key={k} type="hidden" name={k} value={sp[k]} />)}
          <div className="relative flex items-center justify-center border-b border-line px-6 py-4">
            <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="absolute left-4 w-9 h-9 rounded-full hover:bg-surface-muted grid place-items-center"><Icon name="x" size={16} sw={2.4} /></button>
            <h2 className="text-base font-semibold">Filters</h2>
          </div>
          <div className="overflow-y-auto px-6 divide-y divide-line">
            <section className="py-7"><H>Sold by</H><Radio name="seller" opts={[['', 'Anyone'], ['private', 'Private owners'], ['business', 'Verified businesses']]} /></section>
            {showFormat && <section className="py-7"><H>Buying format</H><Radio name="format" opts={[['', 'All'], ['auction', 'Auction'], ['bin', 'Buy It Now']]} />
              <p className="text-sm text-mute mt-3">Buy It Now includes fixed prices and auctions you can still buy outright.</p></section>}
            <section className="py-7"><H>Price range</H>
              <div className="flex items-center gap-3"><label className="flex-1 border border-line-strong rounded-xl px-4 py-2"><span className="block text-xs text-mute">Minimum (RWF)</span><input name="min" defaultValue={sp.min} inputMode="numeric" placeholder="0" className="w-full outline-none text-base" /></label>
                <span className="text-mute">–</span>
                <label className="flex-1 border border-line-strong rounded-xl px-4 py-2"><span className="block text-xs text-mute">Maximum (RWF)</span><input name="max" defaultValue={sp.max} inputMode="numeric" placeholder="Any" className="w-full outline-none text-base" /></label></div></section>
            {showBeds && <section className="py-7"><H>Bedrooms</H><Radio name="beds" opts={[['', 'Any'], ['1', '1+'], ['2', '2+'], ['3', '3+'], ['4', '4+'], ['5', '5+']]} /></section>}
            {showCondition && <section className="py-7"><H>Condition</H><Radio name="condition" opts={[['', 'Any'], ['new', 'New'], ['used', 'Used'], ['refurbished', 'Refurbished']]} /></section>}
            {showFood && <section className="py-7 flex flex-col gap-5"><H>Food orders</H>
              {([['open', 'Open now', 'Restaurants taking orders right now (Kigali time)'], ['delivery', 'Delivers', sp.district ? `Delivers to ${sp.district}` : 'Pick your district under Where to see who delivers there'], ['pickup', 'Pickup', 'Order ahead and collect it']] as const).map(([n, l, d]) => (
                <label key={n} className="flex items-center justify-between gap-6 cursor-pointer"><span><span className="block text-base">{l}</span><span className="block text-sm text-mute">{d}</span></span>
                  <input type="checkbox" name={n} value="1" defaultChecked={sp[n] === '1'} className="peer sr-only" />
                  <span className="relative w-12 h-8 shrink-0 rounded-full bg-line-strong peer-checked:bg-ink transition after:absolute after:top-1 after:left-1 after:w-6 after:h-6 after:rounded-full after:bg-surface after:transition peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2" /></label>))}
            </section>}
            <section className="py-7 flex flex-col gap-5"><H>Trust and availability</H>
              {([['verified', 'Verified only', 'Listings our team visited, and businesses whose registration we checked'], ...(showStock ? [['stock', 'In stock', 'Business products available now']] as const : [])] as const).map(([n, l, d]) => (
                <label key={n} className="flex items-center justify-between gap-6 cursor-pointer"><span><span className="block text-base">{l}</span><span className="block text-sm text-mute">{d}</span></span>
                  <input type="checkbox" name={n} value="1" defaultChecked={sp[n] === '1'} className="peer sr-only" />
                  <span className="relative w-12 h-8 shrink-0 rounded-full bg-line-strong peer-checked:bg-ink transition after:absolute after:top-1 after:left-1 after:w-6 after:h-6 after:rounded-full after:bg-surface after:transition peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2" /></label>))}
            </section>
          </div>
          <div className="flex items-center justify-between border-t border-line px-6 py-4">
            <a href={clearHref} className="font-semibold underline min-h-[44px] flex items-center">Clear all</a>
            <button className="btn btn-dark !px-7">Show results</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
