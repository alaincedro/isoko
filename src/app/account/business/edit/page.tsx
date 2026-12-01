import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { PhotoUploader } from '@/components/Uploaders';
import { requireUser } from '@/lib/session';
import { myBusiness } from '@/lib/business';
import { DISTRICTS, FOOD, STAY_FEE_MODELS, protectMode } from '@/lib/config';
import { foodOf } from '@/lib/food';
import { hasTool, loadCatalog, spaceOf } from '@/lib/catalog';
import { updateBusinessProfile } from '../actions';

export default async function EditBusiness({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await requireUser('/account/business/edit');
  const b = await myBusiness(u.id);
  await loadCatalog();
  if (!b || b.status !== 'APPROVED') redirect('/account?tab=business');
  const sp = await searchParams;
  return (
    <Shell><main className="max-w-[760px] mx-auto px-5 pt-8 pb-16">
      <Link href="/account?tab=business" className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />My business</Link>
      <h1 className="text-[30px] font-bold tracking-tight mt-1">Edit store page</h1>
      <p className="text-[#484848] mt-1">Name, sector and registration details were verified. To change them, contact IsokoX support.</p>
      {sp.error === 'phone' && <div role="alert" className="mt-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Enter a valid Rwandan business phone, e.g. 078 123 4567.</div>}
      <form action={updateBusinessProfile} className="mt-7 card p-6 md:p-8 flex flex-col gap-6">
        <div className="grid sm:grid-cols-[160px_1fr] gap-6">
          <PhotoUploader name="logoUrl" initial={b.logoUrl ? [b.logoUrl] : []} max={1} label="Logo" shape="square" />
          <PhotoUploader name="coverUrl" initial={b.coverUrl ? [b.coverUrl] : []} max={1} label="Cover photo" hint="Wide photo of your shop, team or products." />
        </div>
        <div><label className="lbl" htmlFor="a">About</label><textarea id="a" name="about" rows={4} maxLength={1000} defaultValue={b.about} className="field" /></div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="lbl" htmlFor="ad">Street address</label><input id="ad" name="address" defaultValue={b.address} className="field" /></div>
          <div><label className="lbl" htmlFor="h">Opening hours</label><input id="h" name="hours" defaultValue={b.hours} placeholder="Mon to Sat, 8:00 to 18:00" className="field" /></div>
          <div><label className="lbl" htmlFor="p">Business phone</label><input id="p" name="phone" type="tel" required defaultValue={b.phone} className="field" /><div className="text-xs text-mute mt-1.5">Used by the Call and WhatsApp buttons. Never printed on the page.</div></div>
        </div>
        {spaceOf(b.sector) === 'stays' && <fieldset className="border-t border-line pt-6"><legend className="text-lg font-semibold">Booking fee for your rooms</legend>
          <p className="text-sm text-mute mt-1 mb-4">How IsokoX’s fee is shared when guests book a room online. Applies to new bookings.</p>
          <div className="flex flex-col gap-3">{STAY_FEE_MODELS.map((m) => (
            <label key={m.key} className="flex items-start gap-3 rounded-xl border border-line p-4 cursor-pointer has-[:checked]:border-ink has-[:checked]:border-2"><input type="radio" name="stayFeeModel" value={m.key} defaultChecked={b.stayFeeModel === m.key} className="mt-1 w-5 h-5 accent-[#222]" /><span><span className="block font-semibold">{m.label}</span><span className="block text-sm text-mute">{m.hint}</span></span></label>))}</div>
        </fieldset>}
        {hasTool(b.sector, 'menu') && (() => { const f = foodOf(b); const box = 'cursor-pointer rounded-full border border-line px-3.5 min-h-[40px] inline-flex items-center text-sm font-semibold has-[:checked]:bg-ink has-[:checked]:text-white has-[:checked]:border-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2'; return (
          <fieldset id="food" className="border-t border-line pt-6 flex flex-col gap-5 scroll-mt-4"><legend className="text-lg font-semibold">Food orders</legend>
            <p className="text-sm text-mute -mt-3">Customers build an order from your menu and send it to your WhatsApp. You confirm it, deliver with your own rider or have it ready for pickup, and take payment as you do today.</p>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="lbl" htmlFor="fo">Opens at</label><input id="fo" name="food_opens" type="time" defaultValue={f.opens} required className="field" /></div>
              <div><label className="lbl" htmlFor="fc">Closes at</label><input id="fc" name="food_closes" type="time" defaultValue={f.closes} required className="field" /><div className="text-xs text-mute mt-1.5">Earlier than opening means after midnight.</div></div>
            </div>
            <div><div className="lbl">Open on</div><div className="flex flex-wrap gap-2">{FOOD.days.map((d, i) => <label key={d} className={box}><input type="checkbox" name="food_open_day" value={i} defaultChecked={!f.closedDays.includes(i)} className="sr-only" />{d}</label>)}</div></div>
            <div className="flex flex-wrap gap-2"><label className={box}><input type="checkbox" name="food_pickup" defaultChecked={f.pickup} className="sr-only" />Pickup</label><label className={box}><input type="checkbox" name="food_delivery" defaultChecked={f.delivery} className="sr-only" />Delivery</label></div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div><label className="lbl" htmlFor="ff">Delivery fee (RWF)</label><input id="ff" name="food_fee" inputMode="numeric" defaultValue={f.fee ?? ''} placeholder="e.g. 1,500" className="field" /></div>
              <div><label className="lbl" htmlFor="fm">Delivery time (min)</label><input id="fm" name="food_mins" inputMode="numeric" defaultValue={f.mins ?? ''} placeholder="e.g. 40" className="field" /></div>
              <div><label className="lbl" htmlFor="fn">Minimum order (RWF)</label><input id="fn" name="food_min" inputMode="numeric" defaultValue={f.minOrder ?? ''} placeholder="Optional" className="field" /></div>
            </div>
            <div><div className="lbl">Delivers to</div><div className="flex flex-wrap gap-2">{DISTRICTS.map((d) => <label key={d} className={box}><input type="checkbox" name="food_district" value={d} defaultChecked={f.districts.includes(d)} className="sr-only" />{d}</label>)}</div></div>
            <div className="rounded-2xl border border-line p-4 flex flex-col gap-3">
              <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" name="food_paynow" defaultChecked={!!f.payNow} className="mt-1 w-5 h-5 accent-[#222]" />
                <span><span className="block font-semibold">Accept Mobile Money on IsokoX (Pay now)</span><span className="block text-sm text-mute">Customers pay when they order, so no fake orders. You accept within {FOOD.acceptMinutes} minutes and the money reaches you at once, less a {FOOD.payFeePct}% fee (min RWF {FOOD.payFeeMin}). If you don&apos;t answer, the customer is refunded. WhatsApp orders stay available.{protectMode() === 'live' ? '' : ' Shows to customers once payments on IsokoX are switched on.'}</span></span></label>
              <div className="max-w-[320px]"><label className="lbl" htmlFor="fpo">Mobile Money number for payouts</label><input id="fpo" name="food_payout" type="tel" inputMode="tel" defaultValue={f.payoutPhone ?? ''} placeholder="Your store phone if empty" className="field" /></div>
            </div>
          </fieldset>); })()}
        <button className="btn btn-primary self-start">Save store page</button>
      </form></main></Shell>
  );
}
