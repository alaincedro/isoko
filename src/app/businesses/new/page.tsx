import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { DocUploader } from '@/components/Uploaders';
import { requireUser } from '@/lib/session';
import { myBusiness, bizDocs } from '@/lib/business';
import { BUSINESS_TYPES, DISTRICTS, POLICY } from '@/lib/config';
import { activeCats, loadCatalog } from '@/lib/catalog';
import { applyBusiness } from './actions';

const ERR: Record<string, string> = {
  name: 'Enter the trading name and the registered (legal) name.',
  tin: 'Enter the 9-digit TIN / company code shown on your registration certificate.',
  'tin-taken': 'A business with this TIN is already on IsokoX. If it is yours, contact support.',
  phone: 'Enter a valid Rwandan business phone, e.g. 078 123 4567.',
  fields: 'Choose a business type, sector and district.',
  certificate: 'Upload your registration certificate so we can verify the business.',
  authorised: 'Confirm that you are allowed to represent this business.',
};
const STEPS = [['Apply', 'Your details and registration certificate'], ['We check', `Staff verify the documents, usually within ${POLICY.businessReviewHours} h`], ['Go live', 'Your business page opens and you add products']];

export default async function NewBusiness({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await loadCatalog();
  const u = await requireUser('/businesses/new');
  const sp = await searchParams;
  const b = await myBusiness(u.id);
  if (b && !['NEEDS_INFO', 'REJECTED'].includes(b.status)) redirect('/account?tab=business');
  const resubmit = !!b;
  return (
    <Shell active="Businesses"><main className="max-w-[760px] mx-auto px-5 pt-10 pb-16">
      <Link href="/businesses" className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />Businesses</Link>
      <h1 className="text-[32px] md:text-[36px] font-bold tracking-tight mt-2">{resubmit ? 'Update your application' : 'Open a business account'}</h1>
      <p className="text-[17px] text-[#484848] mt-2 leading-relaxed max-w-[600px]">Only registered businesses get a business page. We check your registration before your page and products go public, so buyers know they are dealing with a real company.</p>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-7">{STEPS.map(([t, d], i) => (
        <li key={t} className="card p-4 flex gap-3"><span className="w-7 h-7 shrink-0 rounded-full bg-ink text-white grid place-items-center text-sm font-semibold">{i + 1}</span><div><div className="font-semibold text-[15px]">{t}</div><div className="text-sm text-mute leading-snug mt-0.5">{d}</div></div></li>))}</ol>
      {b?.reviewNote && b.status === 'NEEDS_INFO' && <div role="status" className="mt-6 rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm"><b>Our team asked:</b> {b.reviewNote}</div>}
      {b?.status === 'REJECTED' && <div role="status" className="mt-6 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm"><b>Your last application was not approved.</b> {b.reviewNote}</div>}
      {sp.error && ERR[sp.error] && <div role="alert" className="mt-6 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{ERR[sp.error]}</div>}

      <form action={applyBusiness} className="mt-8 flex flex-col gap-8">
        <section className="card p-6 md:p-8 flex flex-col gap-5">
          <h2 className="text-xl font-semibold">1. About the business</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="lbl" htmlFor="n">Trading name</label><input id="n" name="name" required defaultValue={b?.name} placeholder="Shown to buyers" className="field" /></div>
            <div><label className="lbl" htmlFor="ln">Registered name</label><input id="ln" name="legalName" required defaultValue={b?.legalName} placeholder="As on the certificate" className="field" /></div>
            <div><label className="lbl" htmlFor="t">Business type</label><select id="t" name="businessType" defaultValue={b?.businessType ?? 'company'} className="field">{BUSINESS_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select></div>
            <div><label className="lbl" htmlFor="tin">TIN / company code</label><input id="tin" name="tin" required inputMode="numeric" pattern="[0-9 ]{9,11}" defaultValue={b?.tin ?? ''} placeholder="9 digits" className="field" /></div>
            <div><label className="lbl" htmlFor="s">Main category</label><select id="s" name="sector" defaultValue={b?.sector} className="field">{activeCats().map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select><div className="text-xs text-mute mt-1.5">Shown on your store. You can list products in any category.</div></div>
            <div><label className="lbl" htmlFor="d">District</label><select id="d" name="district" defaultValue={b?.district ?? 'Gasabo'} className="field">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
            <div><label className="lbl" htmlFor="ad">Street address</label><input id="ad" name="address" defaultValue={b?.address} placeholder="e.g. KG 11 Ave, Kimihurura" className="field" /></div>
            <div><label className="lbl" htmlFor="p">Business phone</label><input id="p" name="phone" type="tel" inputMode="tel" required defaultValue={b?.phone ?? u.phone ?? ''} placeholder="078 123 4567" className="field" /><div className="text-xs text-mute mt-1.5">Buyers reach you through Call and WhatsApp buttons. The number is never printed on the page.</div></div>
          </div>
          <div><label className="lbl" htmlFor="a">What you sell</label><textarea id="a" name="about" rows={3} defaultValue={b?.about} maxLength={1000} placeholder="One or two sentences buyers will see on your page" className="field" /></div>
        </section>

        <section className="card p-6 md:p-8 flex flex-col gap-5">
          <div><h2 className="text-xl font-semibold">2. Proof of business</h2><p className="text-sm text-mute mt-1 leading-relaxed">{BUSINESS_TYPES.map((t) => t.doc).join(', or ')}. Files are private: only you and IsokoX staff can open them.</p></div>
          <DocUploader name="documents" initial={b ? bizDocs(b) : []} slots={[
            { label: 'Registration certificate', required: true, hint: 'RDB or RCA certificate, PDF or clear photo' },
            { label: 'Trading licence or VAT certificate', hint: 'Speeds up the review' },
          ]} />
          <div className="grid sm:grid-cols-2 gap-4"><div><label className="lbl" htmlFor="r">Your role</label><select id="r" name="applicantRole" defaultValue={b?.applicantRole || 'Owner'} className="field">{['Owner', 'Director', 'Manager', 'Employee with authority'].map((r) => <option key={r}>{r}</option>)}</select></div></div>
          <label className="flex gap-3 items-start text-[15px] leading-relaxed cursor-pointer"><input type="checkbox" name="authorised" required className="mt-1 w-5 h-5 accent-[#222]" />I am {u.name || `@${u.username}`}, and I am allowed to represent this business on IsokoX. Our team may call the business phone to confirm. I accept the <a href="/legal/sellers" target="_blank" className="underline">Seller and Business Terms</a>.</label>
        </section>
        <button className="btn btn-primary self-start !px-8">{resubmit ? 'Resubmit for review' : 'Submit for review'}</button>
      </form></main></Shell>
  );
}
