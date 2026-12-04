import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table } from '@/components/AdminUi';
import { DISTRICTS, POLICY, PRICING, STAFF_ROLES, LISTING_PLANS } from '@/lib/config';
import { allCats, loadCatalog } from '@/lib/catalog';
import { addStaff, removeStaff } from '../actions';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';
import { ConfirmButton } from '@/components/AdminClient';


export default async function Settings({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await loadCatalog();
  const me = await requireStaff(rolesFor('/admin/settings'));
  const sp = await searchParams;
  const staff = await db.select().from(schema.users).where(eq(schema.users.role, 'STAFF'));
  const can: Record<string, string> = { ADMIN: 'Everything', VERIFIER: 'Verification, listings and reports', CALLCENTRE: 'Requests and callbacks', FINANCE: 'Payments, refunds and agent rewards' };
  return (<>
    <PageHead title="Settings" sub="Prices, rules and staff. Prices and rules live in src/lib/config.ts." />
    <div className="grid grid-cols-[repeat(auto-fit,minmax(420px,1fr))] gap-6 items-start">
      <Box title="Plans and prices"><div className="p-6 text-body leading-loose">{PRICING.premium.map((p) => <div key={p.days} className="flex justify-between"><span>Premium Express · {p.days} days</span><b>RWF {p.amount.toLocaleString('en-US')}</b></div>)}<div className="flex justify-between"><span>Business plan · 1 year</span><b>RWF {PRICING.businessYear.toLocaleString('en-US')}</b></div>{LISTING_PLANS.tiers.map((t) => <div key={t.key} className="flex justify-between"><span>Listing plan {t.label} · {t.live} listings, {t.visits} visits</span><b>RWF {t.monthly.toLocaleString('en-US')} / month</b></div>)}<div className="flex justify-between"><span>Standard listing</span><b>Free · {POLICY.listingLiveDays} days</b></div></div></Box>
      <Box title="Rules"><div className="p-6 text-body leading-loose">{[['Max active listings (free account)', POLICY.maxLivePerUser], ['Verification visit target', `${POLICY.visitSlaHours} h`], ['Request callback target', `${POLICY.requestCallbackHours} h`], ['Agent reward per matched request', `RWF ${POLICY.agentRewardPerMatch.toLocaleString('en-US')}`], ['Promotion refund window', `${POLICY.refundWindowHours} h`]].map(([k, v]) => <div key={k as string} className="flex justify-between gap-4"><span>{k}</span><b>{v}</b></div>)}</div></Box>
      <Box title="Categories" right={<Link href="/admin/categories" className="text-sm font-semibold underline">Manage categories</Link>}><div className="p-6 flex flex-wrap gap-2">{allCats().map((c) => <span key={c.slug} className={'border border-line rounded-full px-3.5 py-2 text-sm font-semibold ' + (c.active ? '' : 'opacity-50 line-through')}>{c.name}{c.needsVisit ? ' · visit' : ''}</span>)}</div></Box>
      <Box title={`Districts (${DISTRICTS.length})`}><div className="p-6 flex flex-wrap gap-2">{DISTRICTS.map((d) => <span key={d} className="border border-line rounded-full px-3 py-1.5 text-sm">{d}</span>)}</div></Box>
      <Box title="Staff"><Table min={520} heads={['Name', 'Username', 'Role', '']}>{staff.map((s) => <tr key={s.id}><td className="td font-semibold">{s.name}</td><td className="td">@{s.username}</td><td className="td"><Chip t={s.staffRole || ''} k="primary" /> <span className="text-xs text-mute ml-1">{can[s.staffRole || '']}</span></td><td className="td">{s.id === me.id ? <span className="text-xs text-mute">You</span> : <form action={removeStaff}><input type="hidden" name="id" value={s.id} /><ConfirmButton message={`Remove staff access for @${s.username}? Their account stays, as a normal user.`} className="text-small font-semibold underline min-h-[36px]">Remove</ConfirmButton></form>}</td></tr>)}</Table>
        <form action={addStaff} className="p-6 border-t border-line flex flex-col gap-3">{sp.error && <div role="alert" className="text-sm text-danger">{sp.error === 'password' ? 'New staff accounts need a temporary password of at least 8 characters.' : 'Enter a valid username and role.'}</div>}
          <div className="text-sm font-semibold">Add or change a staff member</div><div className="grid grid-cols-2 gap-3"><input name="name" placeholder="Name" className="field !min-h-[44px] !py-2" aria-label="Name" /><input name="username" placeholder="Username" autoCapitalize="none" autoComplete="off" className="field !min-h-[44px] !py-2" aria-label="Username" /><input name="password" type="password" placeholder="Temporary password (new accounts)" autoComplete="new-password" className="field !min-h-[44px] !py-2" aria-label="Temporary password" /><select name="staffRole" className="field !min-h-[44px] !py-2" aria-label="Role">{STAFF_ROLES.map((r) => <option key={r}>{r}</option>)}</select></div><button className="btn btn-dark self-start !min-h-[44px]">Save staff member</button></form></Box>
    </div></>);
}
