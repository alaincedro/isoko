import Link from 'next/link';
import { redirect } from 'next/navigation';
import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { requireUser } from '@/lib/session';
import { POLICY, REQUEST_LABEL } from '@/lib/config';
import { catLabel, loadCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export default async function AgentPortal() {
  await loadCatalog();
  const u = await requireUser('/agent');
  if (!u.agent) redirect('/agents');
  const a = u.agent;
  const site = process.env.SITE_URL || 'http://localhost:3000';
  if (a.status !== 'APPROVED') return <Shell><main className="max-w-[640px] mx-auto px-5 py-20 text-center"><h1 className="text-3xl font-bold tracking-tight">Application {a.status === 'PENDING' ? 'under review' : 'suspended'}</h1><p className="mt-4 text-[#484848] leading-relaxed">{a.status === 'PENDING' ? 'We will approve your agent account after a short check. You will get your portal as soon as we do.' : 'Please contact support.'}</p></main></Shell>;
  const rows = await db.select().from(schema.requests).where(eq(schema.requests.agentCode, a.code)).orderBy(desc(schema.requests.createdAt));
  const matched = rows.filter((r) => ['MATCHED', 'CALLED_BACK', 'CLOSED'].includes(r.status)).length;
  const link = `${site}/request?agent=${a.code}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`Looking for a home, plot, car or anything else in Rwanda? Tell IsokoX what you need: ${link}`)}`;
  return (
    <Shell><main className="max-w-[1180px] mx-auto px-5 md:px-10 pt-10">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-7"><div><div className="text-sm text-mute">Agent portal</div><h1 className="text-[32px] font-bold tracking-tight">Your requests</h1></div><span className="flex gap-2 items-center text-sm font-semibold"><Icon name="shield" size={20} sw={2} />Verified agent</span></div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 mb-6">
        {[['Requests brought', rows.length, 'chat'], ['Matched', matched, 'check'], ['Rewards earned', 'RWF ' + (matched * POLICY.agentRewardPerMatch).toLocaleString('en-US'), 'wallet']].map(([k, v, i]) => <div key={k as string} className="card p-5"><div className="flex justify-between text-sm text-mute font-medium">{k}<Icon name={i as string} size={20} /></div><div className="text-[30px] font-bold tracking-tight mt-2.5">{v}</div></div>)}
      </div>
      <div className="flex flex-wrap gap-6 items-start">
        <section className="flex-[1_1_560px] min-w-0 card overflow-x-auto"><div className="px-6 py-5 text-lg font-semibold border-b border-[#EBEBEB]">Requests you brought in</div>
          <table className="w-full min-w-[560px] border-collapse"><thead><tr>{['Ref', 'Request', 'Type', 'Date', 'Status'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="td text-mute">No requests yet. Share your link to get started.</td></tr>}
            {rows.map((r) => <tr key={r.id}><td className="td">{r.ref}</td><td className="td">{r.description || catLabel(r.category)}{r.district ? ` · ${r.district}` : ''}</td><td className="td">{r.mode === 'rent' ? 'Rent' : 'Buy'}</td><td className="td">{r.createdAt.toLocaleDateString('en-GB')}</td><td className="td"><span className={'chip ' + (r.status === 'CLOSED' ? 'chip-off' : r.status === 'NEW' ? 'chip-pending' : 'chip-live')}>{REQUEST_LABEL[r.status]}</span></td></tr>)}</tbody></table></section>
        <aside className="flex-[0_1_360px] min-w-[300px] flex flex-col gap-4">
          <div className="card p-6"><div className="text-sm text-mute">Your agent code</div><div className="text-[32px] font-bold tracking-[2px] my-2">{a.code}</div><a href={wa} className="btn btn-dark w-full"><Icon name="chat" size={18} stroke="#fff" sw={2} />Share on WhatsApp</a></div>
          <div className="card p-6"><div className="font-semibold mb-3">Your share link</div><div className="border border-line rounded-xl px-4 py-3.5 text-sm text-[#484848] break-all">{link}</div><div className="text-xs text-mute mt-3 leading-relaxed">Rewards: RWF {POLICY.agentRewardPerMatch.toLocaleString('en-US')} per matched request, paid monthly by Mobile Money. Requests from your own account do not count.</div></div>
        </aside>
      </div>
    </main></Shell>
  );
}
