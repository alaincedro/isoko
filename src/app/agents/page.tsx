import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { getUser } from '@/lib/session';
import { DISTRICTS, POLICY } from '@/lib/config';
import { applyAgent } from './actions';

const faq = [
  ['Do I pay to register?', 'No. Registering as an agent is free. We approve you after a short check.'],
  ['How is a request tracked to me?', 'Every request made with your code or share link is tagged to you automatically.'],
  ['When do I get paid?', `You earn RWF ${POLICY.agentRewardPerMatch.toLocaleString('en-US')} for each request you bring that we match with a listing. Rewards are paid once a month by Mobile Money.`],
];
export default async function Agents() {
  const u = await getUser();
  const steps = [['Register', 'Send your details. We approve you after a short check.'], ['Get your code', 'Receive a personal code and a ready-made share link.'], ['Bring requests', 'Clients tell us what they need using your code or link.'], ['Track and get paid', 'See every request’s status in your portal. Rewards are paid monthly.']];
  return (
    <Shell active="Agents"><main>
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pt-16 pb-6 flex flex-wrap gap-12 items-center">
        <div className="flex-[1_1_460px]"><h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-[1.05]">Bring us requests. Get credit for every one.</h1>
          <p className="mt-5 mb-7 text-lg leading-relaxed text-ink-soft max-w-[520px]">Register as an agent, get your own code, and every request you bring in is tracked to you from first call to closed deal.</p>
          <div className="flex gap-3 flex-wrap"><a href="#apply" className="btn btn-primary">Become an agent</a><Link href={u?.agent ? '/agent' : '/login?next=/agent'} className="btn btn-outline">Agent portal</Link></div></div>
        <div className="flex-[1_1_380px] min-h-[320px] bg-primary-mist rounded-3xl flex items-center justify-center"><Icon name="users" size={96} sw={0.9} className="opacity-30" /></div>
      </section>
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-10"><h2 className="text-[28px] font-bold tracking-tight mb-7">How it works</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-8">{steps.map(([a, b], i) => (<div key={a} className="flex flex-col gap-3"><span className="w-11 h-11 rounded-full bg-ink text-white flex items-center justify-center font-bold">{i + 1}</span><div className="text-lg font-semibold">{a}</div><div className="text-body text-mute leading-relaxed">{b}</div></div>))}</div></section>
      <section id="apply" className="max-w-[1280px] mx-auto px-5 md:px-10 pb-10 flex flex-wrap gap-6">
        <div className="flex-[1_1_360px] card p-8"><h3 className="text-xl font-semibold mb-4">Apply to be an agent</h3>
          {u?.agent ? <div className="text-body leading-relaxed">You have already applied. Status: <b>{u.agent.status.toLowerCase()}</b>. <Link href="/agent" className="underline font-semibold">Open your portal</Link></div> : (
            <form action={applyAgent} className="flex flex-col gap-4">
              <div><label className="lbl" htmlFor="an">Full name</label><input id="an" name="name" defaultValue={u?.name || ''} className="field" required /></div>
              <div><label className="lbl" htmlFor="ad">District you work in</label><select id="ad" name="district" className="field">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
              <button className="btn btn-primary w-full">{u ? 'Submit application' : 'Log in to apply'}</button></form>)}</div>
        <div className="flex-[1_1_360px] card p-8"><h3 className="text-xl font-semibold mb-4">What you get</h3>
          <div className="flex flex-col gap-4">{['A personal agent code and share link', 'A portal showing every request you brought in', 'Status of each request, from new to matched', `RWF ${POLICY.agentRewardPerMatch.toLocaleString('en-US')} for every request we match`].map((t) => <div key={t} className="flex gap-3 items-start"><Icon name="check" size={22} className="text-success" sw={2.4} /><span className="leading-snug">{t}</span></div>)}</div></div>
      </section>
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pb-8"><h2 className="text-[28px] font-bold tracking-tight mb-5">Questions agents ask</h2>
        <div className="border-t border-line">{faq.map(([q, a]) => (<details key={q} className="border-b border-line py-5"><summary className="text-subhead font-semibold cursor-pointer list-none flex justify-between items-center">{q}<Icon name="chevD" /></summary><p className="mt-3 text-body leading-relaxed text-ink-soft">{a}</p></details>))}</div></section>
    </main></Shell>
  );
}
