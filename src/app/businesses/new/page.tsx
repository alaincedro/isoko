import { Shell } from '@/components/Chrome';
import { requireUser } from '@/lib/session';
import { BUSINESS_SECTORS, DISTRICTS } from '@/lib/config';
import { createBusiness } from './actions';

export default async function NewBusiness() {
  const u = await requireUser('/businesses/new');
  return (
    <Shell active="Businesses"><main className="max-w-[640px] mx-auto px-5 pt-12">
      <h1 className="text-[32px] font-bold tracking-tight mb-2">List your business</h1>
      <p className="text-[#484848] mb-8">We review every business to give it the Verified badge.</p>
      <form action={createBusiness} className="flex flex-col gap-5">
        <div><label className="lbl" htmlFor="n">Business name</label><input id="n" name="name" required className="field" /></div>
        <div className="grid grid-cols-2 gap-4"><div><label className="lbl" htmlFor="s">Sector</label><select id="s" name="sector" className="field">{BUSINESS_SECTORS.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><label className="lbl" htmlFor="d">District</label><select id="d" name="district" className="field">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div></div>
        <div><label className="lbl" htmlFor="p">Business phone</label><input id="p" name="phone" type="tel" defaultValue={u.phone ?? ''} required className="field" /></div>
        <div><label className="lbl" htmlFor="a">About</label><textarea id="a" name="about" rows={4} className="field" /></div>
        <button className="btn btn-primary self-start">Submit for review</button>
      </form></main></Shell>
  );
}
