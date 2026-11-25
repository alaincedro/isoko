import { desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table } from '@/components/AdminUi';
import { toggleBusinessVerified, setAgentStatus, toggleSuspend } from '../actions';

export default async function People() {
  const users = await db.query.users.findMany({ with: { agent: true, listings: true }, orderBy: desc(schema.users.createdAt) });
  const biz = await db.select().from(schema.businesses).orderBy(desc(schema.businesses.createdAt));
  const btn = 'border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px] bg-white';
  const pendingAgents = users.filter((u) => u.agent?.status === 'PENDING');
  return (<>
    <PageHead title="Users, agents & businesses" sub="Approve agents, verify businesses, suspend bad actors" />
    {pendingAgents.length > 0 && <div className="mb-6"><Box title={`${pendingAgents.length} agent application${pendingAgents.length === 1 ? '' : 's'} to review`}><Table heads={['Name', 'Username', 'Phone', 'District', 'Code', 'Action']}>{pendingAgents.map((u) => <tr key={u.id}><td className="td font-semibold">{u.name}</td><td className="td">@{u.username}</td><td className="td">{u.phone ?? '–'}</td><td className="td">{u.agent!.district}</td><td className="td">{u.agent!.code}</td><td className="td"><div className="flex gap-2"><form action={setAgentStatus}><input type="hidden" name="id" value={u.agent!.id} /><input type="hidden" name="status" value="APPROVED" /><button className={btn + ' !bg-ink !text-white !border-ink'}>Approve</button></form><form action={setAgentStatus}><input type="hidden" name="id" value={u.agent!.id} /><input type="hidden" name="status" value="SUSPENDED" /><button className={btn}>Reject</button></form></div></td></tr>)}</Table></Box></div>}
    <Box title="People"><Table min={760} heads={['Name', 'Username', 'Phone', 'Role', 'Listings', 'Joined', 'Action']}>{users.map((u) => <tr key={u.id}><td className="td font-semibold">{u.name || '–'}</td><td className="td">@{u.username}</td><td className="td">{u.phone ?? '–'}</td>
      <td className="td"><Chip t={u.role === 'STAFF' ? `Staff · ${u.staffRole}` : u.agent ? `Agent · ${u.agent.status.toLowerCase()}` : 'Owner / buyer'} k={u.role === 'STAFF' ? 'brand' : u.agent ? 'blue' : 'off'} />{u.suspended && <span className="chip chip-info ml-1.5">Suspended</span>}</td><td className="td">{u.listings.length}</td><td className="td">{u.createdAt.toLocaleDateString('en-GB')}</td>
      <td className="td">{u.role !== 'STAFF' && <form action={toggleSuspend}><input type="hidden" name="id" value={u.id} /><button className={btn}>{u.suspended ? 'Reinstate' : 'Suspend'}</button></form>}</td></tr>)}</Table></Box>
    <div className="h-6" />
    <Box title="Business directory"><Table heads={['Business', 'Sector', 'District', 'Plan', 'Verified', 'Action']}>{biz.map((b) => <tr key={b.id}><td className="td font-semibold">{b.name}</td><td className="td">{b.sector}</td><td className="td">{b.district}</td><td className="td">{b.plan}</td><td className="td">{b.verified ? <Chip t="Verified" k="live" /> : <Chip t="Not verified" />}</td><td className="td"><form action={toggleBusinessVerified}><input type="hidden" name="id" value={b.id} /><button className={btn}>{b.verified ? 'Remove badge' : 'Verify'}</button></form></td></tr>)}</Table></Box></>);
}
