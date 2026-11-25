import { Fragment } from 'react';
import Link from 'next/link';
import { count, desc, eq, like, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table, Tile, Tiles } from '@/components/AdminUi';
import { ConfirmButton } from '@/components/AdminClient';
import { requireStaff } from '@/lib/session';
import { catLabel, loadCatalog } from '@/lib/catalog';
import { rolesFor } from '@/lib/adminNav';
import { bizDocs } from '@/lib/business';
import { BUSINESS_CHECKS, BUSINESS_STATUS, BUSINESS_TYPES } from '@/lib/config';
import { parseJson, rwf, timeAgo } from '@/lib/util';
import { approveBusiness, askBusinessInfo, moderateProduct, rejectBusiness, setBusinessSuspended } from '../actions';

export const dynamic = 'force-dynamic';
const btn = 'border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px] bg-white';

export default async function AdminBusinesses({ searchParams }: { searchParams: Promise<{ id?: string; q?: string; error?: string }> }) {
  await loadCatalog();
  await requireStaff(rolesFor('/admin/businesses'));
  const sp = await searchParams;
  const B = schema.businesses, P = schema.products;
  const all = await db.query.businesses.findMany({ with: { owner: { columns: { username: true, name: true } } }, orderBy: desc(B.createdAt) });
  const counts = Object.fromEntries((await db.select({ b: P.businessId, n: count() }).from(P).where(eq(P.status, 'LIVE')).groupBy(P.businessId)).map((r) => [r.b, r.n]));
  const queue = all.filter((b) => b.status === 'PENDING');
  const sel = sp.id ? all.find((b) => b.id === sp.id) : queue[0];
  const products = await db.query.products.findMany({ where: sp.q ? or(like(P.title, `%${sp.q}%`), eq(P.ref, sp.q.toUpperCase())) : undefined, with: { business: { columns: { name: true, slug: true } } }, orderBy: desc(P.createdAt), limit: 25 });
  const checks = sel ? parseJson<Record<string, boolean>>(sel.checklist, {}) : {};
  const back = '/admin/businesses' + (sp.q ? `?q=${encodeURIComponent(sp.q)}` : '');
  return (<>
    <PageHead title="Businesses" sub="Check proof of business before a business page goes public, then keep catalogues clean" />
    <Tiles>
      <Tile label="Waiting for review" value={queue.length} icon="clock" />
      <Tile label="Verified businesses" value={all.filter((b) => b.status === 'APPROVED').length} icon="shield" />
      <Tile label="Live products" value={Object.values(counts).reduce((a, n) => a + n, 0)} icon="list" />
    </Tiles>

    {sel ? (
      <div className="mb-6"><Box title={`Review: ${sel.name}`} right={<Chip t={BUSINESS_STATUS[sel.status]?.label ?? sel.status} k={BUSINESS_STATUS[sel.status]?.tone} />}>
        <div className="p-6 grid lg:grid-cols-2 gap-8">
          <dl className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-2.5 text-sm content-start">
            {([['Trading name', sel.name], ['Registered name', sel.legalName || '–'], ['Type', BUSINESS_TYPES.find((t) => t.key === sel.businessType)?.label ?? sel.businessType], ['TIN / code', sel.tin || '–'], ['Main category', catLabel(sel.sector)], ['Location', `${sel.address ? sel.address + ', ' : ''}${sel.district}`], ['Business phone', sel.phone], ['Applicant', `${sel.owner?.name || '–'} (@${sel.owner?.username ?? '–'}), ${sel.applicantRole || 'role not given'}`], ['Submitted', timeAgo(sel.updatedAt)], ['About', sel.about || '–']] as [string, string][]).map(([k, v]) => <Fragment key={k}><dt className="text-mute">{k}</dt><dd className="font-medium break-words">{v}</dd></Fragment>)}
            <dt className="text-mute">Documents</dt><dd className="flex flex-col gap-1.5">{bizDocs(sel).length === 0 ? <span className="text-[#8C1D18] font-medium">None uploaded</span> : bizDocs(sel).map((d) => <a key={d.name} href={`/api/business-doc/${d.name}`} target="_blank" rel="noreferrer" className="font-semibold underline">{d.label} ({d.name.endsWith('.pdf') ? 'PDF' : 'photo'})</a>)}</dd>
          </dl>
          <form action={askBusinessInfo} className="flex flex-col gap-4"><input type="hidden" name="id" value={sel.id} />
            {sp.error === 'checks' && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Tick every check before approving.</div>}
            {sp.error === 'note' && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Write a note so the applicant knows what to fix.</div>}
            <fieldset className="flex flex-col gap-2.5"><legend className="text-sm font-semibold mb-2">Checklist</legend>
              {BUSINESS_CHECKS.map((c) => <label key={c.key} className="flex gap-3 items-start text-sm cursor-pointer"><input type="checkbox" name={c.key} defaultChecked={checks[c.key]} className="mt-0.5 w-[18px] h-[18px] accent-[#222]" />{c.label}</label>)}</fieldset>
            <div><label className="lbl" htmlFor="note">Note to the applicant</label><textarea id="note" name="note" rows={3} defaultValue={sel.reviewNote ?? ''} placeholder="Required when asking for information or rejecting" className="field !text-sm" /></div>
            <div className="flex flex-wrap gap-2">
              <button formAction={approveBusiness} className={btn + ' !bg-ink !text-white !border-ink'}>Approve and publish</button>
              <button formAction={askBusinessInfo} className={btn}>Ask for information</button>
              <button formAction={rejectBusiness} className={btn + ' !text-[#8C1D18]'}>Reject</button>
            </div></form>
        </div></Box></div>
    ) : <div className="mb-6 card p-8 text-center text-mute">No applications waiting. New ones appear here.</div>}

    <div className="mb-6"><Box title="All businesses"><Table min={860} heads={['Business', 'Sector', 'Status', 'Plan', 'Products', 'Calls / WhatsApp', 'Actions']}>{all.map((b) => (
      <tr key={b.id}><td className="td"><div className="font-semibold">{b.status === 'APPROVED' ? <Link href={`/b/${b.slug}`} className="no-underline hover:underline">{b.name}</Link> : b.name}</div><div className="text-xs text-mute">@{b.owner?.username ?? '–'} · {b.district}</div></td>
        <td className="td">{catLabel(b.sector)}</td><td className="td"><Chip t={BUSINESS_STATUS[b.status]?.label ?? b.status} k={BUSINESS_STATUS[b.status]?.tone} /></td><td className="td">{b.plan === 'pro' ? 'Pro' : 'Free'}</td>
        <td className="td">{counts[b.id] ?? 0}</td><td className="td">{b.calls} / {b.whatsapps}</td>
        <td className="td"><div className="flex gap-2"><Link href={`/admin/businesses?id=${b.id}`} className={btn + ' no-underline inline-flex items-center'}>Review</Link>
          {['APPROVED', 'SUSPENDED'].includes(b.status) && <form action={setBusinessSuspended}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="back" value={back} />{b.status === 'APPROVED' ? <ConfirmButton message={`Suspend ${b.name}? Its page and products are hidden until you reinstate it.`} className={btn}>Suspend</ConfirmButton> : <button className={btn}>Reinstate</button>}</form>}</div></td></tr>))}</Table></Box></div>

    <Box title="Products" right={<form className="flex gap-2"><input name="q" defaultValue={sp.q} placeholder="Title or ref" aria-label="Search products" className="field !min-h-[40px] !py-1.5 !text-sm !w-[200px]" /><button className={btn}>Search</button></form>}>
      <Table min={820} heads={['Product', 'Business', 'Category', 'Price', 'Status', 'Action']}>{products.map((p) => (
        <tr key={p.id}><td className="td"><Link href={`/b/${p.business.slug}/p/${p.ref}`} className="font-semibold no-underline hover:underline">{p.title}</Link><div className="text-xs text-mute">{p.ref}</div></td><td className="td">{p.business.name}</td><td className="td">{p.category}</td><td className="td">{rwf(p.price)}</td>
          <td className="td"><Chip t={p.status === 'LIVE' ? 'Live' : p.status === 'HIDDEN' ? 'Hidden by business' : 'Removed'} k={p.status === 'LIVE' ? 'live' : p.status === 'REMOVED' ? 'info' : 'off'} /></td>
          <td className="td"><form action={moderateProduct} className="flex gap-2"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="back" value={back} />{p.status === 'REMOVED' ? <button className={btn}>Restore</button> : <><select name="reason" aria-label="Reason" className="field !min-h-[36px] !py-1 !text-[13px] !w-[170px]"><option>Misleading or wrong details</option><option>Prohibited item</option><option>Duplicate product</option><option>Wrong category</option></select><ConfirmButton message={`Remove ${p.title}?`} className={btn}>Remove</ConfirmButton></>}</form></td></tr>))}</Table></Box>
  </>);
}
