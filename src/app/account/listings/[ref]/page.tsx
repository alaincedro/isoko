import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { PhotoUploader } from '@/components/Uploaders';
import { requireUser } from '@/lib/session';
import { DISTRICTS, MAX_GUESTS, NIGHTLY_LISTING_CATS, POLICY } from '@/lib/config';
import { catBySlug, loadCatalog } from '@/lib/catalog';
import { parseJson } from '@/lib/util';
import { ATTR_FIELDS, currentData, needsReview, type EditData } from '@/lib/listingEdits';
import { cancelEdit, removeListing, saveListing } from '../../actions';
import { PolicyPick } from '@/components/PolicyPick';

const ERR: Record<string, string> = {
  title: 'Give your listing a title of at least 5 characters.', district: 'Choose a district.', phone: 'Enter a valid Rwandan phone number, e.g. 078 123 4567.',
  name: 'Enter the name buyers will see.', guests: 'Say how many guests the place sleeps.', price: 'Enter a price, or tick "Price on request".', mode: 'This category cannot be listed that way.',
};

export default async function EditListing({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ error?: string }> }) {
  await loadCatalog();
  const { ref } = await params; const sp = await searchParams;
  const u = await requireUser(`/account/listings/${ref}`);
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, u.id))).limit(1);
  if (!l || l.status === 'REMOVED') notFound();
  const photos = await db.select({ url: schema.photos.url }).from(schema.photos).where(eq(schema.photos.listingId, l.id)).orderBy(asc(schema.photos.position));
  const [edit] = await db.select().from(schema.listingEdits).where(eq(schema.listingEdits.listingId, l.id)).orderBy(desc(schema.listingEdits.createdAt)).limit(1);
  const open = edit && ['PENDING', 'REJECTED'].includes(edit.status) ? edit : undefined;
  // Show the owner's latest proposal, so they keep working on it rather than the old version.
  const d: EditData = open ? parseJson<EditData>(open.data, currentData(l, photos)) : currentData(l, photos);
  const cat = catBySlug(l.category) ?? { name: l.category, modes: [l.mode as 'sale' | 'rent'] };
  const review = needsReview(l);
  const lbl = 'lbl'; const fld = 'field';
  const nightly = NIGHTLY_LISTING_CATS.includes(l.category);
  return (
    <Shell><main className="max-w-[760px] mx-auto px-5 pt-8 pb-16">
      <Link href="/account" className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />My listings</Link>
      <h1 className="text-[30px] font-bold tracking-tight mt-1">Edit listing</h1>
      <div className="text-sm text-mute mt-1">{cat.name} · Ref {l.ref} · <Link href={`/listings/${l.ref}`} className="underline">View listing</Link></div>

      <div className="flex flex-col gap-3 mt-6">
        {open?.status === 'PENDING' && <div role="status" className="rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-3"><span><b>Your changes are waiting for approval.</b> Buyers still see the current version. Saving again replaces the changes you sent.</span>
          <form action={cancelEdit}><input type="hidden" name="ref" value={l.ref} /><button className="font-semibold underline">Withdraw changes</button></form></div>}
        {open?.status === 'REJECTED' && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm"><b>Our team did not approve your last changes:</b> {open.note} Fix them below and save to send them again.</div>}
        {l.needsInfoNote && <div className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm"><b>Our team asked:</b> {l.needsInfoNote}</div>}
        {sp.error && ERR[sp.error] && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{ERR[sp.error]}</div>}
        {review && !open && <div className="rounded-xl bg-wash px-4 py-3 text-sm text-[#484848] flex gap-3"><Icon name="shield" size={18} className="shrink-0 mt-0.5" />This listing is public. To keep listings trustworthy, our team checks changes before buyers see them. Your listing stays online meanwhile.</div>}
      </div>

      <form action={saveListing} className="mt-6 flex flex-col gap-7"><input type="hidden" name="ref" value={l.ref} />
        <section className="card p-6 md:p-8"><PhotoUploader name="photos" initial={d.photos} max={POLICY.maxPhotos} label="Photos" hint={`Up to ${POLICY.maxPhotos}. The first photo is the cover.`} /></section>

        <section className="card p-6 md:p-8 flex flex-col gap-5">
          <h2 className="text-lg font-semibold">Details</h2>
          {cat.modes.length > 1 && <fieldset><legend className={lbl}>Listed for</legend><div className="flex gap-3">{cat.modes.map((m) => (
            <label key={m} className="cursor-pointer rounded-full border border-line px-5 min-h-[44px] inline-flex items-center text-[15px] font-semibold has-[:checked]:bg-ink has-[:checked]:text-white has-[:checked]:border-ink"><input type="radio" name="mode" value={m} defaultChecked={d.mode === m} className="sr-only" />{m === 'rent' ? 'Rent' : 'Sale'}</label>))}</div></fieldset>}
          {cat.modes.length === 1 && <input type="hidden" name="mode" value={cat.modes[0]} />}
          <div><label className={lbl} htmlFor="t">Title</label><input id="t" name="title" required minLength={5} maxLength={100} defaultValue={d.title} className={fld} /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={lbl} htmlFor="di">District</label><select id="di" name="district" defaultValue={d.district} className={fld}>{DISTRICTS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div><label className={lbl} htmlFor="se">Sector <span className="text-mute font-normal">(optional)</span></label><input id="se" name="sector" defaultValue={d.sector ?? ''} className={fld} /></div>
          </div>
          {l.category === 'home' && <div className="grid grid-cols-3 gap-4">
            <div><label className={lbl} htmlFor="bd">Bedrooms</label><input id="bd" name="bedrooms" inputMode="numeric" defaultValue={d.bedrooms ?? ''} className={fld} /></div>
            <div><label className={lbl} htmlFor="ba">Bathrooms</label><input id="ba" name="bathrooms" inputMode="numeric" defaultValue={d.bathrooms ?? ''} className={fld} /></div>
            <div><label className={lbl} htmlFor="sz">Size (m²)</label><input id="sz" name="sizeSqm" inputMode="numeric" defaultValue={d.sizeSqm ?? ''} className={fld} /></div></div>}
          {l.category === 'land' && <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={lbl} htmlFor="sz">Size (m²)</label><input id="sz" name="sizeSqm" inputMode="numeric" defaultValue={d.sizeSqm ?? ''} className={fld} /></div>
            <div><label className={lbl} htmlFor="td">Title deed ready?</label><select id="td" name="attr_titleDeed" defaultValue={d.attrs.titleDeed ?? ''} className={fld}><option value="">Not sure</option><option value="yes">Yes</option></select></div></div>}
          {l.category === 'vehicle' && <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">{ATTR_FIELDS.vehicle.map(([k, label]) => (
            <div key={k}><label className={lbl} htmlFor={k}>{label}</label><input id={k} name={'attr_' + k} defaultValue={d.attrs[k] ?? ''} className={fld} /></div>))}</div>}
          {(l.category === 'electronics' || l.category === 'furniture') && <div><label className={lbl} htmlFor="cd">Condition</label><select id="cd" name="attr_condition" defaultValue={d.attrs.condition ?? ''} className={fld}><option value="">Choose</option>{['New', 'Like new', 'Good', 'Fair'].map((x) => <option key={x}>{x}</option>)}</select></div>}
          <div><label className={lbl} htmlFor="ds">Description</label><textarea id="ds" name="description" rows={6} maxLength={2000} defaultValue={d.description} className={fld} /><div className="text-xs text-mute mt-1.5">Don&apos;t put phone numbers in the description. Buyers contact you through the buttons on your listing.</div></div>
        </section>

        <section className="card p-6 md:p-8 flex flex-col gap-5">
          <h2 className="text-lg font-semibold">Price and contact</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={lbl} htmlFor="p">Price (RWF)</label><input id="p" name="price" inputMode="numeric" defaultValue={d.price?.toLocaleString('en-US') ?? ''} className={fld} /></div>
            {cat.modes.includes('rent') && <div><label className={lbl} htmlFor="pu">Rent is per</label><select id="pu" name="priceUnit" defaultValue={['day', 'night'].includes(d.priceUnit) ? d.priceUnit : 'month'} className={fld}><option value="month">Month</option>{nightly && <option value="night">Night (a stay)</option>}<option value="day">Day</option></select><div className="text-xs text-mute mt-1.5">Used when the listing is for rent.{nightly ? ' Per night or per day shows it under Stays.' : ''}</div></div>}
          </div>
          {nightly && <div className="stay-only stay-listing"><div className="flex flex-col gap-5"><div className="grid sm:grid-cols-2 gap-4">
            <div><label className={lbl} htmlFor="mg">Sleeps up to</label><select id="mg" name="maxGuests" defaultValue={d.maxGuests ?? ''} className={fld}><option value="">Choose</option>{Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} guest{n === 1 ? '' : 's'}</option>)}</select></div>
            <div><label className={lbl} htmlFor="mn">Minimum stay</label><select id="mn" name="minNights" defaultValue={d.minNights ?? 1} className={fld}>{[1, 2, 3, 4, 5, 7, 14, 30].map((n) => <option key={n} value={n}>{n} night{n === 1 ? '' : 's'}</option>)}</select></div></div>
          <PolicyPick value={d.cancelPolicy} /></div></div>}
          <label className="flex items-center gap-3 text-[15px] cursor-pointer"><input type="checkbox" name="onRequest" defaultChecked={d.price == null} className="w-5 h-5 accent-[#222]" />Price on request</label>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={lbl} htmlFor="cn">Name shown</label><input id="cn" name="contactName" required defaultValue={d.contactName} className={fld} /></div>
            <div><label className={lbl} htmlFor="cp">Phone</label><input id="cp" name="contactPhone" type="tel" required defaultValue={d.contactPhone} className={fld} /><div className="text-xs text-mute mt-1.5">Used by the Call and WhatsApp buttons. Never shown on the page.</div></div>
          </div>
        </section>
        <div className="flex gap-3 items-center"><button className="btn btn-primary !px-8">{review ? 'Send changes for approval' : 'Save changes'}</button><Link href="/account" className="btn btn-soft">Cancel</Link></div>
      </form>
      <form action={removeListing} className="mt-10 border-t border-line pt-6"><input type="hidden" name="ref" value={l.ref} /><button className="text-sm font-semibold underline text-[#8C1D18]">Delete this listing</button></form>
    </main></Shell>
  );
}
