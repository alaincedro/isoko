import { activeCats, loadCatalog } from '@/lib/catalog';
import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { getUser } from '@/lib/session';
import RequestForm from './RequestForm';
import { POLICY } from '@/lib/config';

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ agent?: string }> }) {
  const sp = await searchParams; const u = await getUser();
  const steps = [['You describe it', 'Tell us the item, place and budget.'], ['We search our owners', 'Our team checks matches before calling you.'], ['We call you back', `Within ${POLICY.requestCallbackHours} hours, then we introduce you to the owner.`]];
  return (
    <Shell>
      <main className="max-w-[1120px] mx-auto px-5 md:px-10 pt-12 flex flex-wrap gap-16 items-start">
        <section className="flex-[1_1_520px] min-w-0">
          <h1 className="text-[32px] font-bold tracking-tight mb-2">Tell us what you’re looking for</h1>
          <p className="text-base leading-relaxed text-[#484848] mb-8">We search our network of owners and call you back within {POLICY.requestCallbackHours} hours.</p>
          <RequestForm name={u?.name || ''} phone={u?.phone || ''} agent={sp.agent || ''} cats={(await loadCatalog(), activeCats()).map((c) => ({ slug: c.slug, name: c.name }))} />
        </section>
        <aside className="flex-[0_1_380px] min-w-[300px] card p-8 flex flex-col gap-6">
          <h2 className="text-[22px] font-semibold tracking-tight">How it works</h2>
          {steps.map(([a, b], i) => (<div key={a} className="flex gap-4"><span className="shrink-0 w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center font-semibold text-sm">{i + 1}</span><div><div className="font-semibold">{a}</div><div className="text-sm text-mute leading-relaxed mt-0.5">{b}</div></div></div>))}
          <div className="border-t border-line pt-5 text-sm text-[#484848]">Selling or renting out instead? <Link href="/post" className="font-semibold underline">List it for free</Link></div>
        </aside>
      </main>
    </Shell>
  );
}
