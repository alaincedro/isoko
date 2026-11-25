import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, eq, ne, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { ListingCard, Photo, tintFor } from '@/components/ListingCard';
import FavoriteButton from '@/components/FavoriteButton';
import { activeTag, liveCond, metaLine } from '@/lib/listings';
import { getUser } from '@/lib/session';
import { getFavIds } from '@/lib/queries';
import { catLabel } from '@/lib/config';
import { parseJson, rwf, unitLabel } from '@/lib/util';
import { reportListing } from './actions';

export const dynamic = 'force-dynamic';
export default async function ListingPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ reported?: string }> }) {
  const { ref } = await params; const sp = await searchParams;
  const l = await db.query.listings.findFirst({ where: eq(schema.listings.ref, ref), with: { photos: { orderBy: (p, { asc }) => [asc(p.position)] }, owner: { columns: { suspended: true } } } });
  if (!l) notFound();
  const user = await getUser();
  const isLive = l.status === 'LIVE' && (!l.expiresAt || l.expiresAt > new Date()) && !l.owner.suspended;
  const canSee = isLive || (user && (user.id === l.ownerId || user.role === 'STAFF'));
  if (!canSee) notFound();
  if (isLive && user?.id !== l.ownerId) await db.update(schema.listings).set({ views: sql`${schema.listings.views} + 1` }).where(eq(schema.listings.id, l.id));
  const favs = await getFavIds(user?.id);
  const similar = await db.query.listings.findMany({ where: and(liveCond(), eq(schema.listings.category, l.category), eq(schema.listings.mode, l.mode), ne(schema.listings.id, l.id)), with: { photos: { limit: 1 } }, limit: 4 });
  const attrs = parseJson<Record<string, string>>(l.attrs, {});
  const tag = activeTag(l);
  const specs: [string, string][] = [];
  if (l.bedrooms) specs.push([String(l.bedrooms), 'Bedrooms']); if (l.bathrooms) specs.push([String(l.bathrooms), 'Bathrooms']); if (l.sizeSqm) specs.push([`${l.sizeSqm} m²`, 'Size']);
  Object.entries(attrs).forEach(([k, v]) => specs.push([String(v), k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())]));
  return (
    <Shell>
      <main className="max-w-[1180px] mx-auto px-5 md:px-10 pt-6">
        <Link href="/search" className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />Back to results</Link>
        {!isLive && <div className="mb-4 rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm">This listing is not public yet (status: {l.status.replace('_', ' ').toLowerCase()}). Only you and our staff can see it.</div>}
        {sp.reported && <div role="status" className="mb-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">Thanks. Our team will review this listing.</div>}
        <div className="flex flex-wrap items-end justify-between gap-3 mt-2 mb-5">
          <div><h1 className="text-[28px] font-semibold tracking-tight">{l.title}</h1><div className="mt-1.5 text-[15px] text-[#484848]">{l.district}{l.sector ? `, ${l.sector}` : ''} · Ref {l.ref} · {l.mode === 'rent' ? 'For rent' : 'For sale'}</div></div>
          <div className="flex items-center gap-1"><span className="text-sm font-semibold">Save</span><FavoriteButton listingId={l.id} initial={favs.has(l.id)} /></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2 rounded-2xl overflow-hidden h-auto md:h-[408px]">
          <div className="md:col-span-2 md:row-span-2 h-[260px] md:h-auto"><Photo l={l} size={88} /></div>
          {[1, 2, 3, 4].map((i) => (l.photos[i] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={l.photos[i].url} alt="" className="hidden md:block w-full h-full object-cover" />) : <div key={i} className="hidden md:block" style={{ background: tintFor(l.category), opacity: 0.6 + i * 0.1 }} />))}
        </div>
        <div className="flex flex-wrap gap-12 lg:gap-16 mt-10 items-start">
          <div className="flex-[1_1_520px] min-w-0">
            <div className="flex items-center gap-4 pb-6 border-b border-line">
              <div className="w-12 h-12 rounded-full bg-[#717171]" />
              <div><div className="text-lg font-semibold">Listed by {l.contactName}</div><div className="text-sm text-mute mt-0.5">{l.verified ? 'Visited and photographed by the Isoko team' : 'Awaiting verification'}</div></div>
            </div>
            {specs.length > 0 && <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-4 py-6 border-b border-line">{specs.map(([v, k]) => <div key={k}><div className="text-xl font-semibold">{v}</div><div className="text-sm text-mute">{k}</div></div>)}</div>}
            <div className="py-6 border-b border-line"><h2 className="text-[22px] font-semibold tracking-tight mb-3">About this {catLabel(l.category).toLowerCase().replace(/s$/, '')}</h2><p className="text-base leading-relaxed whitespace-pre-line">{l.description || 'No description yet.'}</p></div>
            <div className="py-6">
              <details><summary className="cursor-pointer text-sm font-semibold underline list-none flex items-center gap-2"><Icon name="flag" size={16} />Report this listing</summary>
                <form action={reportListing} className="mt-3 flex flex-col gap-3 max-w-md"><input type="hidden" name="ref" value={l.ref} />
                  <label className="lbl" htmlFor="rs">What is wrong?</label>
                  <select id="rs" name="reason" className="field"><option>Looks like a scam or fake</option><option>Already sold or rented</option><option>Price differs from what the owner said</option><option>Duplicate listing</option><option>Wrong photos or details</option></select>
                  <button className="btn btn-soft self-start">Send report</button></form></details>
            </div>
          </div>
          <aside className="flex-[0_1_380px] min-w-[300px] border border-line rounded-2xl p-6 shadow-card flex flex-col gap-4 lg:sticky lg:top-4">
            <div><span className="text-[26px] font-semibold">{rwf(l.price)}</span> <span className="text-base text-[#484848]">{unitLabel(l.priceUnit)}</span></div>
            {tag && <span className="self-start chip chip-brand flex items-center gap-1.5"><Icon name="zap" size={13} sw={2.4} />{tag === 'URGENT' ? 'Urgent' : 'Quick deal'}</span>}
            <div className="border border-line rounded-xl px-4 py-3"><div className="text-xs font-semibold">Reference</div><div className="text-[15px] text-[#484848]">{l.ref} · quote it when you call</div></div>
            {isLive ? (<>
              <a href={`/api/contact/${l.ref}?type=call`} className="btn btn-primary w-full"><Icon name="phone" size={18} stroke="#fff" sw={2} />Call owner</a>
              <a href={`/api/contact/${l.ref}?type=whatsapp`} className="btn btn-outline w-full"><Icon name="chat" size={18} sw={2} />Message on WhatsApp</a>
            </>) : <div className="text-sm text-mute">Contact buttons appear once the listing is live.</div>}
            <div className="text-center text-sm text-mute leading-relaxed">No commission. Isoko introduces you to the owner, then steps out of the deal.</div>
            {l.verified && <div className="border-t border-line pt-4 flex gap-3 items-center text-sm text-[#484848]"><Icon name="shield" size={24} sw={1.6} />Verified: our team visited this listing and took the photos.</div>}
          </aside>
        </div>
        {similar.length > 0 && <section className="pt-12"><h2 className="text-[22px] font-semibold tracking-tight mb-5">Similar listings</h2><div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">{similar.map((s) => <ListingCard key={s.id} l={s} fav={favs.has(s.id)} />)}</div></section>}
      </main>
    </Shell>
  );
}
