import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table } from '@/components/AdminUi';
import { LISTING_STATUS, catLabel } from '@/lib/config';
import { timeAgo } from '@/lib/util';
import { adminRemoveListing, adminRestoreListing, resolveReport } from '../actions';

export default async function AdminListings({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const all = await db.query.listings.findMany({ with: { owner: true }, orderBy: desc(schema.listings.createdAt), limit: 200 });
  const rows = all.filter((l) => (!sp.status || l.status === sp.status) && (!sp.q || (l.title + l.ref + l.owner.username + (l.owner.phone ?? '')).toLowerCase().includes(sp.q.toLowerCase())));
  const reports = await db.query.reports.findMany({ where: eq(schema.reports.status, 'OPEN'), with: { listing: true }, orderBy: desc(schema.reports.createdAt) });
  return (<>
    <PageHead title="Listings & reports" sub="Search, unpublish and moderate" />
    <div className="flex flex-wrap gap-2 mb-4">{[['', 'All'], ...Object.entries(LISTING_STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => <Link key={k} href={`/admin/listings${k ? `?status=${k}` : ''}`} className={'rounded-full px-3.5 py-2 text-[13px] font-semibold min-h-[40px] flex items-center no-underline ' + ((sp.status || '') === k ? 'border-2 border-ink bg-wash' : 'border border-line bg-white')}>{l}</Link>)}</div>
    <form className="mb-4"><input name="q" defaultValue={sp.q} placeholder="Search by ref, title or owner phone" className="field max-w-md !min-h-[44px]" aria-label="Search listings" /></form>
    <Box title={`${rows.length} listing${rows.length === 1 ? '' : 's'}`}><Table min={800} heads={['Ref', 'Listing', 'Category', 'Owner', 'Status', 'Plan', 'Calls', 'Actions']}>
      {rows.map((l) => <tr key={l.id}><td className="td"><Link href={`/listings/${l.ref}`} className="font-semibold underline">{l.ref}</Link></td><td className="td font-semibold">{l.title}<div className="text-xs text-mute font-normal">{l.district}</div></td><td className="td">{catLabel(l.category)}</td><td className="td">{l.owner.name || l.owner.phone}</td><td className="td"><Chip t={LISTING_STATUS[l.status].label} k={LISTING_STATUS[l.status].tone} /></td><td className="td">{l.promotedUntil && l.promotedUntil > new Date() ? <Chip t={l.tag === 'URGENT' ? 'Urgent' : 'Quick deal'} k="brand" /> : 'Standard'}</td><td className="td">{l.calls + l.whatsapps}</td>
        <td className="td">{l.status === 'REMOVED' ? <form action={adminRestoreListing}><input type="hidden" name="id" value={l.id} /><button className="border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px]">Restore</button></form> : <form action={adminRemoveListing}><input type="hidden" name="id" value={l.id} /><button className="border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px]">Unpublish</button></form>}</td></tr>)}</Table></Box>
    <div className="h-6" />
    <Box title="Open reports"><Table heads={['Listing', 'Reason', 'When', 'Action']}>{reports.length === 0 && <tr><td colSpan={4} className="td text-mute">No open reports.</td></tr>}
      {reports.map((r) => <tr key={r.id}><td className="td"><Link href={`/listings/${r.listing.ref}`} className="font-semibold underline">{r.listing.ref}</Link> {r.listing.title}</td><td className="td">{r.reason}</td><td className="td">{timeAgo(r.createdAt)}</td>
        <td className="td"><div className="flex gap-2">{[['dismiss', 'Dismiss'], ['resolve', 'Resolved'], ['remove', 'Remove listing']].map(([a, l]) => <form key={a} action={resolveReport}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="action" value={a} /><button className={'rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px] border ' + (a === 'remove' ? 'bg-ink text-white border-ink' : 'border-line')}>{l}</button></form>)}</div></td></tr>)}</Table></Box></>);
}
