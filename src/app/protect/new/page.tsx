import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { Photo } from '@/components/ListingCard';
import { ProtectTotal } from '@/components/ProtectTotal';
import { requireUser } from '@/lib/session';
import { liveCond } from '@/lib/listings';
import { PRICING, PROTECT, protectMode } from '@/lib/config';
import { rwf, unitLabel } from '@/lib/util';
import { activeDealFor, PROTECT_STEPS as STEPS } from '@/lib/protect';
import { listingVehicleName } from '@/lib/vehicle';
import { startDeal } from '../actions';

const ERR: Record<string, string> = {
  amount: `Enter an amount between ${rwf(PROTECT.minAmount)} and ${rwf(PROTECT.maxAmount)}.`, date: 'Choose a handover date within the next 90 days.',
  phone: 'Choose how you pay and enter your Mobile Money number.', agree: 'Please confirm you have agreed the amount and date with the owner.',
  own: 'This is your own listing.', listing: 'Protected payments are not available for this listing.', off: 'Protected payments are not open yet.',
};

export default async function NewDeal({ searchParams }: { searchParams: Promise<{ ref?: string; error?: string }> }) {
  const sp = await searchParams;
  const u = await requireUser(`/protect/new?ref=${sp.ref ?? ''}`);
  const l = await db.query.listings.findFirst({ where: and(eq(schema.listings.ref, sp.ref ?? ''), liveCond()), with: { photos: { limit: 1 } } });
  if (!l || !PROTECT.categories.includes(l.category) || protectMode() !== 'live') notFound();
  const existing = await activeDealFor(l.id, u.id);
  if (existing) redirect(`/protect/${existing.id}`);
  const rent = l.mode === 'rent';
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const name = l.category === 'vehicle' ? listingVehicleName(l) : l.title;
  return (
    <Shell><main className="max-w-[1080px] mx-auto px-5 md:px-10 pt-6 pb-16">
      <Link href={`/listings/${l.ref}`} className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />Back to listing</Link>
      <h1 className="text-[30px] md:text-[34px] font-bold tracking-tight mt-1">{rent ? 'Pay rent safely' : 'Reserve with a protected deposit'}</h1>
      <p className="text-[#484848] mt-1 max-w-[620px]">IsokoX holds your money until you have the keys and everything matches the listing.</p>
      {sp.error && ERR[sp.error] && <div role="alert" className="mt-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm max-w-[620px]">{ERR[sp.error]}</div>}

      <div className="grid lg:grid-cols-[1fr_380px] gap-10 mt-8 items-start">
        <form action={startDeal} className="flex flex-col gap-8 order-2 lg:order-1"><input type="hidden" name="ref" value={l.ref} />
          <section className="flex flex-col gap-5">
            <h2 className="text-xl font-semibold">1. What you agreed with the owner</h2>
            <ProtectTotal initial={rent ? l.price : null} feePct={PROTECT.feePct} feeMin={PROTECT.feeMin} min={PROTECT.minAmount} max={PROTECT.maxAmount}
              label={rent ? 'Amount (rent, and deposit if any)' : 'Reservation deposit'} hint={rent ? 'Usually the first month, plus the deposit you agreed.' : 'The deposit you agreed to hold the item until handover.'} />
            <div className="grid sm:grid-cols-2 gap-4">
              <div><label className="lbl" htmlFor="hd">{rent ? 'Move-in date' : 'Handover date'}</label><input id="hd" name="handoverDate" type="date" min={tomorrow} required className="field" /></div>
            </div>
            <div><label className="lbl" htmlFor="m">Message to the owner <span className="text-mute font-normal">(optional)</span></label><textarea id="m" name="message" rows={3} maxLength={500} placeholder="e.g. As agreed on the phone: first month plus one month deposit." className="field" /></div>
          </section>
          <section className="flex flex-col gap-5 border-t border-line pt-8">
            <h2 className="text-xl font-semibold">2. Pay</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><label className="lbl" htmlFor="pm">Pay with</label><select id="pm" name="method" className="field">{PRICING.methods.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select></div>
              <div><label className="lbl" htmlFor="ph">Mobile Money number</label><input id="ph" name="phone" type="tel" required defaultValue={u.phone ?? ''} placeholder="078 123 4567" className="field" /><div className="text-xs text-mute mt-1.5">You will get a prompt on this phone to approve. Refunds go back here.</div></div>
            </div>
            <label className="flex items-start gap-3 text-[15px] cursor-pointer"><input type="checkbox" name="agree" required className="mt-1 w-5 h-5 accent-[#222]" />I have agreed this amount and date with the owner. I understand IsokoX holds the money and pays the owner after I confirm the handover, or {PROTECT.releaseHours} hours after the handover date if I don&apos;t report a problem, under the <a href="/legal/protect" target="_blank" className="underline">IsokoX Protect Terms</a>.</label>
            <button className="btn btn-primary self-start !px-8"><Icon name="shield" size={18} stroke="#fff" sw={2} />Pay and hold safely</button>
          </section>
        </form>

        <aside className="order-1 lg:order-2 lg:sticky lg:top-4 flex flex-col gap-4">
          <div className="card p-5 flex gap-4"><div className="w-24 h-24 rounded-xl overflow-hidden shrink-0"><Photo l={l} size={32} /></div>
            <div className="min-w-0"><div className="font-semibold leading-snug">{name}</div><div className="text-sm text-mute mt-0.5">{l.district}{l.sector ? `, ${l.sector}` : ''} · Ref {l.ref}</div><div className="text-sm mt-1.5"><b>{rwf(l.price)}</b> {unitLabel(l.priceUnit)}</div>{l.verified && <div className="text-xs font-semibold mt-1.5 flex items-center gap-1 text-[#0B5D33]"><Icon name="shield" size={12} sw={2.4} />Visited by IsokoX</div>}</div></div>
          <div className="card p-5"><h2 className="font-semibold mb-3 flex items-center gap-2"><Icon name="shield" size={18} sw={2} />How IsokoX Protect works</h2>
            <ol className="flex flex-col gap-3">{STEPS.map(([t, d], i) => <li key={t} className="flex gap-3"><span className="w-6 h-6 shrink-0 rounded-full bg-ink text-white grid place-items-center text-xs font-semibold">{i + 1}</span><div><div className="text-sm font-semibold">{t}</div><div className="text-sm text-mute leading-snug">{d}</div></div></li>)}</ol></div>
        </aside>
      </div>
    </main></Shell>
  );
}
