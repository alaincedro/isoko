import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon, catIcon } from '@/components/Icon';
import { ListingCard, tintFor } from '@/components/ListingCard';
import { requireUser } from '@/lib/session';
import { LISTING_STATUS, PRICING, REQUEST_LABEL, REQUEST_STATUS } from '@/lib/config';
import { rwf, unitLabel } from '@/lib/util';
import { logoutAction } from '../login/actions';
import { buyBusinessPlan } from '../promote/actions';
import { closeListing, removeListing, renewListing, updateProfile } from './actions';

export const dynamic = 'force-dynamic';
const TABS = [['listings', 'My listings', 'list'], ['requests', 'My requests', 'chat'], ['favorites', 'Favorites', 'heart'], ['business', 'My business', 'shop'], ['settings', 'Profile & settings', 'user']];

export default async function Account({ searchParams }: { searchParams: Promise<{ tab?: string; posted?: string; paid?: string; payment?: string; saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const u = await requireUser('/account');
  const tab = TABS.some((t) => t[0] === sp.tab) ? sp.tab! : 'listings';
  const note = sp.posted ? `Listing ${sp.posted} submitted. Our team will verify it${''} and publish it.` : sp.paid ? `Payment received. ${sp.paid} is now promoted.` : sp.payment === 'pending' ? 'Payment started. We will activate your promotion once it is confirmed.' : sp.saved && sp.tab !== 'settings' ? 'Changes saved.' : '';
  const my = await db.query.listings.findMany({ where: eq(schema.listings.ownerId, u.id), with: { photos: { limit: 1 } }, orderBy: desc(schema.listings.createdAt) });
  const reqs = tab === 'requests' ? await db.query.requests.findMany({ where: eq(schema.requests.userId, u.id), with: { events: true }, orderBy: desc(schema.requests.createdAt) }) : [];
  const favs = tab === 'favorites' ? await db.query.favorites.findMany({ where: eq(schema.favorites.userId, u.id), with: { listing: { with: { photos: { limit: 1 } } } } }) : [];
  const [biz] = tab === 'business' ? await db.select().from(schema.businesses).where(eq(schema.businesses.ownerId, u.id)).limit(1) : [];
  const sum = (k: 'views' | 'calls' | 'whatsapps') => my.reduce((a, l) => a + l[k], 0);
  return (
    <Shell>
      <div className="flex flex-wrap max-w-[1280px] mx-auto">
        <aside className="flex-[0_0_260px] px-6 py-8 flex flex-col gap-1">
          <div className="text-xs font-semibold text-mute mb-2 ml-3.5">MY ACCOUNT</div>
          {TABS.map(([k, l, i]) => (<Link key={k} href={`/account?tab=${k}`} className={'flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] min-h-[44px] no-underline ' + (tab === k ? 'bg-wash font-semibold' : 'font-medium')}><Icon name={i} size={20} sw={1.8} />{l}</Link>))}
          <form action={logoutAction} className="mt-4"><button className="px-3.5 py-3 text-sm font-semibold underline min-h-[44px]">Log out</button></form>
        </aside>
        <main className="flex-[999_1_640px] min-w-0 px-5 md:px-10 py-8">
          <div className="text-sm text-mute">Welcome back{u.name ? `, ${u.name}` : ''}</div>
          {note && <div role="status" className="mt-3 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">{note}</div>}

          {tab === 'listings' && (<>
            <div className="flex flex-wrap justify-between items-center gap-3 mt-1 mb-6"><h1 className="text-[32px] font-bold tracking-tight">My listings</h1><Link href="/post" className="btn btn-dark"><Icon name="plus" size={18} stroke="#fff" sw={2} />Post an ad</Link></div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4 mb-6">{[['Active listings', my.filter((l) => l.status === 'LIVE').length, 'list'], ['Views', sum('views'), 'eye'], ['Calls', sum('calls'), 'phone'], ['WhatsApp chats', sum('whatsapps'), 'chat']].map(([a, b, i]) => (
              <div key={a as string} className="card p-5"><div className="flex justify-between items-center text-sm text-mute font-medium">{a}<Icon name={i as string} size={20} /></div><div className="text-[30px] font-bold tracking-tight mt-2.5">{(b as number).toLocaleString('en-US')}</div></div>))}</div>
            {my.length === 0 ? <div className="card p-12 text-center"><div className="text-lg font-semibold">No listings yet</div><p className="text-mute mt-2 mb-5">Post your first ad. Verification visits are free.</p><Link href="/post" className="btn btn-primary">Post an ad</Link></div> : (
              <div className="card overflow-x-auto"><table className="w-full min-w-[720px] border-collapse"><thead><tr>{['Listing', 'Status', 'Views', 'Calls', 'WhatsApp', 'Actions'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{my.map((l) => { const s = LISTING_STATUS[l.status]; const promoted = l.promotedUntil && l.promotedUntil > new Date(); return (
                <tr key={l.id}><td className="td"><div className="flex gap-3 items-center"><div className="w-12 h-12 rounded-[10px] shrink-0 flex items-center justify-center overflow-hidden" style={{ background: tintFor(l.category) }}>{l.photos[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={l.photos[0].url} alt="" className="w-full h-full object-cover" /> : <Icon name={catIcon(l.category)} size={22} sw={1.2} className="opacity-40" />}</div>
                  <div><Link href={`/listings/${l.ref}`} className="font-semibold no-underline hover:underline">{l.title}</Link><div className="text-xs text-mute">Ref {l.ref} · {l.district} · {rwf(l.price)} {unitLabel(l.priceUnit)}</div>{l.needsInfoNote && <div className="text-xs text-[#8C1D18] mt-1">{l.needsInfoNote}</div>}</div></div></td>
                  <td className="td"><span className={`chip chip-${s.tone}`}>{s.label}</span>{promoted && <span className="chip chip-brand ml-1.5">Promoted</span>}</td><td className="td">{l.views}</td><td className="td">{l.calls}</td><td className="td">{l.whatsapps}</td>
                  <td className="td"><div className="flex gap-2 flex-wrap items-center">
                    <Link href={`/account/listings/${l.ref}`} className="border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold no-underline min-h-[36px] flex items-center">Edit</Link>
                    {['LIVE', 'PENDING_VISIT'].includes(l.status) && <Link href={`/promote/${l.ref}`} className="border border-ink rounded-[10px] px-3 py-2 text-[13px] font-semibold no-underline min-h-[36px] flex items-center">Promote</Link>}
                    {l.status === 'EXPIRED' && <form action={renewListing}><input type="hidden" name="ref" value={l.ref} /><button className="border border-ink rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px]">Renew</button></form>}
                    {l.status === 'LIVE' && <form action={closeListing}><input type="hidden" name="ref" value={l.ref} /><button className="border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px]">{l.mode === 'rent' ? 'Mark rented' : 'Mark sold'}</button></form>}
                  </div></td></tr>); })}</tbody></table></div>)}
          </>)}

          {tab === 'requests' && (<>
            <div className="flex flex-wrap justify-between items-center gap-3 mt-1 mb-6"><h1 className="text-[32px] font-bold tracking-tight">My requests</h1><Link href="/request" className="btn btn-dark"><Icon name="plus" size={18} stroke="#fff" sw={2} />New request</Link></div>
            {reqs.length === 0 ? <div className="card p-12 text-center text-mute">No requests yet.</div> : <div className="flex flex-col gap-4">{reqs.map((r) => { const at = REQUEST_STATUS.indexOf(r.status as (typeof REQUEST_STATUS)[number]); return (
              <div key={r.id} className="card p-6"><div className="flex flex-wrap justify-between gap-3"><div><div className="text-xs text-mute">Request {r.ref} · sent {r.createdAt.toLocaleDateString('en-GB')}</div><div className="text-lg font-semibold mt-1">{r.mode === 'rent' ? 'Rent' : 'Buy'}: {r.description || r.category}</div><div className="text-sm text-mute mt-0.5">{r.district || 'Anywhere'}{r.budgetMax ? ` · up to ${rwf(r.budgetMax)}` : ''}</div></div><span className={'chip h-fit ' + (r.status === 'CLOSED' ? 'chip-off' : r.status === 'NEW' ? 'chip-pending' : 'chip-live')}>{REQUEST_LABEL[r.status]}</span></div>
                <ol className="mt-5 flex flex-wrap gap-x-6 gap-y-2">{REQUEST_STATUS.map((s, i) => <li key={s} className={'flex items-center gap-2 text-sm ' + (i <= at ? 'font-semibold' : 'text-mute')}><span className={'w-3.5 h-3.5 rounded-full border-2 ' + (i <= at ? 'bg-ink border-ink' : 'border-[#B0B0B0]')} />{REQUEST_LABEL[s]}</li>)}</ol></div>); })}</div>}
          </>)}

          {tab === 'favorites' && (<><h1 className="text-[32px] font-bold tracking-tight mt-1 mb-6">Favorites</h1>
            {favs.length === 0 ? <div className="card p-12 text-center text-mute">Tap the heart on a listing to save it here.</div> : <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-5 gap-y-7">{favs.map((f) => <ListingCard key={f.listingId} l={f.listing} fav />)}</div>}</>)}

          {tab === 'business' && (<><h1 className="text-[32px] font-bold tracking-tight mt-1 mb-6">My business</h1>
            {!biz ? <div className="card p-12 text-center"><p className="text-mute mb-5">You have not listed a business yet.</p><Link href="/businesses/new" className="btn btn-primary">List your business</Link></div> : (
              <div className="card p-6 max-w-[640px] flex flex-col gap-4"><div className="flex justify-between gap-3"><div><div className="text-xl font-semibold">{biz.name}</div><div className="text-sm text-mute">{biz.sector} · {biz.district}</div></div><span className={'chip h-fit ' + (biz.plan === 'pro' ? 'chip-live' : 'chip-off')}>{biz.plan === 'pro' ? 'Pro plan' : 'Free plan'}</span></div>
                {biz.plan !== 'pro' && <form action={buyBusinessPlan} className="border-t border-line pt-4 flex flex-col gap-4"><div className="text-[15px] leading-relaxed">Pro plan: verified badge, priority placement and unlimited listings. <b>{rwf(PRICING.businessYear)} per year.</b></div>
                  <div className="grid grid-cols-2 gap-3"><select name="method" className="field" aria-label="Payment method">{PRICING.methods.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select><input name="phone" defaultValue={u.phone ?? ''} className="field" aria-label="Mobile Money number" /></div><button className="btn btn-primary self-start">Pay {rwf(PRICING.businessYear)}</button></form>}</div>)}</>)}

          {tab === 'settings' && (<><h1 className="text-[32px] font-bold tracking-tight mt-1 mb-6">Profile and settings</h1>
            {sp.saved && <div role="status" className="mb-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">Saved.</div>}
            {sp.error && <div role="alert" className="mb-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{sp.error === 'phone-taken' ? 'That phone number is already on another account.' : 'Enter a valid Rwandan mobile number, e.g. 078 123 4567.'}</div>}
            <form action={updateProfile} className="card p-8 flex flex-col gap-5 max-w-[560px]">
              <div><label className="lbl" htmlFor="n">Full name</label><input id="n" name="name" defaultValue={u.name || ''} className="field" /></div>
              <div><label className="lbl">Username</label><div className="field bg-wash text-mute">@{u.username}</div></div>
              <div><label className="lbl" htmlFor="ph">Phone</label><input id="ph" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={u.phone ?? ''} placeholder="078 123 4567" className="field" /><div className="text-xs text-mute mt-1.5">Optional. We fill it in for you when you post an ad or pay. Never shown on your listings.</div></div>
              <div><label className="lbl" htmlFor="e">Email</label><input id="e" name="email" type="email" defaultValue={u.email || ''} className="field" /></div>
              <div><label className="lbl" htmlFor="l">Language</label><select id="l" name="lang" defaultValue={u.lang} className="field"><option value="en">English</option><option value="rw">Kinyarwanda</option></select></div>
              <button className="btn btn-dark self-start">Save changes</button></form></>)}
        </main>
      </div>
    </Shell>
  );
}
