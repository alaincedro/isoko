import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { requireCustomer } from '@/lib/session';
import { LISTING_PLANS, POLICY, PRICING, planAmount, planTier } from '@/lib/config';
import { listingAllowance } from '@/lib/listingPlans';
import { rwf } from '@/lib/util';
import { buyListingPlan } from '../../promote/actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Listing plans · IsokoX' };

const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Kigali' });

/** Choose and pay for a listing plan (agents, dealers, landlords). Tiers and prices: LISTING_PLANS in config. */
export default async function PlanPage({ searchParams }: { searchParams: Promise<{ tier?: string; error?: string }> }) {
  const sp = await searchParams;
  const u = await requireCustomer(`/account/plan${sp.tier ? `?tier=${encodeURIComponent(sp.tier)}` : ''}`);
  const a = await listingAllowance(u.id);
  const own = a.plan?.via === 'plan' ? a.plan : null;
  const tier = planTier(sp.tier) ?? own?.tier ?? LISTING_PLANS.tiers[1];
  const change = own && own.tier.key !== tier.key;
  return (
    <Shell><main className="max-w-[1080px] mx-auto px-4 md:px-6 pt-10 pb-16">
      <Link href="/account?mode=hosting&tab=listings" className="text-sm font-semibold no-underline hover:underline inline-flex items-center gap-1"><Icon name="chevL" size={14} sw={2.4} />My listings</Link>
      <h1 className="text-[32px] md:text-[40px] font-bold tracking-tight leading-[1.1] mt-3">Listing plans</h1>
      <p className="text-subhead text-ink-soft mt-3 max-w-[680px] leading-relaxed">{`For estate agents, car dealers and landlords with many properties. A free account can have ${POLICY.maxLivePerUser} active listings; a plan raises that and includes verification visits every month. Pay by the month, or save up to ${Math.max(...LISTING_PLANS.periods.map((p) => p.offPct))}% by paying ahead.`}</p>

      <div role="status" className="mt-6 rounded-2xl bg-surface-muted p-4 text-body flex flex-wrap gap-x-6 gap-y-1">
        <span><b>{a.live}</b> of {a.limit} active listings</span>
        {a.plan ? <span>{a.plan.tier.label} plan{a.plan.until ? ` until ${day(a.plan.until)}` : ' (included with Business Pro)'}</span> : <span>Free account</span>}
        {a.plan && <span>{a.visitsUsed} of {a.plan.tier.visits} verification visits used this month</span>}
      </div>

      <h2 className="text-2xl font-semibold tracking-tight mt-10 mb-4">1. Choose a plan</h2>
      <ul className="grid md:grid-cols-3 gap-4">{LISTING_PLANS.tiers.map((t) => { const on = t.key === tier.key; return (
        <li key={t.key}><Link href={`/account/plan?tier=${t.key}`} aria-current={on ? 'true' : undefined} scroll={false}
          className={'block h-full rounded-2xl p-6 no-underline transition ' + (on ? 'border-2 border-ink bg-surface-muted' : 'border border-line hover:border-ink')}>
          <span className="flex items-center justify-between gap-2"><span className="text-xl font-bold">{t.label}</span>{own?.tier.key === t.key && <span className="chip chip-success">Your plan</span>}</span>
          <span className="block text-sm text-mute mt-1">{t.who}</span>
          <span className="block text-[26px] font-bold mt-4">{rwf(t.monthly)}<span className="text-sm font-normal text-mute"> / month</span></span>
          <span className="flex flex-col gap-2 mt-4 text-body">{[`${t.live} active listings`, `${t.visits} verification visits a month`].map((x) => (
            <span key={x} className="flex gap-2"><Icon name="check" size={18} sw={2.4} className="text-success shrink-0 mt-0.5" />{x}</span>))}</span>
        </Link></li>); })}</ul>

      <form action={buyListingPlan} className="mt-10 grid md:grid-cols-[1fr_340px] gap-8 items-start">
        <input type="hidden" name="tier" value={tier.key} />
        <section className="flex flex-col gap-6 min-w-0">
          <h2 className="text-2xl font-semibold tracking-tight">2. How long</h2>
          <fieldset><legend className="sr-only">Period for the {tier.label} plan</legend><div className="grid sm:grid-cols-3 gap-3">{LISTING_PLANS.periods.map((p, i) => (
            <label key={p.months}><input type="radio" name="months" value={p.months} defaultChecked={i === 0} className="peer sr-only" />
              <span className="block rounded-xl px-4 py-3 cursor-pointer border border-line peer-checked:border-2 peer-checked:border-ink peer-checked:bg-surface-muted peer-focus-visible:outline peer-focus-visible:outline-2">
                <span className="font-semibold block">{p.months === 1 ? '1 month' : p.months === 12 ? '1 year' : `${p.months} months`}{p.offPct ? <span className="chip chip-success ml-2">Save {p.offPct}%</span> : null}</span>
                <span className="text-sm text-mute block mt-0.5">{rwf(planAmount(tier, p.months)!)}</span></span></label>))}</div></fieldset>
          <h2 className="text-2xl font-semibold tracking-tight">3. Pay</h2>
          <fieldset><legend className="sr-only">Pay with</legend><div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">{PRICING.methods.map((m, i) => (
            <label key={m.key}><input type="radio" name="method" value={m.key} defaultChecked={i === 0} className="peer sr-only" /><span className="flex gap-3 items-center rounded-xl p-4 font-semibold cursor-pointer border border-line peer-checked:border-2 peer-checked:border-ink peer-checked:bg-surface-muted peer-focus-visible:outline peer-focus-visible:outline-2"><Icon name="phone" size={20} />{m.label}</span></label>))}</div></fieldset>
          <div><label className="lbl" htmlFor="ph">Mobile Money number</label><input id="ph" name="phone" type="tel" defaultValue={u.phone ?? ''} required className="field" /><div className="text-xs text-mute mt-1.5">You will get a prompt on your phone to approve the payment.</div></div>
          {sp.error && <div role="alert" className="note note-danger">{sp.error === 'pay' ? 'We could not start the payment. Please try again.' : 'Check your details and try again.'}</div>}
        </section>
        <aside className="card p-6 flex flex-col gap-3 md:sticky md:top-6">
          <div className="text-xl font-bold">{tier.label} plan</div>
          <div className="text-body text-ink-soft leading-relaxed">{tier.live} active listings and {tier.visits} verification visits a month, from the day you pay.</div>
          {change && <div className="text-sm text-ink-soft leading-relaxed">Switching from {own!.tier.label}: the days left on it are converted by value into days of {tier.label}, so you lose nothing.</div>}
          {own && !change && <div className="text-sm text-ink-soft leading-relaxed">Added to the end of your current plan ({day(own.until!)}).</div>}
          <div className="text-sm text-mute leading-relaxed">If the plan ends, your listings stay up until they expire; you can add new ones again once you are back under {POLICY.maxLivePerUser}.</div>
          <button className="btn btn-primary w-full mt-1">{own && !change ? 'Extend plan' : 'Pay and start'}</button>
        </aside>
      </form>
    </main></Shell>
  );
}
