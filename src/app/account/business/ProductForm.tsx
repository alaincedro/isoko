import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { PhotoUploader } from '@/components/Uploaders';
import { productPhotos, productSpecs } from '@/lib/business';
import { AUCTION, BUSINESS_TOOLS, MAX_GUESTS, POLICY, PRODUCT_UNITS, auctionFreeUntil, inAuctionLaunchOffer, unitsFor } from '@/lib/config';
import { AuctionFeeNote } from '@/components/AuctionFeeNote';
import { AuctionQuickSetup } from '@/components/AuctionQuickSetup';
import { activeCats, activeSubs, catBySlug, catLabel, spaceCats, toolsOf } from '@/lib/catalog';
import type { Auction, Business, Product } from '@/db/schema';
import { AUCTION_STATUS, fmtEnd } from '@/lib/auctions';
import { rwf } from '@/lib/util';
import { saveProduct } from './actions';
import { PolicyPick } from '@/components/PolicyPick';

const ERR: Record<string, string> = {
  title: 'Give the product a title of at least 3 characters.', category: 'Choose a category.', price: 'Enter a price, or tick "Price on request".',
  auction: `Check the auction: a starting bid of at least RWF ${AUCTION.minStart.toLocaleString('en-US')}, a reserve above the starting bid, and Buy It Now at least ${AUCTION.buyNowMinPct}% above the start and not below the reserve.`,
  limit: `You have reached ${POLICY.businessFreeProducts} live products on the free plan. Hide one, or upgrade to Pro for unlimited products.`, removed: 'IsokoX staff removed this product, so it cannot be edited.',
};
// Suggestions per sector so sellers write complete, comparable spec sheets.
const SPEC_HINT: Record<string, string> = { electronics: 'Storage: 256 GB\nWarranty: 12 months', vehicle: 'Model: RAV4\nYear: 2017\nMileage: 74,000 km\nFuel: Petrol', home: 'Bedrooms: 3\nPlot: 400 m²', hotels: 'Guests: 2\nBreakfast: Included', furniture: 'Material: Mahogany\nSize: 140 x 70 cm', construction: 'Weight: 50 kg\nDelivery: Kigali', restaurants: 'Serves: 2\nSpicy: Mild' };

/** Show "Rooms and stays" only while a Stays category and a nightly or daily unit are picked (CSS :has, no JS). */
const stayCss = (slugs: string[]) => slugs.filter((x) => /^[a-z0-9-]+$/.test(x)).flatMap((x) => ['night', 'day'].map((u) =>
  `form:has(select[name="category"] option[value^="${x}|"]:checked):has(select[name="priceUnit"] option[value="${u}"]:checked) .stay-only.stay-product{display:flex}`)).join('\n');

/** Auction fields show only while "Auction" is picked (CSS :has, no JS). */
const AUCTION_CSS = 'form:has(input[name="format"][value="auction"]:checked) .auction-only{display:grid} form:has(input[name="format"][value="auction"]:checked) .fixed-only{display:none}';

