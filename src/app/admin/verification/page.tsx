import Link from 'next/link';
import { inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table } from '@/components/AdminUi';
import { Icon } from '@/components/Icon';
import { parseJson, rwf } from '@/lib/util';
import { catLabel, CATEGORIES } from '@/lib/config';
import { approveListing, assignVisit, rejectListing, requestChanges, saveChecklist } from '../actions';

const CHECKS: [string, string][] = [['ownership', 'Owner ID and proof of ownership seen'], ['address', 'Address and location confirmed'], ['photos', 'Photos taken by our team'], ['price', 'Price and terms confirmed with owner'], ['description', 'Description reviewed and cleaned up']];
export default async function Verification({ searchParams }: { searchParams: Promise<{ ref?: string; saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const rows = await db.query.listings.findMany({ where: inArray(schema.listings.status, ['PENDING_VISIT', 'NEEDS_INFO']), with: { owner: true, visits: true }, orderBy: (t, { asc }) => [asc(t.createdAt)] });
  const sel = rows.find((r) => r.ref === sp.ref) ?? rows[0];
  const visit = sel?.visits[0];
  const checks = parseJson<Record<string, boolean>>(visit?.checklist ?? '{}', {});
  const needsVisit = sel ? CATEGORIES.find((c) => c.key === sel.category)?.needsVisit : false;
  return (<>
    <PageHead title="Verification queue" sub="Every listing is checked before it goes live" />
    <div className="flex flex-wrap gap-6 items-start">
      <div className="flex-[1_1_560px] min-w-0"><Box title={`${rows.length} waiting`}><Table heads={['Ref', 'Listing', 'Owner', 'Visit', 'Status']}>
        {rows.length === 0 && <tr><td colSpan={5} className="td text-mute">Nothing waiting. 🎉</td></tr>}
        {rows.map((r) => <tr key={r.id} className={r.id === sel?.id ? 'bg-wash' : ''}><td className="td"><Link href={`/admin/verification?ref=${r.ref}`} className="font-semibold underline">{r.ref}</Link></td><td className="td">{r.title}<div className="text-xs text-mute">{r.district}</div></td><td className="td">{r.owner.name || r.owner.phone}</td><td className="td">{r.visits[0]?.slot ?? 'No visit needed'}</td><td className="td"><Chip t={r.status === 'NEEDS_INFO' ? 'Needs info' : r.visits[0]?.staffId ? 'Assigned' : 'New'} k={r.status === 'NEEDS_INFO' ? 'info' : r.visits[0]?.staffId ? 'blue' : 'pending'} /></td></tr>)}</Table></Box></div>
      {sel && <div className="flex-[0_1_420px] min-w-[320px]"><Box title={`${sel.ref} · ${sel.title}`}>
        <div className="p-6 flex flex-col gap-5">
          {sp.error === 'checklist' && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Complete every checklist item before approving.</div>}
          {sp.error === 'note' && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Write what the owner needs to fix.</div>}
          {sp.saved && <div role="status" className="rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">Checklist saved.</div>}
          <div className="text-sm text-[#484848] leading-relaxed"><b>{sel.owner.name || 'Owner'}</b> · {sel.owner.phone}<br />{catLabel(sel.category)} · {sel.mode === 'rent' ? 'For rent' : 'For sale'} · {rwf(sel.price)}<br />{visit ? <>Visit: {visit.slot}<br />Meet at: {visit.meetAt || '–'}</> : needsVisit ? 'No visit booked' : 'No visit needed: check by phone'}</div>
          <Link href={`/listings/${sel.ref}`} className="text-sm font-semibold underline">Open public preview</Link>
          {visit && <form action={assignVisit}><input type="hidden" name="id" value={visit.id} /><input type="hidden" name="ref" value={sel.ref} /><button className="btn btn-soft !min-h-[44px]"><Icon name="user" size={18} />{visit.staffId ? 'Reassign to me' : 'Assign to me'}</button></form>}
          <form action={saveChecklist} className="flex flex-col gap-3"><input type="hidden" name="id" value={visit?.id ?? ''} /><input type="hidden" name="ref" value={sel.ref} />
            <div className="text-sm font-semibold">Checklist</div>
            {CHECKS.map(([k, l]) => <label key={k} className="flex gap-3 items-center text-[15px]"><input type="checkbox" name={k} defaultChecked={!!checks[k]} className="w-[22px] h-[22px]" disabled={!visit} />{l}</label>)}
            <textarea name="notes" rows={3} defaultValue={visit?.notes} placeholder="Internal notes" className="field" disabled={!visit} />
            {visit && <button className="btn btn-soft !min-h-[44px] self-start">Save checklist</button>}</form>
          <div className="flex flex-col gap-2 border-t border-line pt-5">
            <form action={approveListing}><input type="hidden" name="id" value={sel.id} /><button className="btn btn-primary w-full"><Icon name="check" size={18} stroke="#fff" sw={2} />Approve and publish</button></form>
            <form action={requestChanges} className="flex flex-col gap-2"><input type="hidden" name="id" value={sel.id} /><input type="hidden" name="ref" value={sel.ref} /><input name="note" placeholder="What does the owner need to fix?" className="field !min-h-[44px] !py-2" /><button className="btn btn-outline w-full">Request changes</button></form>
            <form action={rejectListing}><input type="hidden" name="id" value={sel.id} /><button className="btn btn-soft w-full">Reject listing (refunds any promotion)</button></form>
          </div></div></Box></div>}
    </div></>);
}
