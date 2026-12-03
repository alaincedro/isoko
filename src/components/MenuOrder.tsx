'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';

export type MenuItem = { ref: string; title: string; desc: string; price: number | null; photo: string | null; soldOut: boolean; section: string };
type Settings = { pickup: boolean; delivery: boolean; districts: string[]; fee: number | null; mins: number | null; minOrder: number | null };
const fmt = (n: number) => 'RWF ' + n.toLocaleString('en-US');
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const NOTICE: Record<string, string> = { closed: 'The restaurant just closed. Try again when it opens.', empty: 'Your order was empty or a dish sold out. Check your order.', min: 'Your order is below the minimum.', area: 'They don’t deliver to that district. Choose another, or pick it up.', mode: 'Choose delivery or pickup.' , nopay: 'Paying on IsokoX isn’t available for this restaurant right now. Send the order on WhatsApp instead.', phone: 'Choose MTN MoMo or Airtel Money and enter a valid Rwandan number, e.g. 078 123 4567.' };

/**
 * Restaurant menu (food-delivery-app pattern: sections, dish rows with photo and +, a basket) whose order is sent to the
 * restaurant's WhatsApp through /api/order/[slug]. The page never holds the phone number.
 */
export function MenuOrder({ slug: store, name, items, sections, s, open, openLabel, notice, add, children, payNow = false, loggedIn = false, phone = '', acceptMinutes = 15 }: {
  slug: string; name: string; items: MenuItem[]; sections: string[]; s: Settings; open: boolean; openLabel: string; notice?: string; add?: string; children?: React.ReactNode;
  /** "Pay now with Mobile Money" (restaurant opted in, payments live). */ payNow?: boolean; loggedIn?: boolean; phone?: string; acceptMinutes?: number;
}) {
  const [pay, setPay] = useState(payNow);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<'delivery' | 'pickup'>(s.delivery ? 'delivery' : 'pickup');
  const [sheet, setSheet] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  // The basket survives a trip to log in (Pay now) or a reload: kept in this tab's session storage, per restaurant.
  const KEY = `isokox_basket_${store}`;
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let saved: Record<string, number> = {};
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch { /* storage blocked */ }
    const ok = Object.fromEntries(Object.entries(saved).filter(([r, n]) => typeof n === 'number' && n > 0 && items.some((i) => i.ref === r && !i.soldOut && i.price)));
    if (add && items.some((i) => i.ref === add && !i.soldOut && i.price)) ok[add] = Math.max(1, ok[add] ?? 0);
    setQty(ok); setRestored(true);
  }, [add, items, KEY]);
  useEffect(() => { if (!restored) return; try { sessionStorage.setItem(KEY, JSON.stringify(qty)); } catch { /* storage blocked */ } }, [qty, restored, KEY]);
  useEffect(() => { const d = dlg.current; if (!d) return; if (sheet && !d.open) d.showModal(); if (!sheet && d.open) d.close(); }, [sheet]);
  const bump = (ref: string, by: number) => setQty((q) => { const n = Math.max(0, Math.min(50, (q[ref] ?? 0) + by)); const c = { ...q }; if (n) c[ref] = n; else delete c[ref]; return c; });
  const lines = useMemo(() => items.filter((i) => qty[i.ref]).map((i) => ({ ...i, qty: qty[i.ref], total: (i.price ?? 0) * qty[i.ref] })), [items, qty]);
  const count = lines.reduce((a, l) => a + l.qty, 0), food = lines.reduce((a, l) => a + l.total, 0);
  const fee = mode === 'delivery' ? s.fee ?? 0 : 0;
  const short = s.minOrder && food < s.minOrder ? s.minOrder - food : 0;
  const canSend = open && count > 0 && !short;

  const basket = (id: string) => (
    <form action={`/api/order/${store}`} method="post" className="flex flex-col gap-4">
      {lines.map((l) => <input key={l.ref} type="hidden" name="item" value={`${l.ref}:${l.qty}`} />)}
      {count === 0 ? <p className="text-[15px] text-mute">{payNow ? `Add dishes from the menu, then pay with Mobile Money or send the order to ${name} on WhatsApp.` : `Add dishes from the menu. Your order is sent to ${name} on WhatsApp; they confirm it and tell you how to pay.`}</p> : (
        <ul className="flex flex-col divide-y divide-line">{lines.map((l) => (
          <li key={l.ref} className="py-2.5 flex items-center gap-3">
            <div className="flex items-center border border-line rounded-full">
              <button type="button" onClick={() => bump(l.ref, -1)} aria-label={`One less ${l.title}`} className="w-11 h-11 grid place-items-center text-lg">−</button>
              <span className="w-6 text-center text-sm font-semibold" aria-live="polite">{l.qty}</span>
              <button type="button" onClick={() => bump(l.ref, 1)} aria-label={`One more ${l.title}`} className="w-11 h-11 grid place-items-center text-lg">+</button></div>
            <span className="flex-1 min-w-0 text-sm leading-snug">{l.title}</span><span className="text-sm font-semibold whitespace-nowrap">{fmt(l.total)}</span></li>))}</ul>)}
      {(s.delivery && s.pickup) && <div role="radiogroup" aria-label="Delivery or pickup" className="grid grid-cols-2 bg-wash rounded-full p-1">
        {(['delivery', 'pickup'] as const).map((m) => <label key={m} className="cursor-pointer rounded-full min-h-[40px] flex items-center justify-center text-sm font-semibold has-[:checked]:bg-white has-[:checked]:shadow-[0_1px_4px_rgba(0,0,0,.12)]"><input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="sr-only" />{m === 'delivery' ? 'Delivery' : 'Pickup'}</label>)}</div>}
      {!(s.delivery && s.pickup) && <input type="hidden" name="mode" value={mode} />}
      {mode === 'delivery' && s.delivery && <div className="grid gap-3">
        <div><label className="lbl" htmlFor={`d-${id}`}>Deliver to</label><select id={`d-${id}`} name="district" required className="field">{s.districts.map((d) => <option key={d}>{d}</option>)}</select></div>
        <div><label className="lbl" htmlFor={`a-${id}`}>Street, building or landmark</label><input id={`a-${id}`} name="address" maxLength={160} autoComplete="street-address" className="field" placeholder="e.g. KG 11 Ave, blue gate near the pharmacy" /></div></div>}
      <div className="grid gap-3">
        <div><label className="lbl" htmlFor={`n-${id}`}>Your name</label><input id={`n-${id}`} name="name" maxLength={60} autoComplete="name" className="field" /></div>
        <div><label className="lbl" htmlFor={`o-${id}`}>Note for the kitchen <span className="text-mute font-normal">(optional)</span></label><input id={`o-${id}`} name="note" maxLength={200} className="field" placeholder="Not spicy, no onions…" /></div></div>
      <dl className="flex flex-col gap-1.5 text-[15px] border-t border-line pt-3">
        <div className="flex justify-between"><dt className="text-mute">Food</dt><dd>{fmt(food)}</dd></div>
        {mode === 'delivery' && <div className="flex justify-between"><dt className="text-mute">Delivery{s.mins ? ` · about ${s.mins} min` : ''}</dt><dd>{s.fee ? fmt(s.fee) : 'Ask the restaurant'}</dd></div>}
        <div className="flex justify-between font-semibold text-base"><dt>Total</dt><dd>{fmt(food + fee)}</dd></div></dl>
      {short > 0 && <p className="text-sm text-[#8C1D18]">Add {fmt(short)} more to reach the {fmt(s.minOrder!)} minimum.</p>}
      {payNow && <div role="radiogroup" aria-label="How to order" className="grid grid-cols-2 bg-wash rounded-full p-1">
        {([[true, 'Pay now'], [false, 'Order on WhatsApp']] as const).map(([v, l]) => <button key={l} type="button" role="radio" aria-checked={pay === v} onClick={() => setPay(v)} className={'rounded-full min-h-[40px] text-sm font-semibold ' + (pay === v ? 'bg-white shadow-[0_1px_4px_rgba(0,0,0,.12)]' : 'text-mute')}>{l}</button>)}</div>}
      {payNow && pay ? (<>
        <input type="hidden" name="pay" value="1" />
        <div className="grid grid-cols-[120px_1fr] gap-2">
          <div><label className="lbl" htmlFor={`m-${id}`}>Pay with</label><select id={`m-${id}`} name="method" className="field"><option value="MTN_MOMO">MTN MoMo</option><option value="AIRTEL_MONEY">Airtel Money</option></select></div>
          <div><label className="lbl" htmlFor={`p-${id}`}>Mobile Money number</label><input id={`p-${id}`} name="phone" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={phone} placeholder="078 123 4567" className="field" /></div></div>
        {loggedIn ? <button disabled={!canSend} className="btn btn-primary w-full disabled:opacity-40"><Icon name="wallet" size={18} stroke="#fff" sw={2} />{open ? `Pay ${fmt(food + fee)}` : openLabel}</button>
          : <a href={`/login?next=${encodeURIComponent(`/b/${store}#menu`)}`} className="btn btn-primary w-full">Log in to pay</a>}
        <p className="text-xs text-mute -mt-2 text-center leading-relaxed">No extra fee. IsokoX holds your money until {name} accepts, within {acceptMinutes} minutes; if they don&apos;t, you get it all back.</p>
      </>) : (<>
        <button disabled={!canSend} className="btn btn-primary w-full disabled:opacity-40"><Icon name="chat" size={18} stroke="#fff" sw={2} />{open ? 'Send order on WhatsApp' : openLabel}</button>
        <p className="text-xs text-mute -mt-2 text-center">You pay {name} directly once they confirm{payNow ? '' : '. IsokoX doesn’t take a cut'}.</p></>)}
    </form>);

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-10 mt-10">
      <div id="menu" className="min-w-0 scroll-mt-4">
        {notice && NOTICE[notice] && <div role="alert" className="mb-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{NOTICE[notice]}</div>}
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4"><h2 className="text-[22px] font-semibold tracking-tight">Menu</h2>
          <span className={'text-sm font-semibold ' + (open ? 'text-[#0B5D33]' : 'text-[#C13515]')}>{openLabel}</span></div>
        {sections.length > 1 && <nav aria-label="Menu sections" className="flex gap-2 overflow-x-auto pb-1 mb-6 -mx-5 px-5 md:mx-0 md:px-0 sticky top-0 bg-white z-10 pt-2">{sections.map((sec) => (
          <a key={sec} href={`#sec-${slug(sec)}`} className="rounded-full border border-line px-4 min-h-[40px] inline-flex items-center text-sm font-semibold no-underline whitespace-nowrap hover:border-ink">{sec}</a>))}</nav>}
        {items.length === 0 && <div className="card p-12 text-center text-mute">No dishes yet.</div>}
        {sections.map((sec) => (
          <section key={sec} id={`sec-${slug(sec)}`} className="mb-8 scroll-mt-16"><h3 className="text-lg font-semibold mb-1">{sec}</h3>
            <ul className="divide-y divide-line">{items.filter((i) => i.section === sec).map((i) => { const n = qty[i.ref] ?? 0; const off = i.soldOut || !i.price; return (
              <li key={i.ref} className="py-4 flex gap-4">
                <div className="flex-1 min-w-0"><div className="font-semibold">{i.title}</div>
                  {i.desc && <p className="text-sm text-mute line-clamp-2 mt-0.5">{i.desc}</p>}
                  <div className="text-[15px] mt-1.5">{i.price ? fmt(i.price) : 'Price on request'}{i.soldOut && <span className="chip chip-off ml-2">Sold out</span>}</div></div>
                <div className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-wash">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.photo ? <img src={i.photo.startsWith('/api/img/') ? i.photo + '?s=sm' : i.photo} alt="" loading="lazy" className={'w-full h-full object-cover ' + (off ? 'opacity-50' : '')} /> : <div className="w-full h-full grid place-items-center"><Icon name="chat" size={28} sw={1.2} className="opacity-30" /></div>}
                  {!off && <button type="button" onClick={() => bump(i.ref, 1)} aria-label={`Add ${i.title}`} className={'absolute right-1 bottom-1 min-w-[44px] h-11 px-2 rounded-full grid place-items-center font-semibold shadow-[0_1px_4px_rgba(0,0,0,.25)] ' + (n ? 'bg-ink text-white' : 'bg-white text-ink')}>{n ? n : <Icon name="plus" size={18} sw={2.4} />}</button>}
                </div>
              </li>); })}</ul></section>))}
      </div>
      <aside className="flex flex-col gap-4 lg:sticky lg:top-4 self-start w-full">
        <div className="card p-6 hidden lg:block"><h2 className="text-lg font-semibold mb-3">Your order</h2>{basket('side')}</div>
        {children}
      </aside>
      {/* Phones: order bar and a bottom sheet with the same basket. */}
      {count > 0 && <div className="lg:hidden h-20" />}
      {count > 0 && <div className="lg:hidden action-bar fixed inset-x-0 bottom-0 z-30 bg-white border-t border-line px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <button type="button" onClick={() => setSheet(true)} className="btn btn-primary w-full justify-between !px-5"><span className="bg-white/20 rounded-full px-2.5 py-0.5 text-sm">{count}</span>View order<span>{fmt(food + fee)}</span></button></div>}
      <dialog ref={dlg} onClose={() => setSheet(false)} onClick={(e) => { if (e.target === dlg.current) setSheet(false); }} className="lg:hidden backdrop:bg-black/50 m-0 mt-auto w-full max-w-full rounded-t-3xl p-0 max-h-[90dvh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-line sticky top-0 bg-white z-10"><h2 className="text-lg font-semibold">Your order</h2>
          <button type="button" onClick={() => setSheet(false)} aria-label="Close" className="w-11 h-11 rounded-full hover:bg-wash grid place-items-center"><Icon name="x" size={18} sw={2.4} /></button></div>
        <div className="p-5">{basket('sheet')}</div>
      </dialog>
    </div>
  );
}