export function ProductForm({ b, p, error, auction, format }: { b: Business; p?: Product; error?: string; auction?: Auction | null; format?: string }) {
  const running = !!auction && ['SCHEDULED', 'LIVE', 'AWAITING_PAYMENT', 'OFFERED'].includes(auction.status);
  const cats = activeCats().filter((c) => activeSubs(c).length);
  // Tools come from the business's main category (Admin → Categories → Business tools). An existing product keeps its unit and minimum order.
  const tools = toolsOf(b.sector);
  const units = PRODUCT_UNITS.filter((u) => unitsFor(tools).includes(u.key) || u.key === p?.priceUnit);
  const canAuction = tools.includes('auctions'), bulk = tools.includes('bulk') || !!p?.minOrder, stays = tools.includes('stays');
  const current = p ? `${p.sector}|${p.category}` : (catBySlug(b.sector)?.active ? `${b.sector}|${activeSubs(catBySlug(b.sector)!)[0]?.name ?? ''}` : undefined);
  const hintKey = p?.sector ?? b.sector;
  const specs = p ? productSpecs(p).map(([k, v]) => `${k}: ${v}`).join('\n') : '';
  return (
    <Shell><main className="max-w-[760px] mx-auto px-5 pt-8 pb-16">
      <Link href="/account?tab=products" className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />Products</Link>
      <h1 className="text-[30px] font-bold tracking-tight mt-1">{p ? 'Edit product' : 'Add a product'}</h1>
      <p className="text-[#484848] mt-1">Listed under {b.name}. It goes live on your store as soon as you save.</p>
      {error && ERR[error] && <div role="alert" className="mt-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{ERR[error]}</div>}
      <form action={saveProduct} className="mt-7 flex flex-col gap-7">
        {p && <input type="hidden" name="ref" value={p.ref} />}
        <section className="card p-6 md:p-8 flex flex-col gap-5">
          <PhotoUploader name="photos" initial={p ? productPhotos(p) : []} max={POLICY.productMaxPhotos} label="Photos" hint={`Up to ${POLICY.productMaxPhotos}. The first one is the cover; drag to reorder. Plain background and good light sell best; large phone photos are fine.`} shape="square" />
        </section>
        <section className="card p-6 md:p-8 flex flex-col gap-5">
          <div><label className="lbl" htmlFor="t">Title</label><input id="t" name="title" required maxLength={120} defaultValue={p?.title} placeholder="Brand, model and the key detail, e.g. Samsung Galaxy A55, 256 GB" className="field" /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="lbl" htmlFor="c">Category</label><select id="c" name="category" defaultValue={current} className="field">{cats.map((c) => <optgroup key={c.slug} label={c.name}>{activeSubs(c).map((s) => <option key={s.name} value={`${c.slug}|${s.name}`}>{s.name}</option>)}</optgroup>)}</select></div>
            <div><label className="lbl" htmlFor="br">Brand <span className="text-mute font-normal">(optional)</span></label><input id="br" name="brand" maxLength={60} defaultValue={p?.brand ?? ''} className="field" /></div>
            {cats.some((c) => c.condition) && <div><label className="lbl" htmlFor="co">Condition <span className="text-mute font-normal">(where it applies)</span></label><select id="co" name="condition" defaultValue={p?.condition ?? 'new'} className="field"><option value="new">New</option><option value="used">Used</option><option value="refurbished">Refurbished</option></select></div>}
            <div><label className="lbl" htmlFor="st">Availability</label><select id="st" name="stock" defaultValue={p?.stock ?? 'in_stock'} className="field"><option value="in_stock">In stock</option><option value="made_to_order">Made to order</option><option value="out_of_stock">Out of stock</option></select></div>
          </div>
          <div><label className="lbl" htmlFor="d">Description</label><textarea id="d" name="description" rows={5} maxLength={3000} defaultValue={p?.description} placeholder="What is included, delivery, warranty, how to order" className="field" /></div>
          <div><label className="lbl" htmlFor="sp">Details <span className="text-mute font-normal">(one per line, Label: value)</span></label><textarea id="sp" name="specs" rows={4} defaultValue={specs} placeholder={SPEC_HINT[hintKey] ?? 'Size: Large\nColour: Black'} className="field font-mono !text-sm" /></div>
        </section>
        <section className="card p-6 md:p-8 flex flex-col gap-5">
          <h2 className="text-lg font-semibold">Price and ordering</h2>
          <p className="text-sm text-mute -mt-3">Tools for {catLabel(b.sector).toLowerCase()} businesses: {['Fixed prices per item', ...BUSINESS_TOOLS.filter((t) => tools.includes(t.key)).map((t) => t.label.toLowerCase())].join(', ')}. <Link href="/account?mode=hosting&tab=business#tools" className="underline">What&apos;s included</Link></p>
          {running ? <div className="rounded-xl bg-wash p-4 text-sm leading-relaxed flex gap-3"><Icon name="gavel" size={20} sw={2} /><span><b>Auction {auction!.ref}: {AUCTION_STATUS[auction!.status].label.toLowerCase()}.</b> {auction!.status === 'LIVE' ? `Current bid ${rwf(auction!.price)}, ${auction!.bidCount} bid${auction!.bidCount === 1 ? '' : 's'}, ends ${fmtEnd(auction!.endsAt!)}.` : ''} The price is set by the bidding, so it can&apos;t be changed here. <Link href={`/auctions/${auction!.id}`} className="underline font-semibold">Open the auction</Link></span></div> : canAuction ? (<>
          <style>{AUCTION_CSS}</style>
          <fieldset id="format" className="scroll-mt-24"><legend className="lbl">Selling format</legend>
            <div className="grid sm:grid-cols-2 gap-3">{([['fixed', 'Fixed price', 'Buyers contact you and order at your price.'], ['auction', 'Auction', 'One item, sold to the highest bidder at a set end time.']] as const).map(([v, l, d]) => (
              <label key={v} className="cursor-pointer rounded-2xl border border-line p-4 has-[:checked]:border-2 has-[:checked]:border-ink has-[:checked]:bg-wash has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
                <input type="radio" name="format" value={v} defaultChecked={v === (format === 'auction' ? 'auction' : 'fixed')} className="sr-only" /><span className="font-semibold flex items-center gap-2">{v === 'auction' && <Icon name="gavel" size={16} sw={2} />}{l}</span><span className="block text-sm text-mute mt-0.5">{d}</span></label>))}</div></fieldset>
          <div className="auction-only hidden sm:grid-cols-2 gap-4">
            <AuctionQuickSetup ids={{ start: 'as', reserve: 'ar', buyNow: 'ab', days: 'ad' }} worth={p?.price} />
            <div><label className="lbl" htmlFor="as">Starting bid (RWF)</label><input id="as" name="auctionStart" inputMode="numeric" placeholder="e.g. 150,000" className="field" /></div>
            <div><label className="lbl" htmlFor="ad">Duration</label><select id="ad" name="auctionDays" defaultValue={AUCTION.defaultDays} className="field">{AUCTION.durations.map((d) => <option key={d} value={d}>{d} day{d === 1 ? '' : 's'}</option>)}</select><div className="text-xs text-mute mt-1.5">Starts when you save. Fixed end, no extension.</div></div>
            <div><label className="lbl" htmlFor="ar">Reserve price <span className="text-mute font-normal">(optional, hidden)</span></label><input id="ar" name="auctionReserve" inputMode="numeric" placeholder="Lowest price you accept" className="field" /></div>
            <div><label className="lbl" htmlFor="ab">Buy It Now <span className="text-mute font-normal">(optional)</span></label><input id="ab" name="auctionBuyNow" inputMode="numeric" placeholder={`${AUCTION.buyNowMinPct}%+ above the start`} className="field" /></div>
            <p className="sm:col-span-2 text-sm text-mute">The winner pays through IsokoX within {AUCTION.payHours} hours; you receive the price less the IsokoX fee below. If they don&apos;t pay, it goes to the next bidder.</p>
            <AuctionFeeNote ids={{ start: 'as', reserve: 'ar' }} pro={b.plan === 'pro'} freeUntil={inAuctionLaunchOffer() ? auctionFreeUntil() : null} />
          </div>
          </>) : null}
          <div className={(running ? 'hidden ' : 'fixed-only ') + 'grid gap-4 ' + (bulk ? 'sm:grid-cols-[1fr_1fr_1fr]' : 'sm:grid-cols-2')}>
            <div><label className="lbl" htmlFor="pr">Price (RWF)</label><input id="pr" name="price" inputMode="numeric" defaultValue={p?.price?.toLocaleString('en-US') ?? ''} placeholder="0" className="field" /></div>
            <div><label className="lbl" htmlFor="u">Unit</label><select id="u" name="priceUnit" defaultValue={p?.priceUnit ?? 'once'} className="field">{units.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></div>
            {bulk && <div><label className="lbl" htmlFor="mo">Minimum order <span className="text-mute font-normal">(optional)</span></label><input id="mo" name="minOrder" inputMode="numeric" defaultValue={p?.minOrder ?? ''} placeholder="1" className="field" /></div>}
            {bulk && (() => { const t = (() => { try { return JSON.parse(p?.tiers ?? '[]') as number[][]; } catch { return []; } })(); return (
              <fieldset className="sm:col-span-2"><legend className="lbl">Bulk prices <span className="text-mute font-normal">(optional: cheaper per unit for bigger orders)</span></legend>
                <div className="flex flex-col gap-2">{[1, 2, 3].map((i) => (
                  <div key={i} className="grid grid-cols-2 gap-2"><input name={`tierQty${i}`} inputMode="numeric" defaultValue={t[i - 1]?.[0] ?? ''} placeholder="From quantity, e.g. 10" aria-label={`Tier ${i} from quantity`} className="field" /><input name={`tierPrice${i}`} inputMode="numeric" defaultValue={t[i - 1]?.[1] ?? ''} placeholder="Price each (RWF)" aria-label={`Tier ${i} price each`} className="field" /></div>))}</div>
              </fieldset>); })()}
          </div>
          {!running && <label className="fixed-only flex items-center gap-3 text-[15px] cursor-pointer"><input type="checkbox" name="onRequest" defaultChecked={!!p && p.price == null} className="w-5 h-5 accent-[#222]" />Price on request</label>}
          {b.plan === 'pro' ? <label className="flex items-start gap-3 text-[15px] cursor-pointer"><input type="checkbox" name="featured" defaultChecked={p?.featured} className="mt-0.5 w-5 h-5 accent-[#222]" /><span>Feature this product<span className="block text-sm text-mute">Shown first on your store and in Featured products. Up to 6.</span></span></label>
            : <div className="text-sm text-mute">Pro sellers can feature up to 6 products at the top of their store and on the Businesses page.</div>}
        </section>
        {stays && spaceCats('stays').length > 0 && <style>{stayCss(spaceCats('stays').map((c) => c.slug))}</style>}
        {stays && spaceCats('stays').length > 0 && <section className="stay-only stay-product card p-6 md:p-8 flex-col gap-5">
          <div className="flex gap-3"><Icon name="bed" size={22} /><div><h2 className="text-lg font-semibold">Rooms and stays</h2><p className="text-sm text-mute mt-0.5">Shown because this is a {spaceCats('stays').map((c) => c.name).join(' / ').toLowerCase()} item priced per night or day. Guests searching for dates only see it when it is free and big enough. Block nights from the calendar after saving.</p></div></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="lbl" htmlFor="mg">Sleeps up to</label><select id="mg" name="maxGuests" defaultValue={p?.maxGuests ?? ''} className="field"><option value="">Not set</option>{Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} guest{n === 1 ? '' : 's'}</option>)}</select></div>
            <div><label className="lbl" htmlFor="mn">Minimum stay</label><select id="mn" name="minNights" defaultValue={p?.minNights ?? 1} className="field">{[1, 2, 3, 4, 5, 7, 14, 30].map((n) => <option key={n} value={n}>{n} night{n === 1 ? '' : 's'}</option>)}</select></div>
          </div>
          <PolicyPick value={p?.cancelPolicy} />
          {p && <Link href={`/account/calendar/product/${p.ref}`} className="btn btn-soft self-start"><Icon name="calendar" size={18} />Open calendar</Link>}
        </section>}
        <button className="btn btn-primary self-start !px-8">{p ? 'Save changes' : 'Publish product'}</button>
      </form></main></Shell>
  );
}
