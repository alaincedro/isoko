import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table, Tile, Tiles } from '@/components/AdminUi';
import { LISTING_PLANS, POLICY, planTier } from '@/lib/config';
import { rwf, timeAgo } from '@/lib/util';
import { confirmPayment, refundPayment } from '../actions';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';
import { ConfirmButton } from '@/components/AdminClient';


export default async function Revenue() {
  await requireStaff(rolesFor('/admin/revenue'));
  const P = schema.payments;
  const pays = await db.query.payments.findMany({ with: { user: true, listing: true }, orderBy: desc(P.createdAt), limit: 100 });
  const ms = new Date(); ms.setDate(1); ms.setHours(0, 0, 0, 0);
  const paidMonth = pays.filter((p) => p.status === 'PAID' && p.createdAt >= ms && !['PROTECT', 'BOOKING', 'AUCTION', 'FOOD'].includes(p.kind)); // Protect, auction and stay money is held for buyers and guests, not revenue (their fees show in IsokoX Protect)
  const agents = await db.query.agents.findMany({ with: { user: true } });
  const reqs = await db.select().from(schema.requests);
  const agentRows = agents.filter((a) => a.status === 'APPROVED').map((a) => { const mine = reqs.filter((r) => r.agentCode === a.code); const matched = mine.filter((r) => ['MATCHED', 'CALLED_BACK', 'CLOSED'].includes(r.status)).length; return { a, total: mine.length, matched, reward: matched * POLICY.agentRewardPerMatch }; });
  const btn = 'border border-line rounded-lg px-3 py-2 text-small font-semibold min-h-[36px] bg-surface';
  const tone: Record<string, string> = { PAID: 'success', PENDING: 'warning', FAILED: 'danger', REFUNDED: 'neutral' };
  return (<>
    <PageHead title="Revenue & payments" sub="Promotions, business and listing plans, and agent rewards" />
    <Tiles><Tile label="Revenue this month" value={rwf(paidMonth.reduce((a, p) => a + p.amount, 0))} icon="wallet" /><Tile label="Premium sold (month)" value={paidMonth.filter((p) => p.kind === 'PREMIUM').length} icon="zap" /><Tile label="Business plans (month)" value={paidMonth.filter((p) => p.kind === 'BUSINESS').length} icon="shop" /><Tile label="Listing plans (month)" value={`${paidMonth.filter((p) => p.kind === 'PLAN').length} · ${rwf(paidMonth.filter((p) => p.kind === 'PLAN').reduce((a, p) => a + p.amount, 0))}`} icon="list" /><Tile label="Pending payments" value={pays.filter((p) => p.status === 'PENDING').length} icon="clock" /></Tiles>
    <Box title="Payments"><Table min={820} heads={['When', 'Item', 'Customer', 'Method', 'Amount', 'Status', 'Action']}>{pays.length === 0 && <tr><td colSpan={7} className="td text-mute">No payments yet.</td></tr>}
      {pays.map((p) => <tr key={p.id}><td className="td">{timeAgo(p.createdAt)}</td><td className="td">{p.kind === 'PREMIUM' ? `Premium · ${p.listing?.ref ?? 'deleted listing'} · ${p.days}d` : p.kind === 'PROTECT' ? `IsokoX Protect (held) · ${p.listing?.ref ?? ''}` : p.kind === 'BOOKING' ? 'Stay booking (held)' : p.kind === 'AUCTION' ? 'Auction win (passed to the seller; fee in Admin → Auctions)' : p.kind === 'FOOD' ? 'Food order (passed to the restaurant less the fee)' : p.kind === 'PLAN' ? `Listing plan · ${planTier(p.tag)?.label ?? p.tag} · ${Math.round((p.days ?? 0) / LISTING_PLANS.monthDays)} mo` : 'Business plan'}</td><td className="td">{p.user.name || '@' + p.user.username}</td><td className="td">{p.method.replace('_', ' ')}</td><td className="td">{rwf(p.amount)}</td><td className="td"><Chip t={p.status} k={tone[p.status]} /></td>
        <td className="td">{p.status === 'PENDING' && <form action={confirmPayment}><input type="hidden" name="id" value={p.id} /><button className={btn}>Confirm paid</button></form>}{p.status === 'PAID' && !['PROTECT', 'BOOKING', 'AUCTION', 'FOOD'].includes(p.kind) && <form action={refundPayment}><input type="hidden" name="id" value={p.id} /><ConfirmButton message={`Refund ${rwf(p.amount)} to ${p.user.name || '@' + p.user.username}?${p.kind === 'PLAN' ? ' The plan loses the days this payment bought.' : ' Any promotion on the listing ends now.'}`} className={btn}>Refund</ConfirmButton></form>}</td></tr>)}</Table></Box>
    <div className="h-6" />
    <Box title="Agent rewards" right={<span className="text-small text-mute">RWF {POLICY.agentRewardPerMatch.toLocaleString('en-US')} per matched request, paid monthly</span>}><Table heads={['Agent', 'Code', 'Requests', 'Matched', 'Reward owed']}>
      {agentRows.length === 0 && <tr><td colSpan={5} className="td text-mute">No approved agents.</td></tr>}
      {agentRows.map((r) => <tr key={r.a.id}><td className="td font-semibold">{r.a.user.name}</td><td className="td">{r.a.code}</td><td className="td">{r.total}</td><td className="td">{r.matched}</td><td className="td">{rwf(r.reward)}</td></tr>)}</Table></Box></>);
}
