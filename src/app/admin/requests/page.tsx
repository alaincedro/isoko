import { db } from '@/lib/db';
import { PageHead } from '@/components/AdminUi';
import { REQUEST_LABEL, REQUEST_STATUS, POLICY } from '@/lib/config';
import { catLabel, loadCatalog } from '@/lib/catalog';
import { rwf, timeAgo } from '@/lib/util';
import { updateRequest } from '../actions';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';


export default async function Requests() {
  await loadCatalog();
  await requireStaff(rolesFor('/admin/requests'));
  const rows = await db.query.requests.findMany({ orderBy: (t, { asc }) => [asc(t.createdAt)], with: { events: { orderBy: (e, { desc }) => [desc(e.createdAt)], limit: 3 } } });
  return (<>
    <PageHead title="Requests" sub={`Call every client back within ${POLICY.requestCallbackHours} hours`} />
    <div className="flex gap-4 overflow-x-auto items-start pb-4">
      {REQUEST_STATUS.map((s) => { const col = rows.filter((r) => r.status === s); return (
        <div key={s} className="flex-[0_0_300px] bg-[#EFEFEF] rounded-2xl p-3 flex flex-col gap-3">
          <div className="flex justify-between px-1.5 py-1 text-sm font-semibold"><span>{REQUEST_LABEL[s]}</span><span className="text-mute">{col.length}</span></div>
          {col.map((r) => { const late = s === 'NEW' && Date.now() - r.createdAt.getTime() > POLICY.requestCallbackHours * 3600_000; return (
            <div key={r.id} className="bg-white border border-line rounded-xl p-4 flex flex-col gap-2">
              <div className="flex justify-between text-xs text-mute"><span>{r.ref} · {r.source}{r.agentCode ? ` ${r.agentCode}` : ''}</span><span className={late ? 'text-[#A00C2F] font-semibold' : ''}>{timeAgo(r.createdAt)}</span></div>
              <div className="text-[15px] font-semibold leading-snug">{r.mode === 'rent' ? 'Rent' : 'Buy'}: {r.description || catLabel(r.category)}</div>
              <div className="text-[13px] text-mute">{r.district || 'Anywhere'}{r.budgetMax ? ` · up to ${rwf(r.budgetMax)}` : ''}</div>
              <a href={`tel:${r.phone}`} className="text-sm font-semibold underline">{r.name} · {r.phone}</a>
              {r.events.some((e) => e.note) && <ul className="flex flex-col gap-1 text-[13px] text-[#484848] bg-wash rounded-lg px-3 py-2">{r.events.filter((e) => e.note).map((e) => <li key={e.id}><span className="text-mute">{timeAgo(e.createdAt)}:</span> {e.note}</li>)}</ul>}
              <form action={updateRequest} className="flex flex-col gap-2 border-t border-[#EBEBEB] pt-2"><input type="hidden" name="id" value={r.id} />
                <select name="status" defaultValue={r.status} className="field !min-h-[40px] !py-1.5 !text-sm" aria-label="Status">{REQUEST_STATUS.map((x) => <option key={x} value={x}>{REQUEST_LABEL[x]}</option>)}</select>
                <input name="note" aria-label="Note (optional)" placeholder="Note (optional)" className="field !min-h-[40px] !py-1.5 !text-sm" />
                <button className="rounded-[10px] bg-ink text-white text-[13px] font-semibold min-h-[40px] hover:bg-black">Update</button></form>
            </div>); })}
        </div>); })}
    </div></>);
}
