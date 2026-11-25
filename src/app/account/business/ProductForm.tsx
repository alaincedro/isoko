import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { PhotoUploader } from '@/components/Uploaders';
import { productPhotos, productSpecs } from '@/lib/business';
import { MAX_GUESTS, POLICY, PRODUCT_UNITS } from '@/lib/config';
import { activeCats, activeSubs, catBySlug, spaceCats } from '@/lib/catalog';
import type { Business, Product } from '@/db/schema';
import { saveProduct } from './actions';
import { PolicyPick } from '@/components/PolicyPick';

const ERR: Record<string, string> = {
  title: 'Give the product a title of at least 3 characters.', category: 'Choose a category.', price: 'Enter a price, or tick "Price on request".',
  limit: `You have reached ${POLICY.businessFreeProducts} live products on the free plan. Hide one, or upgrade to Pro for unlimited products.`, removed: 'Isoko staff removed this product, so it cannot be edited.',
};
// Suggestions per sector so sellers write complete, comparable spec sheets.
const SPEC_HINT: Record<string, string> = { electronics: 'Storage: 256 GB\nWarranty: 12 months', vehicle: 'Model: RAV4\nYear: 2017\nMileage: 74,000 km\nFuel: Petrol', home: 'Bedrooms: 3\nPlot: 400 m²', hotels: 'Guests: 2\nBreakfast: Included', furniture: 'Material: Mahogany\nSize: 140 x 70 cm', construction: 'Weight: 50 kg\nDelivery: Kigali', restaurants: 'Serves: 2\nSpicy: Mild' };

/** Show "Rooms and stays" only while a Stays category and a nightly or daily unit are picked (CSS :has, no JS). */
const stayCss = (slugs: string[]) => slugs.filter((x) => /^[a-z0-9-]+$/.test(x)).flatMap((x) => ['night', 'day'].map((u) =>
  `form:has(select[name="category"] option[value^="${x}|"]:checked):has(select[name="priceUnit"] option[value="${u}"]:checked) .stay-only.stay-product{display:flex}`)).join('\n');

export function ProductForm({ b, p, error }: { b: Business; p?: Product; error?: string }) {
  const cats = activeCats().filter((c) => activeSubs(c).length);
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
          <PhotoUploader name="photos" initial={p ? productPhotos(p) : []} max={POLICY.productMaxPhotos} label="Photos" hint={`Up to ${POLICY.productMaxPhotos}. The first one is the main photo. Plain background and good light sell best; large phone photos are fine.`} shape="square" />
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
          <div className="grid sm:grid-cols-[1fr_1fr_1fr] gap-4">
            <div><label className="lbl" htmlFor="pr">Price (RWF)</label><input id="pr" name="price" inputMode="numeric" defaultValue={p?.price?.toLocaleString('en-US') ?? ''} placeholder="0" className="field" /></div>
            <div><label className="lbl" htmlFor="u">Unit</label><select id="u" name="priceUnit" defaultValue={p?.priceUnit ?? 'once'} className="field">{PRODUCT_UNITS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></div>
            <div><label className="lbl" htmlFor="mo">Minimum order <span className="text-mute font-normal">(optional)</span></label><input id="mo" name="minOrder" inputMode="numeric" defaultValue={p?.minOrder ?? ''} placeholder="1" className="field" /></div>
          </div>
          <label className="flex items-center gap-3 text-[15px] cursor-pointer"><input type="checkbox" name="onRequest" defaultChecked={!!p && p.price == null} className="w-5 h-5 accent-[#222]" />Price on request</label>
          {b.plan === 'pro' ? <label className="flex items-start gap-3 text-[15px] cursor-pointer"><input type="checkbox" name="featured" defaultChecked={p?.featured} className="mt-0.5 w-5 h-5 accent-[#222]" /><span>Feature this product<span className="block text-sm text-mute">Shown first on your store and in Featured products. Up to 6.</span></span></label>
            : <div className="text-sm text-mute">Pro sellers can feature up to 6 products at the top of their store and on the Businesses page.</div>}
        </section>
        {spaceCats('stays').length > 0 && <style>{stayCss(spaceCats('stays').map((c) => c.slug))}</style>}
        {spaceCats('stays').length > 0 && <section className="stay-only stay-product card p-6 md:p-8 flex-col gap-5">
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
