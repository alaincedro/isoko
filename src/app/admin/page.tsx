import Link from 'next/link';
import { and, count, eq, gt, gte, inArray, ne, notInArray, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table, Tile, Tiles } from '@/components/AdminUi';
import { Icon } from '@/components/Icon';
import { POLICY } from '@/lib/config';
import { rwf, timeAgo } from '@/lib/util';
import { requireStaff } from '@/lib/session';
import { ADMIN_NAV, canOpen } from '@/lib/adminNav';

export default async function Overview() {
  const me = await requireStaff();
  const may = (href: string) => canOpen(me.staffRole, ADMIN_NAV.find((n) => n.href === href)!.roles);
  const L = schema.listings, R = schema.requests, P = schema.payments;
  const one = async (q: Promise<{ n: number }[]>) => (await q)[0].n;
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const slaCut = new Date(Date.now() - POLICY.requestCallbackHours * 3600_000);
  const [live, pending, openReq, late, openReports, pendingPay] = await Promise.all([
    one(db.select({ n: count() }).from(L).where(eq(L.status, 'LIVE'))), one(db.select({ n: count() }).from(L).where(eq(L.status, 'PENDING_VISIT'))),
    one(db.select({ n: count() }).from(R).where(ne(R.status, 'CLOSED'))), one(db.select({ n: count() }).from(R).where(and(eq(R.status, 'NEW'), sql`${R.createdAt} < ${slaCut.getTime()}`))),
    one(db.select({ n: count() }).from(schema.reports).where(eq(schema.reports.status, 'OPEN'))), one(db.select({ n: count() }).from(P).where(eq(P.status, 'PENDING'))),
  ]);
  const [{ s: revenue }] = await db.select({ s: sql<number>`coalesce(sum(${P.amount}), 0)` }).from(P).where(and(eq(P.status, 'PAID'), gte(P.createdAt, monthStart), notInArray(P.kind, ['PROTECT', 'BOOKING', 'AUCTION', 'FOOD']))); // held money is not revenue (same rule as Revenue & payments)
  const [{ c, w }] = await db.select({ c: sql<number>`coalesce(sum(${L.calls}),0)`, w: sql<number>`coalesce(sum(${L.whatsapps}),0)` }).from(L);
  const visits = await db.query.visits.findMany({ where: eq(schema.visits.status, 'SCHEDULED'), with: { listing: true }, limit: 6 });
  const recent = await db.query.requests.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)], limit: 5 });
  const attnAll: [number, string, string, string, string][] = [[openReports, 'flag', `${openReports} listing report${openReports === 1 ? '' : 's'} to review`, 'Review', '/admin/listings'], [late, 'clock', `${late} request${late === 1 ? '' : 's'} past the ${POLICY.requestCallbackHours}h callback target`, 'Open requests', '/admin/requests'], [pending, 'shield', `${pending} listing${pending === 1 ? '' : 's'} waiting for verification`, 'Open queue', '/admin/verification'], [pendingPay, 'wallet', `${pendingPay} payment${pendingPay === 1 ? '' : 's'} pending`, 'Open payments', '/admin/revenue']];
  const attn = attnAll.filter(([n, , , , h]) => n > 0 && may(h));
  return (<>
    <PageHead title="Overview" sub="What needs doing today" />
    <Tiles><Tile label="Live listings" value={live} icon="list" /><Tile label="Awaiting verification" value={pending} icon="shield" /><Tile label="Open requests" value={openReq} note={`${late} past target`} icon="chat" /><Tile label="Calls + WhatsApp (all time)" value={Number(c) + Number(w)} icon="phone" />{may('/admin/revenue') && <Tile label="Revenue this month" value={rwf(Number(revenue))} icon="wallet" />}</Tiles>
    <div className="flex flex-wrap gap-6 items-start mb-6">
      <div className="flex-[1_1_380px] min-w-0"><Box title="Needs attention">{attn.length === 0 && <div className="flex gap-4 items-center px-6 py-5 text-body"><Icon name="check" size={22} className="text-success" sw={2} />All clear. Nothing needs you right now.</div>}{attn.map(([, i, t, l, h]) => <div key={h} className="flex gap-4 items-center px-6 py-4 border-b border-line last:border-0"><Icon name={i} size={22} className="text-primary-deep" sw={1.8} /><div className="flex-1 text-body">{t}</div><Link href={h} className="text-sm font-semibold underline">{l}</Link></div>)}</Box></div>
      <div className="flex-[1_1_440px] min-w-0"><Box title="Scheduled verification visits" right={may('/admin/verification') ? <Link href="/admin/verification" className="text-sm font-semibold underline">Open queue</Link> : undefined}>
        <Table heads={['Slot', 'Listing', 'Meet at']}>{visits.length === 0 ? <tr><td className="td text-mute" colSpan={3}>No visits scheduled.</td></tr> : visits.map((v) => <tr key={v.id}><td className="td">{v.slot}</td><td className="td">{may('/admin/verification') ? <Link href={`/admin/verification?ref=${v.listing.ref}`} className="font-semibold underline">{v.listing.ref}</Link> : <b>{v.listing.ref}</b>} · {v.listing.district}</td><td className="td">{v.meetAt || '–'}</td></tr>)}</Table></Box></div>
    </div>
    <Box title="Latest requests" right={may('/admin/requests') ? <Link href="/admin/requests" className="text-sm font-semibold underline">Open requests</Link> : undefined}><Table heads={['When', 'Request', 'From', 'Status']}>{recent.map((r) => <tr key={r.id}><td className="td">{timeAgo(r.createdAt)}</td><td className="td">{r.ref} · {r.description || r.category}</td><td className="td">{r.name}</td><td className="td"><Chip t={r.status} k={r.status === 'NEW' ? 'warning' : r.status === 'CLOSED' ? 'neutral' : 'success'} /></td></tr>)}</Table></Box>
  </>);
}
