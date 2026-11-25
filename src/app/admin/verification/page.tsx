import Link from 'next/link';
import { inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table } from '@/components/AdminUi';
import { Icon } from '@/components/Icon';
import { ConfirmButton } from '@/components/AdminClient';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';
import { parseJson, rwf } from '@/lib/util';
import { catLabel, CATEGORIES } from '@/lib/config';
import { approveListing, assignVisit, rejectListing, requestChanges, saveChecklist } from '../actions';

const CHECKS: [string, string][] = [['ownership', 'Owner ID and proof of ownership seen'], ['address', 'Address and location confirmed'], ['photos', 'Photos taken by our team'], ['price', 'Price and terms confirmed with owner'], ['description', 'Description reviewed and cleaned up']];
export default async function Verification({ searchParams }: { searchParams: Promise<{ ref?: string; saved?: string; error?: string }> }) {
  await requireStaff(rolesFor('/admin/verification'));
  const sp = await searchParams;
  const rows = await db.query.listings.findMany({ where: inArray(schema.listings.status, ['PENDING_VISIT', 'NEEDS_INFO']), with: { owner: true, visits: true }, orderBy: (t, { asc }) => [asc(t.createdAt)] });
  const sel = rows.find((r) => r.ref === sp.ref) ?? rows[0];
  const visit = sel?.visits[0];
  const checks = parseJson<Record<string, boolean>>(visit?.checklist ?? '{}', {});
  const needsVisit = sel ? CATEGORIES.find((c) => c.key === sel.category)?.needsVisit : false;
  const toCheck = rows.filter((r) => r.status === 'PENDING_VISIT').length, waitingOwner = rows.length - toCheck;
  return (<>
    <PageHead title="Verification queue" sub="Every listing is checked before it goes live" />
    <div className="flex flex-wrap gap-6 items-start">
      <div className="flex-[1_1_560px] min-w-0"><Box title={`${toCheck} to check`} right={waitingOwner > 0 ? <span className="text-[13px] text-mute">{waitingOwner} waiting on owner</span> : undefined}><Table heads={['Ref', 'Listing', 'Owner', 'Visit', 'Status']}>
        {rows.length === 0 && <tr><td colSpan={5} className="td text-mute">Nothing waiting. 🎉</td></tr>}
        {rows.map((r) => <tr key={r.id} className={r.id === sel?.id ? 'bg-wash' : ''}><td className="td"><Link href={`/admin/verification?ref=${r.ref}`} className="font-semibold underline whitespace-nowrap">{r.ref}</Link></td><td className="td">{r.title}<div className="text-xs text-mute">{r.district}</div></td><td className="td">{r.owner.name || '@' + r.owner.username}</td><td className="td">{r.visits[0]?.slot ?? (CATEGORIES.find((c) => c.key === r.category)?.needsVisit ? <span className="text-[#A00C2F]">Not booked</span> : 'Phone check')}</td><td className="td"><Chip t={r.status === 'NEEDS_INFO' ? 'Needs info' : r.visits[0]?.staffId ? 'Assigned' : 'New'} k={r.status === 'NEEDS_INFO' ? 'info' : r.visits[0]?.staffId ? 'blue' : 'pending'} /></td></tr>)}</Table></Box></div>
      {sel && <div className="flex-[0_1_420px] min-w-[320px]"><Box title={`${sel.ref} · ${sel.title}`}>
        <div className="p-6 flex flex-col gap-5">
          {sp.error === 'checklist' && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Complete every checklist item before approving.</div>}
          {sp.error === 'note' && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Write what the owner needs to fix.</div>}
          {sel.status === 'NEEDS_INFO' && sel.needsInfoNote && <div className="rounded-xl bg-[#FFF1D6] text-[#7A4B00] px-4 py-3 text-sm"><b>Waiting on owner:</b> {sel.needsInfoNote}</div>}
          <div className="text-sm text-[#484848] leading-relaxed"><b>{sel.contactName || sel.owner.name || 'Owner'}</b> · <a href={`tel:${sel.contactPhone}`} className="underline">{sel.contactPhone}</a> · @{sel.owner.username}<br />{catLabel(sel.category)} · {sel.mode === 'rent' ? 'For rent' : 'For sale'} · {rwf(sel.price)}<br />{visit ? <>Visit: {visit.slot}<br />Meet at: {visit.meetAt || '–'}</> : needsVisit ? 'No visit booked: check in person or at the office before approving.' : 'No visit needed: check by phone.'}</div>
          <Link href={`/listings/${sel.ref}`} className="text-sm font-semibold underline">Open public preview</Link>
          {visit && <form action={assignVisit}><input type="hidden" name="id" value={visit.id} /><input type="hidden" name="ref" value={sel.ref} /><button className="btn btn-soft !min-h-[44px]"><Icon name="user" size={18} />{visit.staffId ? 'Reassign to me' : 'Assign to me'}</button></form>}
          <form action={approveListing} className="flex flex-col gap-3"><input type="hidden" name="id" value={sel.id} /><input type="hidden" name="ref" value={sel.ref} />
            <div className="text-sm font-semibold">Checklist <span className="font-normal text-mute">· all five needed to approve</span></div>
            {CHECKS.map(([k, l]) => <label key={k} className="flex gap-3 items-center text-[15px] min-h-[32px] cursor-pointer"><input type="checkbox" name={k} defaultChecked={!!checks[k]} className="w-[22px] h-[22px] accent-[#222]" />{l}</label>)}
            <textarea name="notes" rows={3} defaultValue={visit?.notes} placeholder="Internal notes (staff only)" className="field" aria-label="Internal notes" />
            <div className="flex flex-col gap-2 border-t border-line pt-5 mt-2">
              <button className="btn btn-primary w-full"><Icon name="check" size={18} stroke="#fff" sw={2} />Approve and publish</button>
              <button formAction={saveChecklist} className="btn btn-soft w-full !min-h-[44px]">Save checklist for later</button>
            </div></form>
          <div className="flex flex-col gap-2">
            <form action={requestChanges} className="flex flex-col gap-2"><input type="hidden" name="id" value={sel.id} /><input type="hidden" name="ref" value={sel.ref} /><input name="note" placeholder="What does the owner need to fix?" className="field !min-h-[44px] !py-2" /><button className="btn btn-outline w-full">Request changes</button></form>
            <form action={rejectListing}><input type="hidden" name="id" value={sel.id} /><ConfirmButton message={`Reject ${sel.ref}? It will be removed and any paid promotion refunded.`} className="w-full min-h-[44px] text-sm font-semibold text-[#A00C2F] underline">Reject listing</ConfirmButton></form>
          </div></div></Box></div>}
    </div></>);
}
