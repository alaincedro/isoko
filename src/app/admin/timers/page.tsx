import Link from 'next/link';
import { and, desc, eq, isNotNull, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table } from '@/components/AdminUi';
import { ConfirmButton } from '@/components/AdminClient';
import { Countdown } from '@/components/Countdown';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';
import { ONLINE_PACKAGES } from '@/lib/config';
import { windowState } from '@/lib/onlineWindow';
import { rwf, timeAgo } from '@/lib/util';
import { clearOnlineTimer, setOnlineTimer } from '../actions';

export const dynamic = 'force-dynamic';
const ERR: Record<string, string> = {
  missing: 'No listing or product has that reference.', package: 'Choose the package that was paid for.', until: 'A custom period needs an end date and time.',
  order: 'The end must be after the start.', past: 'The end is already in the past.',
};
const STATE: Record<string, [string, string]> = { none: ['No timer', 'off'], scheduled: ['Scheduled', 'blue'], online: ['Online', 'live'], ended: ['Ended, offline', 'off'] };
/** Date → "YYYY-MM-DDTHH:mm" in Kigali time, for datetime-local inputs. */
const local = (d: Date) => new Date(d.getTime() + 2 * 3.6e6).toISOString().slice(0, 16);
const show = (d: Date | null) => (d ? d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' }) : '–');
const pkgLabel = (k: string | null) => ONLINE_PACKAGES.find((p) => p.key === k)?.label ?? k ?? '–';

/** ADMIN only: set how long a paid package keeps a listing or product online. Outside the period it goes offline by itself. */
export default async function Timers({ searchParams }: { searchParams: Promise<{ ref?: string; error?: string }> }) {
  await requireStaff(rolesFor('/admin/timers'));
  const sp = await searchParams;
  const ref = (sp.ref ?? '').trim().toUpperCase();
  const L = schema.listings, P = schema.products;

  // The item being edited, with the owner's paid packages for reference.
  const [l] = ref ? await db.select().from(L).where(eq(L.ref, ref)).limit(1) : [];
  const [pr] = ref && !l ? await db.select({ p: P, biz: schema.businesses }).from(P).innerJoin(schema.businesses, eq(schema.businesses.id, P.businessId)).where(eq(P.ref, ref)).limit(1) : [];
  const item = l ? { kind: 'Listing', ref: l.ref, title: l.title, owner: l.contactName, status: l.status, w: l, href: `/listings/${l.ref}` }
    : pr ? { kind: 'Product', ref: pr.p.ref, title: pr.p.title, owner: pr.biz.name, status: pr.p.status, w: pr.p, href: `/b/${pr.biz.slug}/p/${pr.p.ref}` } : null;
  const paid = l ? await db.select().from(schema.payments).where(and(eq(schema.payments.listingId, l.id), eq(schema.payments.status, 'PAID'))).orderBy(desc(schema.payments.createdAt)).limit(5)
    : pr?.biz.ownerId ? await db.select().from(schema.payments).where(and(eq(schema.payments.userId, pr.biz.ownerId), eq(schema.payments.kind, 'BUSINESS'), eq(schema.payments.status, 'PAID'))).orderBy(desc(schema.payments.createdAt)).limit(5) : [];
  const suggested = paid[0]?.kind === 'PREMIUM' && paid[0].days ? `premium-${paid[0].days}` : paid[0]?.kind === 'BUSINESS' ? 'business-year' : l ? 'premium-7' : 'business-year';

  // Everything that has a timer.
  const [ls, ps] = await Promise.all([
    db.select({ ref: L.ref, title: L.title, from: L.onlineFrom, until: L.onlineUntil, pkg: L.onlinePackage, at: L.onlineSetAt }).from(L).where(or(isNotNull(L.onlineFrom), isNotNull(L.onlineUntil))),
    db.select({ ref: P.ref, title: P.title, from: P.onlineFrom, until: P.onlineUntil, pkg: P.onlinePackage, at: P.onlineSetAt }).from(P).where(or(isNotNull(P.onlineFrom), isNotNull(P.onlineUntil))),
  ]);
  const all = [...ls.map((x) => ({ ...x, kind: 'Listing' })), ...ps.map((x) => ({ ...x, kind: 'Product' }))].sort((a, b) => (a.until?.getTime() ?? 0) - (b.until?.getTime() ?? 0));
  const now = new Date();
  const btn = 'border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px] bg-white';

  return (<>
    <PageHead title="Online timers" sub="How long a paid package keeps a listing or product online. Only admins can set or change a timer; owners see the countdown. When it ends, the item goes offline by itself." />
    {sp.error && ERR[sp.error] && <div role="alert" className="mb-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{ERR[sp.error]}</div>}

    <div className="mb-6"><Box title="Find a listing or product">
      <form className="p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]"><label className="lbl" htmlFor="r">Reference</label><input id="r" name="ref" defaultValue={ref} placeholder="e.g. H-1042 or P-10012" className="field uppercase" /></div>
        <button className="btn btn-dark !min-h-[48px]">Open</button>
      </form>
    </Box></div>

    {ref && !item && <div className="mb-6 rounded-xl bg-wash px-4 py-3 text-sm">Nothing found with reference {ref}.</div>}
    {item && (() => { const st = windowState(item.w, now); return (
      <div className="mb-6"><Box title={`${item.kind} ${item.ref}`} right={<Link href={item.href} className="text-sm font-semibold underline">View page</Link>}>
        <div className="p-6 grid lg:grid-cols-[1fr_1.1fr] gap-8">
          <div className="flex flex-col gap-3 text-sm">
            <div className="text-[17px] font-semibold">{item.title}</div>
            <div className="text-mute">{item.owner} · status {item.status.toLowerCase().replace('_', ' ')}</div>
            <div className="flex flex-wrap items-center gap-2"><Chip t={STATE[st][0]} k={STATE[st][1]} />{st !== 'none' && <Countdown from={item.w.onlineFrom?.toISOString()} until={item.w.onlineUntil?.toISOString()} />}</div>
            {st !== 'none' && <div className="rounded-xl border border-line divide-y divide-line">
              {[['Package', pkgLabel(item.w.onlinePackage)], ['Online from', show(item.w.onlineFrom)], ['Offline at', show(item.w.onlineUntil)], ['Set', item.w.onlineSetAt ? timeAgo(item.w.onlineSetAt) : '–']].map(([a, b]) => (
                <div key={a} className="grid grid-cols-[120px_1fr] gap-3 px-4 py-2.5"><span className="text-mute">{a}</span><span className="font-medium">{b}</span></div>))}</div>}
            <div className="mt-2"><div className="text-xs font-semibold text-mute mb-1.5">PAID PACKAGES</div>
              {paid.length === 0 ? <div className="text-mute">No paid package found for this {item.kind.toLowerCase()}. Check Revenue &amp; payments before setting a timer.</div>
                : <ul className="flex flex-col gap-1">{paid.map((p) => <li key={p.id}>{p.kind === 'PREMIUM' ? `Premium Express, ${p.days} days` : 'Business plan, 1 year'} · {rwf(p.amount)} · {timeAgo(p.createdAt)}</li>)}</ul>}</div>
          </div>
          <div className="flex flex-col gap-4">
            <form action={setOnlineTimer} className="flex flex-col gap-4"><input type="hidden" name="ref" value={item.ref} />
              <div><label className="lbl" htmlFor="pk">Package paid for</label>
                <select id="pk" name="package" defaultValue={item.w.onlinePackage ?? suggested} className="field">{ONLINE_PACKAGES.filter((p) => p.for.includes(item.kind.toLowerCase())).map((p) => <option key={p.key} value={p.key}>{p.label}{p.amount ? ` · ${rwf(p.amount)}` : ''}</option>)}</select></div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div><label className="lbl" htmlFor="fr">Online from</label><input id="fr" type="datetime-local" name="from" defaultValue={local(item.w.onlineFrom ?? now)} className="field" /></div>
                <div><label className="lbl" htmlFor="un">Offline at <span className="text-mute font-normal">(optional)</span></label><input id="un" type="datetime-local" name="until" defaultValue={item.w.onlineUntil ? local(item.w.onlineUntil) : ''} className="field" /></div>
              </div>
              <p className="text-xs text-mute -mt-2">Kigali time. Leave &ldquo;Offline at&rdquo; empty to use the package length from the start. A custom period needs an end.</p>
              <button className="btn btn-dark self-start !min-h-[44px]">{st === 'none' ? 'Start timer' : 'Update timer'}</button>
            </form>
            {st !== 'none' && <form action={clearOnlineTimer}><input type="hidden" name="ref" value={item.ref} />
              <ConfirmButton message="Remove this timer? The item goes back to normal listing rules." className="text-sm font-semibold underline min-h-[44px]">Remove timer</ConfirmButton></form>}
          </div>
        </div>
      </Box></div>); })()}

    <Box title="All timers"><Table min={820} heads={['Item', 'Package', 'Online from', 'Offline at', 'Time', '']}>
      {all.length === 0 ? <tr><td className="td text-mute" colSpan={6}>No timers yet.</td></tr> : all.map((x) => (
        <tr key={x.kind + x.ref}><td className="td"><b>{x.ref}</b> <span className="text-mute">· {x.kind}</span><div className="text-xs text-mute">{x.title}</div></td><td className="td">{pkgLabel(x.pkg)}</td>
          <td className="td whitespace-nowrap">{show(x.from)}</td><td className="td whitespace-nowrap">{show(x.until)}</td>
          <td className="td"><Countdown from={x.from?.toISOString()} until={x.until?.toISOString()} /></td>
          <td className="td"><Link href={`/admin/timers?ref=${x.ref}`} className={btn + ' no-underline inline-flex items-center'}>Edit</Link></td></tr>))}
    </Table></Box>
  </>);
}
