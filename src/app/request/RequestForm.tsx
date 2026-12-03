'use client';
import { useActionState } from 'react';
import { createRequest } from './actions';
import { DISTRICTS } from '@/lib/config';

export default function RequestForm({ name, phone, agent, cats }: { name: string; phone: string; agent: string; cats: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createRequest, undefined);
  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="agent" value={agent} />
      <fieldset><legend className="lbl">I want to</legend>
        <div className="flex gap-3">{[['buy', 'Buy'], ['rent', 'Rent']].map(([v, l], i) => (
          <label key={v} className="flex-1"><input type="radio" name="mode" value={v} defaultChecked={i === 0} className="peer sr-only" />
            <span className="flex items-center justify-center min-h-[52px] rounded-xl border border-line-strong font-semibold cursor-pointer peer-checked:border-2 peer-checked:border-ink peer-checked:bg-surface-muted peer-focus-visible:outline peer-focus-visible:outline-2">{l}</span></label>))}</div></fieldset>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <div><label className="lbl" htmlFor="cat">What</label><select id="cat" name="category" className="field">{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
        <div><label className="lbl" htmlFor="dist">Where</label><select id="dist" name="district" className="field"><option value="">Anywhere</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <div><label className="lbl" htmlFor="min">Budget from (RWF)</label><input id="min" name="min" inputMode="numeric" placeholder="e.g. 400,000" className="field" /></div>
        <div><label className="lbl" htmlFor="max">Budget up to (RWF)</label><input id="max" name="max" inputMode="numeric" placeholder="e.g. 700,000" className="field" /></div>
      </div>
      <div><label className="lbl" htmlFor="desc">Describe it</label><textarea id="desc" name="description" rows={4} placeholder="Bedrooms, size, must-haves, timing…" className="field" /></div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <div><label className="lbl" htmlFor="nm">Your name</label><input id="nm" name="name" defaultValue={name} autoComplete="name" required className="field" /></div>
        <div><label className="lbl" htmlFor="ph">Phone or WhatsApp</label><input id="ph" name="phone" type="tel" defaultValue={phone} autoComplete="tel" required placeholder="078 …" className="field" /></div>
      </div>
      {state?.error && <div role="alert" className="text-sm text-danger bg-danger-soft rounded-lg px-3 py-2">{state.error}</div>}
      <div className="flex flex-wrap items-center gap-5"><button disabled={pending} className="btn btn-primary !min-h-[56px] !px-8 text-base">{pending ? 'Sending…' : 'Send request'}</button><span className="text-sm text-mute">Free. No commission.</span></div>
    </form>
  );
}
