import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, eq, inArray, ne, sql } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { ListingCard, Photo, thumbUrl, tintFor } from '@/components/ListingCard';
import { TrackView } from '@/components/RecentlyViewed';
import { OfferBox } from '@/components/OfferBox';
import { CompareButton } from '@/components/CompareButton';
import { SellerStats } from '@/components/SellerStats';
import FavoriteButton from '@/components/FavoriteButton';
import { activeTag, liveCond, metaLine } from '@/lib/listings';
import { getUser } from '@/lib/session';
import { getFavIds } from '@/lib/queries';
import { PROTECT, protectMode } from '@/lib/config';
import { catBySlug, catLabel, loadCatalog, spaceOf } from '@/lib/catalog';
import { ContactBar, Crumbs } from '@/components/Crumbs';
import { guardOf, unlocked } from '@/lib/messages';
import type { Metadata } from 'next';
import { isNightlyStay, isStayItem } from '@/lib/stays';
import { inWindow } from '@/lib/onlineWindow';
import { StayAvailability, StayMobileBar, StayQuote, StayRatingLine, StayReviews, bookingOffer, loadStay, stayContactQs } from '@/components/StayDetails';
import { parseJson, rwf, unitLabel } from '@/lib/util';
import { reportListing } from './actions';
import { AuctionHistory, AuctionMobileBar, AuctionPanel, loadAuctionView } from '@/components/AuctionPanel';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ ref: string }> }): Promise<Metadata> {
  const { ref } = await params;
  const [l] = await db.select({ title: schema.listings.title, district: schema.listings.district }).from(schema.listings).where(eq(schema.listings.ref, ref)).limit(1);
  return { title: l ? `${l.title} · ${l.district} · IsokoX` : 'Listing · IsokoX' };
}
export default async function ListingPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ photos?: string; reported?: string; checkin?: string; checkout?: string; guests?: string; auction?: string }> }) {
  await loadCatalog();
  const { ref } = await params; const sp = await searchParams;
  const l = await db.query.listings.findFirst({ where: eq(schema.listings.ref, ref), with: { photos: { orderBy: (p, { asc }) => [asc(p.position)] }, owner: { columns: { suspended: true } } } });
  if (!l) notFound();
  const user = await getUser();
  const auction = await loadAuctionView('listing', l.id);
  const [pendingEdit] = user?.id === l.ownerId ? await db.select({ id: schema.listingEdits.id }).from(schema.listingEdits).where(and(eq(schema.listingEdits.listingId, l.id), eq(schema.listingEdits.status, 'PENDING'))).limit(1) : [];
  const isLive = l.status === 'LIVE' && (!l.expiresAt || l.expiresAt > new Date()) && inWindow(l) && !l.owner.suspended;
  // A sold auction closes the listing; the winner and bidders can still open it.
  const canSee = isLive || (user && (user.id === l.ownerId || user.role === 'STAFF' || (auction && (auction.winnerId === user.id || auction.leaderId === user.id))));
  if (!canSee) notFound();
  if (isLive && user?.id !== l.ownerId) await db.update(schema.listings).set({ views: sql`${schema.listings.views} + 1` }).where(eq(schema.listings.id, l.id));
  // "People who viewed this also viewed" (Amazon): record this view, then rank listings by shared viewers.
  const viewer = user?.id ?? (await cookies()).get('isoko_vid')?.value;
  if (isLive && viewer && user?.id !== l.ownerId && user?.role !== 'STAFF') await db.insert(schema.listingViews).values({ listingId: l.id, viewer }).onConflictDoNothing();
  const coIds = (await db.all<{ id: string }>(sql`select v2.listing_id as id from listing_views v1 join listing_views v2 on v2.viewer = v1.viewer and v2.listing_id <> v1.listing_id where v1.listing_id = ${l.id} group by v2.listing_id order by count(*) desc, max(v2.created_at) desc limit 12`)).map((r) => r.id);
  const alsoViewed = coIds.length ? (await db.query.listings.findMany({ where: and(liveCond(), inArray(schema.listings.id, coIds)), with: { photos: { limit: 1 } } })).sort((a, b) => coIds.indexOf(a.id) - coIds.indexOf(b.id)).slice(0, 8) : [];
  const favs = await getFavIds(user?.id);
  // eBay-style social proof: how many people saved this listing.
  const [{ watching }] = await db.select({ watching: sql<number>`count(*)` }).from(schema.favorites).where(eq(schema.favorites.listingId, l.id));
  const similar = await db.query.listings.findMany({ where: and(liveCond(), eq(schema.listings.category, l.category), eq(schema.listings.mode, l.mode), ne(schema.listings.id, l.id)), with: { photos: { limit: 1 } }, limit: 4 });
  const simShown = similar.filter((x) => alsoViewed.length < 2 || !alsoViewed.slice(0, 4).some((a) => a.id === x.id));
  const stay = l.mode === 'rent' && isNightlyStay(l.category, l.priceUnit) ? await loadStay({ kind: 'listing', id: l.id }, { price: l.price, unit: l.priceUnit, maxGuests: l.maxGuests, minNights: l.minNights }, sp) : null;
  const dq = stay ? stayContactQs(stay) : '';
  // Stays booked through IsokoX and auctions: questions go through IsokoX Messages until the deal is paid.
  const guard = isLive ? await guardOf({ kind: 'listing', id: l.id }) : null;
  const viaMessages = !!guard && !(user && (await unlocked({ kind: 'listing', id: l.id }, user.id, l.ownerId)));
  const askHref = `/messages/new?kind=listing&id=${l.id}${dq}`;
  const offer = stay && isLive ? await bookingOffer('listing', l.ref, stay, user?.id) : null;
  const attrs = parseJson<Record<string, string>>(l.attrs, {});
  const tag = activeTag(l);
  const specs: [string, string][] = [];
  if (l.bedrooms) specs.push([String(l.bedrooms), 'Bedrooms']); if (l.bathrooms) specs.push([String(l.bathrooms), 'Bathrooms']); if (l.sizeSqm) specs.push([`${l.sizeSqm} m²`, 'Size']);
  Object.entries(attrs).forEach(([k, v]) => specs.push([String(v), k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())]));
  const tabOf = isStayItem(l.category, l.priceUnit) ? 'stays' : spaceOf(l.category);
  // Homes, land and vehicles get a visit; other categories are checked by phone (DECISIONS: verified listings).
  const visited = !!catBySlug(l.category)?.needsVisit;
  const contactOk = isLive && user?.role !== 'STAFF' && user?.id !== l.ownerId;
  return (
    <Shell staffView space={tabOf}>
      <main className="max-w-[1180px] mx-auto px-4 md:px-10 pt-4">
        <Crumbs space={tabOf} items={[[catLabel(l.category), `/search?space=${tabOf}&category=${l.category}`]]} />
        {pendingEdit && <div className="mb-4 rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm">Your changes are waiting for approval. Buyers see this version until our team approves them. <Link href={`/account/listings/${l.ref}`} className="underline font-semibold">See your changes</Link></div>}
        {!isLive && <div className="mb-4 rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm">This listing is not public yet (status: {l.status.replace('_', ' ').toLowerCase()}). Only you and our staff can see it.</div>}
        {sp.reported && <div role="status" className="mb-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">Thanks. Our team will review this listing.</div>}
        <div className="flex flex-col">
        <div className="flex flex-wrap items-end justify-between gap-3 mt-5 md:mt-2 mb-0 md:mb-5">
          <div><h1 className="text-[28px] font-semibold tracking-tight">{l.title}</h1><div className="mt-1.5 text-[15px] text-[#484848]">{l.district}{l.sector ? `, ${l.sector}` : ''} · {stay ? `Stay${l.maxGuests ? ` · sleeps ${l.maxGuests}` : ''}` : auction ? 'Auction' : l.mode === 'rent' ? 'For rent' : 'For sale'}{stay && <> · <StayRatingLine kind="listing" id={l.id} /></>}</div></div>
          {user?.role !== 'STAFF' && user?.id !== l.ownerId && <div className="flex items-center gap-1"><CompareButton item={`listing:${l.ref}`} /><span className="text-sm font-semibold ml-2">Save</span><FavoriteButton id={l.id} initial={favs.has(l.id)} /></div>}
        </div>
        <div className="order-first md:order-none -mx-4 md:mx-0 grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2 md:rounded-2xl overflow-hidden h-auto md:h-[408px]">
          <div className="md:col-span-2 md:row-span-2 h-[260px] md:h-auto relative">{l.photos[0] ? <Link href="?photos=1" scroll={false} aria-label={`Show all ${l.photos.length} photos`} className="block w-full h-full"><Photo l={l} size={88} full /></Link> : <Photo l={l} size={88} />}
            {l.photos.length > 1 && <Link href="?photos=1" scroll={false} className="absolute right-3 bottom-3 md:hidden rounded-full bg-white shadow-pill px-3 py-1.5 text-xs font-semibold no-underline">1 / {l.photos.length}</Link>}</div>
          {[1, 2, 3, 4].map((i) => (l.photos[i] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <Link key={i} href="?photos=1" scroll={false} aria-label={`Photo ${i + 1} of ${l.photos.length}: show all photos`} className="hidden md:block relative"><img src={l.photos[i].url} alt="" className="w-full h-full object-cover" />{i === 4 && l.photos.length > 5 && <span className="absolute right-3 bottom-3 rounded-lg bg-white border border-ink px-3 py-1.5 text-sm font-semibold flex items-center gap-1.5"><Icon name="grid" size={14} />Show all {l.photos.length} photos</span>}</Link>) : <div key={i} className="hidden md:block" style={{ background: tintFor(l.category), opacity: 0.6 + i * 0.1 }} />))}
        </div>
        </div>
        <div className="flex flex-wrap gap-12 lg:gap-16 mt-8 md:mt-10 items-start">
          <div className="flex-[1_1_520px] min-w-0">
            {specs.length > 0 && <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-4 pb-6 border-b border-line">{specs.map(([v, k]) => <div key={k}><div className="text-xl font-semibold">{v}</div><div className="text-sm text-mute">{k}</div></div>)}</div>}
            <div className="flex items-center gap-4 py-6 border-b border-line">
              <div className="w-12 h-12 rounded-full bg-ink text-white grid place-items-center text-lg font-semibold shrink-0" aria-hidden>{l.contactName.trim().charAt(0).toUpperCase() || '?'}</div>
              <div><div className="text-lg font-semibold">Listed by {l.contactName}</div><div className="text-sm text-mute mt-0.5">{l.verified ? (visited ? 'Visited and photographed by the IsokoX team' : 'Details checked by phone by the IsokoX team') : 'Awaiting verification'}</div><SellerStats userId={l.ownerId} className="mt-1" /></div>
            </div>
            <div className="py-6 border-b border-line"><h2 className="text-[22px] font-semibold tracking-tight mb-3">{l.category === 'home' ? 'About this home' : l.category === 'land' ? 'About this plot' : l.category === 'vehicle' ? 'About this vehicle' : 'About this item'}</h2><p className="text-base leading-relaxed whitespace-pre-line">{l.description || 'No description yet.'}</p></div>
            {auction && <AuctionHistory a={auction} viewerId={user?.id} />}
            {stay && isLive && <StayAvailability s={stay} place={l.sector || l.district} />}
            {stay && <StayReviews kind="listing" id={l.id} viewerId={user?.id} />}
            <div className="py-6">
              <details><summary className="cursor-pointer text-sm font-semibold underline list-none flex items-center gap-2"><Icon name="flag" size={16} />Report this listing</summary>
                <form action={reportListing} className="mt-3 flex flex-col gap-3 max-w-md"><input type="hidden" name="ref" value={l.ref} />
                  <label className="lbl" htmlFor="rs">What is wrong?</label>
                  <select id="rs" name="reason" className="field"><option>Looks like a scam or fake</option><option>Already sold or rented</option><option>Price differs from what the owner said</option><option>Duplicate listing</option><option>Wrong photos or details</option></select>
                  <button className="btn btn-soft self-start">Send report</button></form></details>
            </div>
          </div>
          <aside className="flex-[0_1_380px] min-w-[300px] border border-line rounded-2xl p-6 shadow-card flex flex-col gap-4 lg:sticky lg:top-4">
            {auction ? <AuctionPanel a={auction} user={user} back={`/listings/${l.ref}`} notice={sp.auction === 'bin-gone' ? 'Buy It Now just closed: someone bid first. You can still bid.' : undefined} />
              : stay ? <StayQuote s={stay} action={`/listings/${l.ref}`} offer={offer} /> : <div><span className="text-[26px] font-semibold">{rwf(l.price)}</span> {l.price != null && <span className="text-base text-[#484848]">{unitLabel(l.priceUnit)}</span>}</div>}
            {tag && <span className="self-start chip chip-brand flex items-center gap-1.5"><Icon name="zap" size={13} sw={2.4} />{tag === 'URGENT' ? 'Urgent' : 'Quick deal'}</span>}
            {isLive && (watching > 0 || l.views > 9) && <div className="flex items-center gap-2 text-sm font-semibold text-brand-dark"><Icon name="eye" size={16} sw={2} />{[watching > 0 && `${watching} ${watching === 1 ? 'person' : 'people'} saved this`, l.views > 9 && `${l.views.toLocaleString('en-US')} views`].filter(Boolean).join(' · ')}</div>}
            <div className="border border-line rounded-xl px-4 py-3"><div className="text-xs font-semibold">Reference</div><div className="text-[15px] text-[#484848]">{l.ref} · quote it when you call</div></div>
            {user?.role === 'STAFF' ? <div className="text-sm text-mute">Staff view: contact buttons are hidden so staff clicks don&apos;t count as enquiries.</div> : user?.id === l.ownerId ? <><Link href={`/account/listings/${l.ref}`} className="btn btn-dark w-full">Edit your listing</Link>{!auction && l.mode === 'sale' && catBySlug(l.category)?.tools.includes('auctions') && isLive && <Link href={`/account/listings/${l.ref}/auction`} className="btn btn-outline w-full"><Icon name="gavel" size={18} sw={2} />Auction it</Link>}</> : isLive ? (<>
              {viaMessages ? <a href={askHref} className={'btn w-full ' + (auction ? 'btn-outline' : 'btn-primary')}><Icon name="chat" size={18} stroke={auction ? 'currentColor' : '#fff'} sw={2} />{guard === 'stay' ? 'Message the host' : 'Ask the seller a question'}</a> : <>
              <a href={`/api/contact/${l.ref}?type=call${dq}`} className={'btn w-full ' + (auction ? 'btn-outline' : 'btn-primary')}><Icon name="phone" size={18} stroke={auction ? 'currentColor' : '#fff'} sw={2} />{auction ? 'Call the seller' : 'Call owner'}</a>
              <a href={`/api/contact/${l.ref}?type=whatsapp${dq}`} className="btn btn-outline w-full"><Icon name="chat" size={18} sw={2} />Message on WhatsApp</a></>}
            </>) : <div className="text-sm text-mute">Contact buttons appear once the listing is live.</div>}
            {contactOk && !stay && !auction && l.price != null && <OfferBox kind="listing" id={l.id} back={`/listings/${l.ref}`} price={l.price} />}
            {isLive && !stay && !auction && PROTECT.categories.includes(l.category) && user?.id !== l.ownerId && protectMode() !== 'off' && (
              <div className="rounded-xl bg-wash p-4 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 font-semibold"><Icon name="shield" size={18} sw={2} />IsokoX Protect{protectMode() === 'preview' && <span className="chip chip-blue ml-auto">Coming soon</span>}</div>
                <p className="text-sm text-[#484848] leading-relaxed">{l.mode === 'rent' ? 'Pay rent and deposit' : 'Pay a reservation deposit'} through IsokoX. We hold it until you have the keys, and refund you if the owner doesn&apos;t go ahead.</p>
                {protectMode() === 'live' && <Link href={`/protect/new?ref=${l.ref}`} className="btn btn-dark w-full !min-h-[44px]">{l.mode === 'rent' ? 'Pay rent safely' : 'Reserve with a deposit'}</Link>}
              </div>)}
            {stay ? <div className="text-center text-sm text-mute leading-relaxed">{viaMessages ? 'Questions first? Message the host on IsokoX. Contact details unlock once your booking is confirmed.' : offer?.live ? 'Questions first? Call or message the host; your message names the dates.' : 'Your message names the dates. You confirm the stay and pay the host directly.'}</div> :
            auction ? <div className="text-center text-sm text-mute leading-relaxed">{PROTECT.categories.includes(l.category) && protectMode() === 'live' ? 'The winner pays through IsokoX Protect: the money is held until you have the keys.' : 'The winner pays within the time shown and arranges the handover with the seller.'}{viaMessages ? ' Contact details unlock once it’s paid.' : ''}</div> :
            <div className="text-center text-sm text-mute leading-relaxed">No commission. IsokoX introduces you to the owner{protectMode() === 'live' ? ', and can hold the payment until handover' : ', then steps out of the deal'}.</div>}
          </aside>
        </div>
        {sp.photos && l.photos.length > 0 && (
          <div role="dialog" aria-modal="true" aria-label={`${l.title}: all photos`} className="fixed inset-0 z-50 bg-white overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-line px-4 md:px-10 min-h-[60px] flex items-center justify-between gap-3">
              <Link href={`/listings/${l.ref}`} scroll={false} className="flex items-center gap-1.5 font-semibold no-underline min-h-[44px]"><Icon name="chevL" size={16} sw={2.4} />Back</Link>
              <span className="text-sm text-mute truncate">{l.photos.length} photo{l.photos.length === 1 ? '' : 's'} · {l.title}</span></div>
            <div className="max-w-[860px] mx-auto px-4 py-6 flex flex-col gap-3">{l.photos.map((ph, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={ph.id} src={ph.url} alt={`Photo ${i + 1} of ${l.photos.length}`} loading={i < 2 ? 'eager' : 'lazy'} className="w-full h-auto rounded-xl bg-wash" />))}</div>
          </div>)}
        {auction && isLive && <AuctionMobileBar a={auction} isSeller={user?.id === l.ownerId} staff={user?.role === 'STAFF'} />}
        <TrackView item={{ href: `/listings/${l.ref}`, title: l.title, img: l.photos[0] ? thumbUrl(l.photos[0].url) : null, price: rwf(l.price), place: l.district }} />
        {contactOk && !auction && !stay && <ContactBar price={rwf(l.price)} unit={unitLabel(l.priceUnit).replace('/ ', 'per ')} call={`/api/contact/${l.ref}?type=call`} whatsapp={`/api/contact/${l.ref}?type=whatsapp`} />}
        {stay && isLive && <><div className="h-20 md:hidden" /><StayMobileBar s={stay} href={viaMessages ? askHref : `/api/contact/${l.ref}?type=whatsapp${dq}`} label="Message host" offer={offer} /></>}
        {alsoViewed.length > 1 && <section className="pt-12"><h2 className="text-[22px] font-semibold tracking-tight mb-5">People who viewed this also viewed</h2><div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">{alsoViewed.slice(0, 4).map((s) => <ListingCard key={s.id} l={s} fav={favs.has(s.id)} />)}</div></section>}
        {simShown.length > 0 && <section className="pt-12"><h2 className="text-[22px] font-semibold tracking-tight mb-5">Similar listings</h2><div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">{simShown.map((s) => <ListingCard key={s.id} l={s} fav={favs.has(s.id)} />)}</div></section>}
      </main>
    </Shell>
  );
}
