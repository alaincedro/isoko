import Link from 'next/link';
import { asc, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table } from '@/components/AdminUi';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';
import { catLabel, loadCatalog } from '@/lib/catalog';
import { parseJson, timeAgo } from '@/lib/util';
import { currentData, diffEdit, type EditData } from '@/lib/listingEdits';
import { approveEdit, rejectEdit } from '../actions';

export const dynamic = 'force-dynamic';
const btn = 'border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px] bg-white';

export default async function Edits({ searchParams }: { searchParams: Promise<{ id?: string; error?: string }> }) {
  await loadCatalog();
  await requireStaff(rolesFor('/admin/edits'));
  const sp = await searchParams;
  const E = schema.listingEdits;
  const queue = await db.query.listingEdits.findMany({ where: eq(E.status, 'PENDING'), with: { listing: { with: { owner: { columns: { name: true, username: true } } } } }, orderBy: asc(E.createdAt) });
  const recent = await db.query.listingEdits.findMany({ where: (e, { ne }) => ne(e.status, 'PENDING'), with: { listing: { columns: { ref: true, title: true } } }, orderBy: desc(E.reviewedAt), limit: 10 });
  const sel = queue.find((e) => e.id === sp.id) ?? queue[0];
  let view: { rows: [string, string, string][]; before: EditData; after: EditData } | null = null;
  if (sel) {
    const photos = await db.select({ url: schema.photos.url }).from(schema.photos).where(eq(schema.photos.listingId, sel.listingId)).orderBy(asc(schema.photos.position));
    const before = currentData(sel.listing, photos);
    const after = parseJson<EditData>(sel.data, before);
    view = { rows: diffEdit(before, after, sel.listing.category), before, after };
  }
  const photosChanged = view && view.before.photos.join() !== view.after.photos.join();
  const Strip = ({ urls }: { urls: string[] }) => urls.length ? <div className="flex gap-2 flex-wrap">{urls.map((u) => (
    // eslint-disable-next-line @next/next/no-img-element
    <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u + '?s=sm'} alt="" className="w-20 h-20 rounded-lg object-cover border border-line" /></a>))}</div> : <span className="text-mute text-sm">No photos</span>;
  return (<>
    <PageHead title="Listing changes" sub="Owners' edits to public listings. Buyers see the approved version until you approve the change." />
    {queue.length > 0 && <div className="mb-6"><Box title={`${queue.length} waiting`}><Table min={720} heads={['Listing', 'Owner', 'Fields changed', 'Sent']}>{queue.map((e) => (
      <tr key={e.id} className={e.id === sel?.id ? 'bg-wash' : ''}><td className="td"><Link href={`/admin/edits?id=${e.id}`} className="font-semibold underline">{e.listing.ref}</Link><div className="text-xs text-mute">{e.listing.title}</div></td>
        <td className="td">{e.listing.owner.name || '@' + e.listing.owner.username}</td>
        <td className="td">{(() => { const b = currentData(e.listing, []); return diffEdit(b, parseJson<EditData>(e.data, b), e.listing.category).map(([f]) => f).join(', ') || 'Photos'; })()}</td>
        <td className="td">{timeAgo(e.createdAt)}</td></tr>))}</Table></Box></div>}

    {sel && view ? (
      <div className="mb-6"><Box title={`${sel.listing.ref} · ${sel.listing.title}`} right={<Link href={`/listings/${sel.listing.ref}`} target="_blank" className="text-sm font-semibold underline">Open live listing</Link>}>
        <div className="p-6 flex flex-col gap-6">
          <div className="text-sm text-mute">{catLabel(sel.listing.category)} · by {sel.listing.owner.name || '@' + sel.listing.owner.username} · sent {timeAgo(sel.createdAt)}</div>
          {view.rows.length > 0 ? <Table min={640} heads={['Field', 'Now (public)', 'Proposed']}>{view.rows.map(([f, a, b]) => (
            <tr key={f}><td className="td font-semibold whitespace-nowrap align-top">{f}</td><td className="td align-top whitespace-pre-line text-mute line-through decoration-[#B0B0B0]">{a}</td><td className="td align-top whitespace-pre-line bg-[#E3F4EA]/50">{b}</td></tr>))}</Table>
            : <div className="text-sm">Only the photos changed.</div>}
          {photosChanged && <div className="grid md:grid-cols-2 gap-6"><div><div className="text-sm font-semibold mb-2">Photos now</div><Strip urls={view.before.photos} /></div><div><div className="text-sm font-semibold mb-2">Proposed photos</div><Strip urls={view.after.photos} /></div></div>}
          {(view.rows.some(([f]) => ['Contact phone', 'Price', 'Location'].includes(f))) && <div className="rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm">Price, location or phone changed. Check these against the verification visit before approving.</div>}
          <form action={approveEdit} className="flex flex-col gap-3 max-w-[640px]"><input type="hidden" name="id" value={sel.id} />
            {sp.error === 'note' && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Write a note so the owner knows what to fix.</div>}
            <label className="lbl !mb-0" htmlFor="note">Note to the owner</label><textarea id="note" name="note" rows={2} placeholder="Required when rejecting" className="field !text-sm" />
            <div className="flex gap-2"><button className={btn + ' !bg-ink !text-white !border-ink'}>Approve and publish</button><button formAction={rejectEdit} className={btn + ' !text-[#8C1D18]'}>Reject</button></div>
          </form>
        </div></Box></div>
    ) : <div className="mb-6 card p-8 text-center text-mute">No changes waiting. When an owner edits a public listing, it appears here.</div>}

    {recent.length > 0 && <Box title="Recently reviewed"><Table min={560} heads={['Listing', 'Decision', 'Note', 'When']}>{recent.map((e) => (
      <tr key={e.id}><td className="td"><Link href={`/listings/${e.listing.ref}`} className="font-semibold underline">{e.listing.ref}</Link><div className="text-xs text-mute">{e.listing.title}</div></td><td className="td"><Chip t={e.status === 'APPROVED' ? 'Approved' : 'Rejected'} k={e.status === 'APPROVED' ? 'live' : 'info'} /></td><td className="td">{e.note ?? '–'}</td><td className="td">{e.reviewedAt ? timeAgo(e.reviewedAt) : '–'}</td></tr>))}</Table></Box>}
  </>);
}
