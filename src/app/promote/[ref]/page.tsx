import { notFound } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { requireUser } from '@/lib/session';
import { POLICY, PRICING } from '@/lib/config';
import { buyPremium } from '../actions';

export default async function Promote({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ error?: string }> }) {
  const { ref } = await params; const sp = await searchParams;
  const u = await requireUser(`/promote/${ref}`);
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, u.id))).limit(1);
  if (!l) notFound();
  const perks = ['Top of search results', 'Urgent or Quick deal tag', 'Fast-track verification visit', 'Featured on the home page'];
  const r = (n: string, children: React.ReactNode, def?: boolean) => children;
  void r;
  return (
    <Shell><main className="max-w-[1180px] mx-auto px-5 md:px-10 pt-10">
      <h1 className="text-4xl font-bold tracking-tight">Get your listing seen faster</h1>
      <p className="mt-3 mb-8 text-subhead text-ink-soft max-w-[640px] leading-relaxed">Promoted listings appear first in search and carry a tag buyers notice. You pay once, with Mobile Money.</p>
      <div className="flex flex-wrap gap-5 mb-10">
        <div className="flex-[1_1_280px] card p-7 flex flex-col gap-4"><div><div className="text-xl font-bold">Standard</div><div className="text-sm text-mute mt-1">Everyone starts here</div></div><div className="text-[28px] font-bold">Free</div>
          {['Listed after verification', 'Appears in normal results', 'Call and WhatsApp buttons'].map((t) => <div key={t} className="flex gap-2.5"><Icon name="check" size={20} className="text-success" sw={2.4} /><span>{t}</span></div>)}</div>
        <div className="flex-[1_1_280px] border-2 border-ink rounded-2xl p-7 flex flex-col gap-4"><span className="self-start chip bg-primary text-primary-fg">Premium Express</span><div><div className="text-xl font-bold">Fast and visible</div><div className="text-sm text-mute mt-1">From RWF {PRICING.premium[0].amount.toLocaleString('en-US')} for {PRICING.premium[0].days} days</div></div>
          {perks.map((t) => <div key={t} className="flex gap-2.5"><Icon name="check" size={20} className="text-success" sw={2.4} /><span>{t}</span></div>)}</div>
      </div>
      <form action={buyPremium} className="flex flex-wrap gap-12 items-start pb-4">
        <input type="hidden" name="ref" value={l.ref} />
        <section className="flex-[1_1_520px] min-w-0 flex flex-col gap-6">
          <h2 className="text-2xl font-bold tracking-tight">Promote “{l.title}”</h2>
          <fieldset><legend className="lbl">Tag</legend><div className="flex gap-2 flex-wrap">{PRICING.premiumTags.map((t, i) => (<label key={t.key}><input type="radio" name="tag" value={t.key} defaultChecked={i === 0} className="peer sr-only" /><span className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold cursor-pointer border border-line peer-checked:border-2 peer-checked:border-ink peer-checked:bg-surface-muted min-h-[44px]"><Icon name={t.key === 'URGENT' ? 'zap' : 'clock'} size={16} sw={2} />{t.label}</span></label>))}</div></fieldset>
          <fieldset><legend className="lbl">Duration</legend><div className="flex gap-2 flex-wrap">{PRICING.premium.map((p, i) => (<label key={p.days}><input type="radio" name="days" value={p.days} defaultChecked={i === 1} className="peer sr-only" /><span className="inline-block rounded-xl px-5 py-3 font-semibold cursor-pointer border border-line peer-checked:border-2 peer-checked:border-ink peer-checked:bg-surface-muted text-body">{p.days} days<span className="block text-xs font-normal text-mute">RWF {p.amount.toLocaleString('en-US')}</span></span></label>))}</div></fieldset>
          <fieldset><legend className="lbl">Pay with</legend><div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">{PRICING.methods.map((m, i) => (<label key={m.key}><input type="radio" name="method" value={m.key} defaultChecked={i === 0} className="peer sr-only" /><span className="flex gap-3 items-center rounded-xl p-4 font-semibold cursor-pointer border border-line peer-checked:border-2 peer-checked:border-ink peer-checked:bg-surface-muted text-body"><Icon name="phone" size={22} />{m.label}</span></label>))}</div></fieldset>
          <div><label className="lbl" htmlFor="ph">Mobile Money number</label><input id="ph" name="phone" type="tel" defaultValue={u.phone ?? ''} required className="field" /><div className="text-xs text-mute mt-1.5">You will get a prompt on your phone to approve the payment.</div></div>
          {sp.error && <div role="alert" className="text-sm text-danger bg-danger-soft rounded-lg px-3 py-2">{sp.error === 'pay' ? 'We could not start the payment. Please try again.' : 'Check your details and try again.'}</div>}
        </section>
        <aside className="flex-[0_1_380px] min-w-[300px] card p-7 shadow-card flex flex-col gap-4"><div className="text-xl font-bold">How it works</div>
          <div className="text-body text-ink-soft leading-relaxed">Pick a tag and a length. Once the payment is approved your listing moves to the top of search for the chosen days.</div>
          <button className="btn btn-primary w-full">Pay now</button>
          <div className="text-xs text-mute leading-relaxed text-center">Refundable within {POLICY.refundWindowHours} hours, or any time if we reject or remove your listing.</div></aside>
      </form>
    </main></Shell>
  );
}
