'use client';
import { useMemo, useState, useTransition } from 'react';
import { AUCTION, CANCEL_POLICIES, DISTRICTS, MAX_GUESTS, NIGHTLY_LISTING_CATS, NIGHTLY_UNITS, POLICY, PRICING, PROTECT } from '@/lib/config';
import type { ClientCat } from '@/lib/catalog';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { AuctionFeeNote } from '@/components/AuctionFeeNote';
import { AuctionQuickSetup } from '@/components/AuctionQuickSetup';
import { SortablePhotos } from '@/components/SortablePhotos';
import { createListing, type PostInput } from './actions';
import { compressImage } from '@/lib/compress-image';

const STEPS = ['Category', 'Details', 'Photos', 'Price & contact', 'Verification visit', 'Publish'];
type A = Record<string, string>;

/** `initial`: the answer from "What are you listing?" (/post). When it also settles sale or rent (a stay), the form opens on the details. */
export default function PostForm({ name, phone, cats, auction: startAuction = false, freeUntil = null, initial }: { name: string; phone: string; cats: ClientCat[]; auction?: boolean; freeUntil?: string | null; initial?: { category: string; mode?: 'sale' | 'rent'; unit?: string } }) {
  const first = cats.find((x) => x.slug === initial?.category) ?? cats[0];
  const startMode: 'sale' | 'rent' = startAuction ? 'sale' : initial?.mode ?? (first && !first.modes.includes('rent') ? 'sale' : 'rent');
  const [step, setStep] = useState(initial?.mode ? 2 : 1);
  const [cat, setCat] = useState<string>(first?.slug ?? 'home');
  const [mode, setMode] = useState<'sale' | 'rent'>(startMode);
  const [f, setF] = useState({ title: '', description: '', district: 'Gasabo', sector: '', bedrooms: '', bathrooms: '', sizeSqm: '', price: '', priceUnit: initial?.unit ?? (startMode === 'sale' ? 'once' : 'month'), maxGuests: '', minNights: '1', cancelPolicy: 'moderate', onRequest: false, contactName: name, contactPhone: phone, meetAt: '', visitDate: '', visitSlot: POLICY.visitSlots[0], premium: false, agree: false, format: startAuction ? 'auction' : 'fixed', aStart: '', aReserve: '', aBuyNow: '', aDays: String(AUCTION.defaultDays) });
  const [attrs, setAttrs] = useState<A>({});
  const [photos, setPhotos] = useState<string[]>([]);
  const [err, setErr] = useState(''); const [upErr, setUpErr] = useState('');
  const [busy, start] = useTransition(); const [uploading, setUploading] = useState(false);
  const c = cats.find((x) => x.slug === cat) ?? cats[0];
  const set = (k: string, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const days = useMemo(() => { const out: { v: string; l: string }[] = []; const d = new Date(); d.setDate(d.getDate() + 1); while (out.length < 6) { if (d.getDay() !== 0) out.push({ v: d.toISOString().slice(0, 10), l: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }); d.setDate(d.getDate() + 1); } return out; }, []);
  const visitStep = c.needsVisit ? 5 : 0;
  const steps = STEPS.filter((_, i) => i + 1 !== 5 || c.needsVisit);
  const idx = (n: number) => (c.needsVisit ? n : n > 5 ? n - 1 : n);
  const total = steps.length;
  const pick = (k: string) => { setCat(k); const cc = cats.find((x) => x.slug === k)!; if (!cc.modes.includes(mode)) setMode(cc.modes[0]); if (!cc.auctions) set('format', 'fixed'); setAttrs({}); set('priceUnit', 'month'); };

  async function upload(files: FileList | null) {
    if (!files) return; setUpErr(''); setUploading(true);
    for (const file of Array.from(files)) {
      if (photos.length >= POLICY.maxPhotos) break;
      const fd = new FormData(); const small = await compressImage(file); fd.append('file', small, small.name);
      const r = await fetch('/api/upload', { method: 'POST', body: fd }); const j = await r.json();
      if (!r.ok) { setUpErr(j.error || 'Upload failed.'); break; }
      setPhotos((p) => [...p, j.url]);
    }
    setUploading(false);
  }
  function next() {
    setErr('');
    if (step === 2 && f.title.trim().length < 5) return setErr('Give your listing a title of at least 5 characters.');
    const auction = mode === 'sale' && c.auctions && f.format === 'auction';
    if (step === 4 && auction) { const st = n(f.aStart); if (st < AUCTION.minStart) return setErr(`Set a starting bid of at least RWF ${AUCTION.minStart.toLocaleString('en-US')}.`); if (f.aReserve && n(f.aReserve) <= st) return setErr('The reserve must be higher than the starting bid, or leave it empty.'); if (f.aBuyNow && n(f.aBuyNow) < Math.ceil(st * (1 + AUCTION.buyNowMinPct / 100))) return setErr(`Buy It Now must be at least ${AUCTION.buyNowMinPct}% above the starting bid.`); }
    if (step === 4) { if (!auction && !f.onRequest && !f.price) return setErr('Enter a price, or tick “Price on request”.'); if (mode === 'rent' && NIGHTLY_LISTING_CATS.includes(cat) && NIGHTLY_UNITS.includes(f.priceUnit) && !f.maxGuests) return setErr('Say how many guests the place sleeps.'); if (!f.contactName.trim() || !f.contactPhone.trim()) return setErr('Enter your name and phone.'); }
    if (step === visitStep && (!f.visitDate)) return setErr('Choose a day for the visit.');
    setStep(step + 1 > 6 ? 6 : step + 1 === 5 && !c.needsVisit ? 6 : step + 1);
  }
  const n = (v: string) => Number(v.replace(/\D/g, '')) || 0;
  const money = (v: string) => { const x = n(v); return x ? x.toLocaleString('en-US') : ''; };
  const back = () => { setErr(''); setStep(step - 1 === 5 && !c.needsVisit ? 4 : Math.max(1, step - 1)); };
  function publish() {
    if (!f.agree) return setErr('Please confirm you own this or are authorised to list it.');
    const input: PostInput = { category: cat, mode, title: f.title, description: f.description, district: f.district, sector: f.sector, price: f.price ? Number(f.price.replace(/\D/g, '')) : null, priceUnit: f.priceUnit as 'once', maxGuests: f.maxGuests ? Number(f.maxGuests) : null, minNights: f.minNights ? Number(f.minNights) : null, cancelPolicy: f.cancelPolicy, priceOnRequest: f.onRequest, bedrooms: f.bedrooms ? Number(f.bedrooms) : null, bathrooms: f.bathrooms ? Number(f.bathrooms) : null, sizeSqm: f.sizeSqm ? Number(f.sizeSqm.replace(/\D/g, '')) : null, attrs: Object.fromEntries(Object.entries(attrs).filter(([, v]) => v)), contactName: f.contactName, contactPhone: f.contactPhone, photos, visitDate: f.visitDate, visitSlot: f.visitSlot, meetAt: f.meetAt, wantsPremium: f.premium,
      auction: mode === 'sale' && c.auctions && f.format === 'auction' ? { startPrice: n(f.aStart), reserve: f.aReserve ? n(f.aReserve) : null, buyNow: f.aBuyNow ? n(f.aBuyNow) : null, durationDays: Number(f.aDays) } : undefined };
    start(async () => { const r = await createListing(input); if (r?.error) setErr(r.error); });
  }
  const pill = (on: boolean) => 'flex-1 min-h-[52px] rounded-xl text-base font-semibold border ' + (on ? 'border-2 border-ink bg-surface-muted' : 'border-line-strong bg-surface');
  const box = (on: boolean) => 'text-left rounded-2xl p-5 min-h-[44px] w-full border ' + (on ? 'border-2 border-ink bg-surface-muted' : 'border-line bg-surface');
  const L = ({ id, children }: { id: string; children: string }) => <label htmlFor={id} className="lbl">{children}</label>;
  const cur = idx(step);
  const nightlyCat = NIGHTLY_LISTING_CATS.includes(cat);
  const stay = mode === 'rent' && nightlyCat && NIGHTLY_UNITS.includes(f.priceUnit);

  return (
    <div className="max-w-[1180px] mx-auto px-5 md:px-10 pt-8 pb-16">
      <ol className="flex flex-wrap gap-2 mb-8">{steps.map((l, i) => { const n = i + 1; const on = cur === n; const done = cur > n; return (
        <li key={l} className={'flex items-center gap-2.5 rounded-full pl-2 pr-4 py-2 text-sm font-semibold ' + (on ? 'bg-ink text-white' : 'bg-surface-muted text-ink-soft')}>
          <span className={'w-7 h-7 rounded-full flex items-center justify-center text-small ' + (on ? 'bg-surface text-ink' : done ? 'bg-ink text-white' : 'bg-surface-sunken text-ink')}>{done ? '✓' : n}</span>{l}</li>); })}</ol>
      <div className="flex flex-wrap gap-14 items-start">
        <section className="flex-[1_1_560px] min-w-0 flex flex-col gap-6">
          {step === 1 && (<>
            {startAuction ? (<><h1 className="text-title font-bold tracking-tight">What are you auctioning?</h1>
              <p className="text-body text-mute -mt-3">Free to start. Pick a category; you set the starting bid, reserve and duration under Price.</p></>)
              : (<div><h1 className="text-title md:text-4xl font-bold tracking-tight">List it for free</h1>
                <p className="text-body md:text-subhead text-ink-soft mt-2 max-w-[560px]">Sell or rent out in a few minutes. Homes, land and vehicles get a free visit from our team, and verified listings get more calls. <Link href="/pricing" className="underline">What IsokoX costs</Link></p>
                <h2 className="text-xl font-semibold tracking-tight mt-7">Category</h2></div>)}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">{cats.map((x) => (
              <button key={x.slug} onClick={() => pick(x.slug)} aria-pressed={cat === x.slug} className={box(cat === x.slug)}><Icon name={x.icon} size={28} sw={1.5} /><div className="mt-3 text-base font-semibold">{x.name}</div><div className="text-small text-mute mt-0.5">{startAuction ? 'Sell by auction' : x.modes.length === 2 ? 'Rent or sell' : 'Sell'}</div></button>))}</div>
            {c.modes.length === 2 && !(startAuction && f.format === 'auction') && <div><div className="lbl">Is it for…</div><div className="flex gap-3"><button onClick={() => { setMode('sale'); set('priceUnit', 'once'); }} className={pill(mode === 'sale')}>Sale</button><button onClick={() => { setMode('rent'); set('priceUnit', 'month'); }} className={pill(mode === 'rent')}>Rent</button></div></div>}
            <Link href="/businesses/new" className="mt-2 flex items-center gap-4 rounded-2xl border border-line p-4 no-underline hover:border-ink transition">
              <Icon name="shop" size={26} sw={1.6} /><span className="min-w-0 flex-1"><span className="block font-semibold">Selling as a registered business or hotel?</span><span className="block text-sm text-mute">Open your store: your own page, a product catalogue and a Verified badge.</span></span><Icon name="chevR" size={16} sw={2.4} /></Link>
          </>)}
          {step === 2 && (<>
            <h1 className="text-title font-bold tracking-tight">Tell us about it</h1>
            <div><L id="tt">Title</L><input id="tt" className="field" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Modern 3-bedroom house" maxLength={100} /></div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
              <div><L id="dd">District</L><select id="dd" className="field" value={f.district} onChange={(e) => set('district', e.target.value)}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
              <div><L id="sc">Sector (optional)</L><input id="sc" className="field" value={f.sector} onChange={(e) => set('sector', e.target.value)} /></div>
            </div>
            {cat === 'home' && <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
              <div><L id="bd">Bedrooms</L><select id="bd" className="field" value={f.bedrooms} onChange={(e) => set('bedrooms', e.target.value)}><option value="">–</option>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select></div>
              <div><L id="ba">Bathrooms</L><select id="ba" className="field" value={f.bathrooms} onChange={(e) => set('bathrooms', e.target.value)}><option value="">–</option>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></div>
              <div><L id="sz">Size (m²)</L><input id="sz" inputMode="numeric" className="field" value={f.sizeSqm} onChange={(e) => set('sizeSqm', e.target.value)} /></div></div>}
            {cat === 'land' && <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
              <div><L id="sz">Size (m²)</L><input id="sz" inputMode="numeric" className="field" value={f.sizeSqm} onChange={(e) => set('sizeSqm', e.target.value)} /></div>
              <div><L id="td">Title deed ready?</L><select id="td" className="field" value={attrs.titleDeed || ''} onChange={(e) => setAttrs({ ...attrs, titleDeed: e.target.value })}><option value="">Not sure</option><option value="yes">Yes</option></select></div></div>}
            {cat === 'vehicle' && <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">{[['make', 'Brand'], ['model', 'Model'], ['year', 'Year'], ['transmission', 'Transmission'], ['mileage', 'Mileage']].map(([k, l]) => <div key={k}><L id={k}>{l}</L><input id={k} className="field" value={attrs[k] || ''} onChange={(e) => setAttrs({ ...attrs, [k]: e.target.value })} /></div>)}</div>}
            {c?.condition && !['home', 'land', 'vehicle'].includes(cat) && <div><L id="cd">Condition</L><select id="cd" className="field" value={attrs.condition || ''} onChange={(e) => setAttrs({ ...attrs, condition: e.target.value })}><option value="">Choose</option><option>New</option><option>Like new</option><option>Good</option><option>Fair</option></select></div>}
            <div><L id="ds">Description</L><textarea id="ds" rows={5} className="field" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="What makes it special? Mention nearby schools, roads, extras." /><div className="text-xs text-mute mt-1.5">Don’t put phone numbers in the description. Buyers contact you through the buttons on your listing.</div></div>
          </>)}
          {step === 3 && (<>
            <h1 className="text-title font-bold tracking-tight">Add photos</h1>
            <div className="text-body text-mute leading-relaxed -mt-3">Upload at least 3 if you can (up to {POLICY.maxPhotos}). Large phone photos are fine: we resize them for fast loading and keep them sharp. Our team will also photograph your listing during the verification visit.</div>
            <label className="border border-dashed border-line-strong rounded-2xl p-10 text-center flex flex-col items-center gap-3 bg-surface-muted cursor-pointer">
              <Icon name="upload" size={36} className="text-mute" sw={1.5} /><span className="text-base font-semibold">{uploading ? 'Optimising and uploading…' : 'Tap to choose photos'}</span>
              <input type="file" accept="image/*,.heic,.heif" multiple className="sr-only" onChange={(e) => upload(e.target.files)} /></label>
            {upErr && <div role="alert" className="text-sm text-danger bg-danger-soft rounded-lg px-3 py-2">{upErr}</div>}
            {photos.length > 0 && <SortablePhotos urls={photos} onChange={setPhotos} cols="grid-cols-[repeat(auto-fill,minmax(150px,1fr))]" />}
          </>)}
          {step === 4 && (<>
            <h1 className="text-title font-bold tracking-tight">Price and contact</h1>
            {mode === 'sale' && c.auctions && <div><div className="lbl">Selling format</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <button type="button" onClick={() => set('format', 'fixed')} aria-pressed={f.format === 'fixed'} className={box(f.format === 'fixed')}><div className="font-semibold">Fixed price</div><div className="text-sm text-mute mt-0.5">Buyers call or message you and agree the deal.</div></button>
                <button type="button" onClick={() => set('format', 'auction')} aria-pressed={f.format === 'auction'} className={box(f.format === 'auction')}><div className="font-semibold flex items-center gap-2"><Icon name="gavel" size={18} sw={2} />Auction</div><div className="text-sm text-mute mt-0.5">Buyers bid until a set end time. The highest bid wins.</div></button>
              </div></div>}
            {mode === 'sale' && c.auctions && f.format === 'auction' ? <div className="rounded-2xl border border-line p-5 flex flex-col gap-4">
              <AuctionQuickSetup onApply={(t) => setF((s) => ({ ...s, aStart: money(String(t.start)), aReserve: t.reserve ? money(String(t.reserve)) : '', aBuyNow: t.buyNow ? money(String(t.buyNow)) : '', aDays: String(t.days) }))} />
              <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
                <div><L id="as">Starting bid (RWF)</L><input id="as" inputMode="numeric" className="field" value={f.aStart} onChange={(e) => set('aStart', money(e.target.value))} placeholder="e.g. 200,000" /><div className="text-xs text-mute mt-1.5">A low start brings more bidders.</div></div>
                <div><L id="ad2">Duration</L><select id="ad2" className="field" value={f.aDays} onChange={(e) => set('aDays', e.target.value)}>{AUCTION.durations.map((d) => <option key={d} value={d}>{d} day{d === 1 ? '' : 's'}</option>)}</select><div className="text-xs text-mute mt-1.5">{c.needsVisit ? 'Starts when your listing goes live after the visit.' : 'Starts when your listing goes live.'} Fixed end, no extension.</div></div>
                <div><L id="ar">Reserve price (optional)</L><input id="ar" inputMode="numeric" className="field" value={f.aReserve} onChange={(e) => set('aReserve', money(e.target.value))} placeholder="Hidden from buyers" /><div className="text-xs text-mute mt-1.5">The lowest price you&apos;ll accept. Kept secret; below it the item doesn&apos;t sell.</div></div>
                <div><L id="ab">Buy It Now (optional)</L><input id="ab" inputMode="numeric" className="field" value={f.aBuyNow} onChange={(e) => set('aBuyNow', money(e.target.value))} placeholder={`At least ${AUCTION.buyNowMinPct}% above the start`} /><div className="text-xs text-mute mt-1.5">Lets someone buy at once, until the first bid{f.aReserve ? ' reaches the reserve' : ''}.</div></div>
              </div>
              <div className="bg-surface-muted rounded-xl p-4 text-sm leading-relaxed text-ink-soft flex gap-3"><Icon name="info" size={20} />The winner pays within {AUCTION.payHours} hours{['home', 'land', 'vehicle'].includes(cat) ? ' through IsokoX Protect, which holds the money until handover' : ''}. If they don&apos;t, we offer it to the next bidder. You can&apos;t bid on your own item.</div>
              {['home', 'land', 'vehicle'].includes(cat) ? <div className="text-sm text-mute">No auction fee: the winner pays through IsokoX Protect, and you pay its {PROTECT.feePct}% fee (min RWF {PROTECT.feeMin.toLocaleString('en-US')}) from the payout instead.</div> : <AuctionFeeNote start={f.aStart} reserve={f.aReserve} freeUntil={freeUntil} />}
            </div> : <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
              <div><L id="pr">Price (RWF)</L><input id="pr" inputMode="numeric" className="field" value={f.price} disabled={f.onRequest} onChange={(e) => set('price', e.target.value)} placeholder="e.g. 650000" /></div>
              {mode === 'rent' && <div><L id="pu">Rate</L><select id="pu" className="field" value={f.priceUnit} onChange={(e) => set('priceUnit', e.target.value)}><option value="month">per month</option>{nightlyCat ? <option value="night">per night (a stay)</option> : <option value="day">per day</option>}</select></div>}
            </div>}
            {stay && <div className="rounded-2xl border border-line p-5 flex flex-col gap-4">
              <div className="flex gap-3"><Icon name="bed" size={22} /><div><div className="font-semibold">Let by the night</div><div className="text-sm text-mute">Your place shows under Stays. After it goes live, open its calendar from My listings to block nights you are not free.</div></div></div>
              <div className="grid grid-cols-2 gap-4">
                <div><L id="mg">Sleeps up to</L><select id="mg" className="field" value={f.maxGuests} onChange={(e) => set('maxGuests', e.target.value)}><option value="">Choose</option>{Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} guest{n === 1 ? '' : 's'}</option>)}</select></div>
                <div><L id="mn">Minimum stay</L><select id="mn" className="field" value={f.minNights} onChange={(e) => set('minNights', e.target.value)}>{[1, 2, 3, 4, 5, 7, 14, 30].map((n) => <option key={n} value={n}>{n} night{n === 1 ? '' : 's'}</option>)}</select></div>
              </div>
              <div><L id="cx">Cancellation policy</L><select id="cx" className="field" value={f.cancelPolicy} onChange={(e) => set('cancelPolicy', e.target.value)}>{Object.entries(CANCEL_POLICIES).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</select>
                <div className="text-xs text-mute mt-1.5">{CANCEL_POLICIES[f.cancelPolicy as keyof typeof CANCEL_POLICIES]?.summary}</div></div></div>}
            {!(mode === 'sale' && c.auctions && f.format === 'auction') && <label className="flex gap-3 items-center text-body"><input type="checkbox" className="w-[22px] h-[22px]" checked={f.onRequest} onChange={(e) => set('onRequest', e.target.checked)} /> Price on request (don’t show the price)</label>}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
              <div><L id="cn">Name shown to buyers</L><input id="cn" className="field" value={f.contactName} onChange={(e) => set('contactName', e.target.value)} /></div>
              <div><L id="cp">Phone / WhatsApp</L><input id="cp" type="tel" className="field" value={f.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} placeholder="078 …" /></div></div>
            <div className="bg-surface-muted rounded-xl p-4 text-sm leading-relaxed text-ink-soft flex gap-3"><Icon name="info" size={20} />Your number is shown only through the Call and WhatsApp buttons, never in the page text.</div>
          </>)}
          {step === 5 && c.needsVisit && (<>
            <h1 className="text-title font-bold tracking-tight">Book your free verification visit</h1>
            <div className="text-body text-mute leading-relaxed -mt-3">Our team visits, confirms the details and takes professional photos. We aim to visit within {POLICY.visitSlaHours} hours of your booking.</div>
            <div><div className="lbl">Day</div><div className="flex flex-wrap gap-2">{days.map((d) => <button key={d.v} onClick={() => set('visitDate', d.v)} aria-pressed={f.visitDate === d.v} className={'rounded-xl px-4 py-3 text-body font-semibold min-h-[48px] border ' + (f.visitDate === d.v ? 'border-2 border-ink bg-surface-muted' : 'border-line')}>{d.l}</button>)}</div></div>
            <div><div className="lbl">Time</div><div className="flex flex-wrap gap-2">{POLICY.visitSlots.map((s) => <button key={s} onClick={() => set('visitSlot', s)} aria-pressed={f.visitSlot === s} className={'rounded-xl px-4 py-3 text-body font-semibold min-h-[48px] border ' + (f.visitSlot === s ? 'border-2 border-ink bg-surface-muted' : 'border-line')}>{s}</button>)}</div></div>
            <div><L id="ad">Where should we meet you?</L><input id="ad" className="field" value={f.meetAt} onChange={(e) => set('meetAt', e.target.value)} placeholder="Street, sector, landmark" /></div>
            <div className="bg-surface-muted rounded-xl p-4 text-sm leading-loose text-ink-soft"><b className="font-semibold">Have ready:</b> proof of ownership or authorisation, your national ID, and keys to the property.</div>
          </>)}
          {step === 6 && (<>
            <h1 className="text-title font-bold tracking-tight">Choose how to publish</h1>
            <div className="flex flex-col gap-4">
              <button onClick={() => set('premium', false)} aria-pressed={!f.premium} className={box(!f.premium)}><div className="flex justify-between gap-4"><div><div className="text-lg font-semibold">Standard</div><div className="text-sm text-mute mt-1">Listed after verification. Stays live for {POLICY.listingLiveDays} days, free to renew.</div></div><div className="text-lg font-semibold">Free</div></div></button>
              <button onClick={() => set('premium', true)} aria-pressed={f.premium} className={box(f.premium)}><div className="flex justify-between gap-4"><div><div className="text-lg font-semibold flex items-center gap-2"><Icon name="zap" size={20} className="text-primary-deep" sw={2} />Premium Express</div><div className="text-sm text-mute mt-1">Top of results, Urgent or Quick deal tag, fast-track visit. Pay on the next screen.</div></div><div className="text-lg font-semibold whitespace-nowrap">from RWF {PRICING.premium[0].amount.toLocaleString('en-US')}</div></div></button>
            </div>
            <label className="flex gap-3 items-start text-sm leading-relaxed text-ink-soft"><input type="checkbox" className="w-[22px] h-[22px] shrink-0" checked={f.agree} onChange={(e) => set('agree', e.target.checked)} /> I confirm I own this or am authorised to list it, and I accept the <a href="/legal/terms" target="_blank" className="underline">Terms of Use</a> and <a href="/legal/sellers" target="_blank" className="underline">Seller Terms</a>.</label>
          </>)}
          {err && <div role="alert" className="text-sm text-danger bg-danger-soft rounded-lg px-3 py-2">{err}</div>}
          <div className="flex justify-between items-center border-t border-line pt-5 mt-2">
            <button onClick={back} disabled={step === 1} className="underline text-base font-semibold min-h-[48px] px-2 disabled:opacity-30">Back</button>
            {cur < total ? <button onClick={next} className="btn btn-dark !px-8 !min-h-[52px] text-base">Continue</button> : <button onClick={publish} disabled={busy} className="btn btn-primary !px-8 !min-h-[52px] text-base">{busy ? 'Submitting…' : f.premium ? 'Submit and promote' : 'Submit listing'}</button>}
          </div>
        </section>
        <aside className="flex-[0_1_360px] min-w-[300px] flex flex-col gap-3">
          <div className="text-sm font-semibold text-mute">Preview</div>
          <article className="border border-line rounded-2xl p-4 flex flex-col gap-3 shadow-card">
            <div className="aspect-[4/3] rounded-xl bg-primary-mist flex items-center justify-center relative overflow-hidden">{photos[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={photos[0]} alt="" className="w-full h-full object-cover" /> : <Icon name={c.icon} size={64} sw={1} className="opacity-35" />}
              <span className="absolute left-2.5 top-2.5 bg-surface rounded-full px-2.5 py-1 text-xs font-semibold">{mode === 'sale' && c.auctions && f.format === 'auction' ? 'Auction' : f.premium ? 'Premium' : 'Verified after visit'}</span></div>
            <div><div className="flex justify-between"><span className="text-body font-semibold">{f.district}{f.sector ? `, ${f.sector}` : ''}</span><span className="text-small text-mute">{mode === 'rent' ? 'For rent' : 'For sale'}</span></div>
              <div className="text-body text-mute">{f.title || c.name}</div><div className="mt-1 text-body"><b className="font-semibold">{mode === 'sale' && c.auctions && f.format === 'auction' ? (f.aStart ? `RWF ${f.aStart}` : 'RWF [starting bid]') : f.onRequest ? 'Price on request' : f.price ? 'RWF ' + Number(f.price.replace(/\D/g, '') || 0).toLocaleString('en-US') : 'RWF [price]'}</b> {mode === 'rent' ? (f.priceUnit === 'night' ? '/ night' : f.priceUnit === 'day' ? '/ day' : '/ month') : ''}</div></div>
          </article>
          <div className="text-small text-mute leading-relaxed">This is how your listing will look in search results.</div>
        </aside>
      </div>
    </div>
  );
}
