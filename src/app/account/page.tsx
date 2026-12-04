import Link from 'next/link';
import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { ScrollToActive } from '@/components/ScrollToActive';
import { Icon } from '@/components/Icon';
import { catBySlug, catIcon, loadCatalog } from '@/lib/catalog';
import { ListingCard, tintFor } from '@/components/ListingCard';
import { ProductCard, cardBiz } from '@/components/ProductCard';
import { myBusiness } from '@/lib/business';
import { hasTool } from '@/lib/catalog';
import { FOOD_STATUS, myFoodOrders, ordersFor, sweepFoodOrders } from '@/lib/foodOrders';
import { requireUser } from '@/lib/session';
import { FOOD, LISTING_STATUS, PRICING, REQUEST_LABEL, REQUEST_STATUS } from '@/lib/config';
import { rwf, unitLabel } from '@/lib/util';
import { logoutAction } from '../login/actions';
import { BusinessTab } from './BusinessTab';
import { Countdown } from '@/components/Countdown';
import { isNightlyStay } from "@/lib/stays";
import { BOOKING_STATUS, sweepBookings } from '@/lib/bookings';
import { reviewOpen } from '@/lib/reviews';
import { ReviewCard } from '@/components/ReviewCard';
import { Star } from '@/components/Stars';
import { STAY_BOOKING } from '@/lib/config';
import { PaymentsTab } from './PaymentsTab';
import { listingAllowance } from '@/lib/listingPlans';
import { BidsTab, SellerAuctionsTab } from './AuctionsTab';
import { closeListing, removeListing, renewListing, updateProfile } from './actions';

export const dynamic = 'force-dynamic';
/** Airbnb-style account modes: what you do as a buyer or guest, and what you do as an owner, host or seller. */
const MODES = {
  using: { label: 'Using IsokoX', tabs: [['trips', 'Trips', 'suitcase'], ['bids', 'Bids & watchlist', 'gavel'], ['payments', 'Protected payments', 'shield'], ['favorites', 'Favourites', 'heart'], ['foodorders', 'Food orders', 'bag'], ['requests', 'My requests', 'chat']] },
  hosting: { label: 'Hosting & selling', tabs: [['orders', 'Orders', 'bag'], ['reservations', 'Reservations', 'calendar'], ['listings', 'My listings', 'list'], ['products', 'Products', 'grid'], ['auctions', 'Auctions', 'gavel'], ['edits', 'Edits in review', 'clock'], ['reviews', 'Reviews', 'chat'], ['business', 'Business & store', 'shop']] },
} as const;
type Mode = keyof typeof MODES;
const SHARED = [['settings', 'Profile & settings', 'user']] as const;
const modeOf = (tab: string): Mode | undefined => (Object.keys(MODES) as Mode[]).find((m) => MODES[m].tabs.some((t) => t[0] === tab));

export default async function Account({ searchParams }: { searchParams: Promise<{ tab?: string; view?: string; mode?: string; posted?: string; paid?: string; payment?: string; saved?: string; error?: string; applied?: string; edit?: string; plan?: string }> }) {
  await loadCatalog();
  const sp = await searchParams;
  // After logging in, land on the tab that was asked for (e.g. Saved from the phone tab bar), not the account's first tab.
  const u = await requireUser(`/account${sp.tab || sp.mode ? '?' + new URLSearchParams({ ...(sp.mode ? { mode: sp.mode } : {}), ...(sp.tab ? { tab: sp.tab } : {}) }).toString() : ''}`);
  const note = sp.edit ? `Changes to ${sp.edit} sent. Our team will check them; buyers see the current version until then.` : sp.applied ? 'Application received. We will check your documents and let you know, usually within 48 hours.' : sp.posted ? `Listing ${sp.posted} submitted. Our team will verify it${''} and publish it.` : sp.paid ? `Payment received. ${sp.paid} is now promoted.` : sp.plan === 'paid' ? 'Payment received. Your listing plan is active.' : sp.plan === 'pending' ? 'Payment started. Your listing plan starts once it is confirmed.' : sp.payment === 'pending' ? 'Payment started. We will activate your promotion once it is confirmed.' : sp.saved && sp.tab !== 'settings' ? 'Changes saved.' : '';
  const my = await db.query.listings.findMany({ where: eq(schema.listings.ownerId, u.id), with: { photos: { limit: 1 }, edits: { orderBy: (e, { desc }) => [desc(e.createdAt)], limit: 1 } }, orderBy: desc(schema.listings.createdAt) });
  // Hosting tabs that don't apply stay out of the way: Reservations and Reviews only for hosts with stays, Products
  // only for a business, Auctions only once you have run one, Edits only while a change is waiting or was refused.
  const biz = await myBusiness(u.id);
  const [hostsStays, ranAuction] = await Promise.all([
    my.some((l) => isNightlyStay(l.category, l.priceUnit)) || db.select({ id: schema.bookings.id }).from(schema.bookings).where(eq(schema.bookings.hostId, u.id)).limit(1).then((r) => r.length > 0)
      || (biz ? db.select({ id: schema.products.id }).from(schema.products).where(and(eq(schema.products.businessId, biz.id), inArray(schema.products.priceUnit, ['night', 'day']))).limit(1).then((r) => r.length > 0) : false),
    db.select({ id: schema.auctions.id }).from(schema.auctions).where(eq(schema.auctions.sellerId, u.id)).limit(1).then((r) => r.length > 0),
  ]);
  // "Auction it" on listings for sale in auction categories that have no auction under way.
  const busyAuction = new Set(my.length ? (await db.select({ id: schema.auctions.itemId }).from(schema.auctions).where(and(eq(schema.auctions.itemKind, 'listing'), inArray(schema.auctions.itemId, my.map((l) => l.id)), inArray(schema.auctions.status, ['SCHEDULED', 'LIVE', 'AWAITING_PAYMENT', 'OFFERED'])))).map((r) => r.id) : []);
  const canAuction = (l: (typeof my)[number]) => l.mode === 'sale' && !!catBySlug(l.category)?.tools.includes('auctions') && !['REMOVED', 'CLOSED', 'EXPIRED'].includes(l.status) && !busyAuction.has(l.id);
  const editsAny = my.some((l) => l.edits[0] && l.edits[0].status !== 'APPROVED');
  // Food orders paid on IsokoX: restaurants get an Orders tab, customers who ordered get Food orders.
  await sweepFoodOrders();
  const isKitchen = !!biz && biz.status === 'APPROVED' && hasTool(biz.sector, 'menu');
  const kitchenOrders = isKitchen ? await ordersFor(biz!.id) : [];
  const myOrders = await myFoodOrders(u.id);
  const show: Record<string, boolean> = { orders: isKitchen, foodorders: myOrders.length > 0 || sp.tab === 'foodorders', reservations: hostsStays, reviews: hostsStays, products: biz?.status === 'APPROVED', auctions: ranAuction || sp.tab === 'auctions', edits: editsAny || sp.tab === 'edits' };
  const tabsOf = (m: Mode) => MODES[m].tabs.filter(([k]) => show[k] ?? true);
  // Tab: ?tab= wins; else ?mode= opens that mode's first tab; else hosting for people who list, using for everyone else.
  const known = modeOf(sp.tab ?? '') || sp.tab === 'settings';
  const hintMode: Mode | undefined = sp.mode === 'hosting' || sp.mode === 'using' ? sp.mode : sp.posted || sp.paid || sp.payment || sp.edit ? 'hosting' : undefined;
  const tab: string = known ? sp.tab! : sp.applied ? 'business' : sp.posted || sp.paid || sp.payment || sp.edit ? 'listings' : tabsOf(hintMode ?? (my.length || biz ? 'hosting' : 'using'))[0][0];
  const allow = tab === 'listings' ? await listingAllowance(u.id) : null;
  const mode: Mode = modeOf(tab) ?? (sp.mode === 'hosting' ? 'hosting' : 'using');
  const edits = my.filter((l) => l.edits[0] && l.edits[0].status !== 'APPROVED');
  await sweepBookings();
  const Bk = schema.bookings;
  const trips = await db.select().from(Bk).where(and(eq(Bk.guestId, u.id), ne(Bk.status, 'FAILED'))).orderBy(desc(Bk.checkin)); // always: also tells us which trips await a review
  const hostBookings = await db.select().from(Bk).where(and(eq(Bk.hostId, u.id), inArray(Bk.status, ['REQUESTED', 'CONFIRMED', 'DISPUTED', 'COMPLETED', 'CANCELLED', 'DECLINED', 'EXPIRED']))).orderBy(desc(Bk.createdAt)).limit(100);
  const requests = hostBookings.filter((b) => b.status === 'REQUESTED').length;
  const titles = await stayTitles([...trips, ...(tab === 'reservations' ? hostBookings : [])]);
  // Stays waiting for my review (window open, not written yet).
  const listed = [...trips, ...hostBookings].filter((b) => reviewOpen(b));
  const written = listed.length ? await db.select({ b: schema.reviews.bookingId }).from(schema.reviews).where(and(inArray(schema.reviews.bookingId, listed.map((b) => b.id)), eq(schema.reviews.authorId, u.id))) : [];
  const toReview = new Set(listed.filter((b) => !written.some((w) => w.b === b.id)).map((b) => b.id));
  const aboutMe = tab === 'reviews' ? await db.query.reviews.findMany({ where: and(eq(schema.reviews.subjectId, u.id), eq(schema.reviews.by, 'guest'), eq(schema.reviews.status, 'PUBLISHED')), with: { author: { columns: { name: true, username: true } } }, orderBy: desc(schema.reviews.publishedAt) }) : [];
  const reviewTitles = tab === 'reviews' ? await stayTitles(aboutMe.map((r) => ({ itemKind: r.itemKind, itemId: r.itemId }) as BookingRow)) : new Map<string, string>();
  const myRating = tab === 'reviews' && aboutMe.length ? aboutMe.reduce((a, r) => a + r.rating, 0) / aboutMe.length : null;
  const reqs = tab === 'requests' ? await db.query.requests.findMany({ where: eq(schema.requests.userId, u.id), with: { events: true }, orderBy: desc(schema.requests.createdAt) }) : [];
  const favs = tab === 'favorites' ? await db.query.favorites.findMany({ where: eq(schema.favorites.userId, u.id), with: { listing: { with: { photos: { limit: 1 } } } } }) : [];
  const favProducts = tab === 'favorites' ? await db.select({ p: schema.products, b: schema.businesses }).from(schema.productFavorites).innerJoin(schema.products, eq(schema.products.id, schema.productFavorites.productId)).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(and(eq(schema.productFavorites.userId, u.id), eq(schema.products.status, 'LIVE'), eq(schema.businesses.status, 'APPROVED'))) : [];
  const sum = (k: 'views' | 'calls' | 'whatsapps') => my.reduce((a, l) => a + l[k], 0);
  return (
    <Shell>
      <div className="flex flex-wrap max-w-[1280px] mx-auto">
        <aside className="flex-[1_1_100%] md:flex-[0_0_280px] min-w-0 px-4 md:px-6 pt-6 md:py-8 flex flex-col gap-1">
          {/* Mode switch */}
          <div role="tablist" aria-label="Account mode" className="grid grid-cols-2 bg-surface-muted rounded-full p-1 mb-3">
            {(Object.keys(MODES) as Mode[]).map((m) => (
              <Link key={m} role="tab" aria-selected={mode === m} href={`/account?mode=${m}&tab=${tabsOf(m)[0][0]}`}
                className={'rounded-full min-h-[40px] px-3 flex items-center justify-center text-sm font-semibold no-underline text-center ' + (mode === m ? 'bg-surface shadow-xs text-ink' : 'text-mute hover:text-ink')}>{MODES[m].label}</Link>))}
          </div>
          <ScrollToActive key={tab} selector="#account-tabs" />
          <nav id="account-tabs" aria-label={MODES[mode].label} className="flex md:flex-col gap-1 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 pb-2 md:pb-0">
            {[...tabsOf(mode), ...SHARED].map(([k, l, i]) => (<Link key={k} href={`/account?mode=${mode}&tab=${k}`} aria-current={tab === k ? 'page' : undefined}
              className={'flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-3 text-body min-h-[44px] no-underline whitespace-nowrap ' + (tab === k ? 'bg-surface-muted font-semibold' : 'font-medium hover:bg-surface-muted') + (k === 'settings' ? ' md:mt-3 md:border-t md:border-line md:rounded-t-none md:pt-4' : '')}>
              <Icon name={i} size={20} sw={1.8} />{l}{k === 'orders' && kitchenOrders.some((o) => o.status === 'PAID') && <span className="ml-auto bg-primary text-primary-fg rounded-full text-xs font-semibold px-2 py-0.5">{kitchenOrders.filter((o) => o.status === 'PAID').length}</span>}{k === 'reservations' && requests > 0 && <span className="ml-auto bg-primary text-primary-fg rounded-full text-xs font-semibold px-2 py-0.5" aria-label={`${requests} waiting`}>{requests}</span>}{k === 'edits' && edits.some((l) => l.edits[0].status === 'PENDING') && <span className="ml-auto bg-ink text-white rounded-full text-xs font-semibold px-2 py-0.5">{edits.filter((l) => l.edits[0].status === 'PENDING').length}</span>}</Link>))}
          </nav>
          <form action={logoutAction} className="hidden md:block mt-2"><button className="px-3.5 py-3 text-sm font-semibold underline min-h-[44px]">Log out</button></form>
        </aside>
        <main className="flex-[999_1_640px] min-w-0 px-4 md:px-10 py-6 md:py-8">
          <div className="text-sm text-mute">Welcome back{u.name ? `, ${u.name}` : ''}</div>
          {sp.error === 'limit' && <div role="alert" className="mt-3 note note-danger">You are at your limit of active listings, so this one can&apos;t be renewed. Close a listing, or <Link href="/account/plan" className="underline">choose a bigger listing plan</Link>.</div>}
          {sp.error === 'timer' && <div role="alert" className="mt-3 note note-warning">This listing&apos;s online period comes from the package you paid for and is set by IsokoX. To extend it, buy another package or contact IsokoX.</div>}
          {note && <div role="status" className="mt-3 note note-success">{note}</div>}

          {tab === 'listings' && (<>
            <div className="flex flex-wrap justify-between items-center gap-3 mt-1 mb-6"><h1 className="text-title font-bold tracking-tight">My listings</h1><Link href="/post" className="btn btn-dark"><Icon name="plus" size={18} sw={2} />List an item</Link></div>
            {allow && <p className="text-body text-mute -mt-3 mb-5"><b className="text-ink">{allow.live} of {allow.limit}</b> active listings · {allow.plan ? <>{allow.plan.tier.label} plan{allow.plan.until ? ` until ${allow.plan.until.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Kigali' })}` : ' with Business Pro'}, {allow.visitsLeft} verification visits left this month · <Link href="/account/plan" className="underline font-semibold text-ink">{allow.plan.via === 'plan' ? 'Extend or change plan' : 'Get more listings'}</Link></> : <>Free account · <Link href="/account/plan" className="underline font-semibold text-ink">Listing plans for agents and dealers</Link></>}</p>}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4 mb-6">{[['Active listings', my.filter((l) => l.status === 'LIVE').length, 'list'], ['Views', sum('views'), 'eye'], ['Calls', sum('calls'), 'phone'], ['WhatsApp chats', sum('whatsapps'), 'chat']].map(([a, b, i]) => (
              <div key={a as string} className="card p-5"><div className="flex justify-between items-center text-sm text-mute font-medium">{a}<Icon name={i as string} size={20} /></div><div className="text-[30px] font-bold tracking-tight mt-2.5">{(b as number).toLocaleString('en-US')}</div></div>))}</div>
            {my.length === 0 ? <div className="card p-12 text-center"><div className="text-lg font-semibold">No listings yet</div><p className="text-mute mt-2 mb-5">List your first item. Posting is free, and so are verification visits.</p><Link href="/post" className="btn btn-primary">List for free</Link></div> : (
              <div className="card overflow-x-auto"><table className="w-full min-w-[720px] border-collapse"><thead><tr>{['Listing', 'Status', 'Views', 'Calls', 'WhatsApp', 'Actions'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{my.map((l) => { const s = LISTING_STATUS[l.status]; const promoted = l.promotedUntil && l.promotedUntil > new Date(); return (
                <tr key={l.id}><td className="td"><div className="flex gap-3 items-center"><div className="w-12 h-12 rounded-lg shrink-0 flex items-center justify-center overflow-hidden" style={{ background: tintFor(l.category) }}>{l.photos[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={l.photos[0].url} alt="" className="w-full h-full object-cover" /> : <Icon name={catIcon(l.category)} size={22} sw={1.2} className="opacity-40" />}</div>
                  <div><Link href={`/listings/${l.ref}`} className="font-semibold no-underline hover:underline">{l.title}</Link><div className="text-xs text-mute">Ref {l.ref} · {l.district} · {rwf(l.price)} {unitLabel(l.priceUnit)}</div>{l.needsInfoNote && <div className="text-xs text-danger mt-1">{l.needsInfoNote}</div>}</div></div></td>
                  <td className="td"><span className={`chip chip-${s.tone}`}>{s.label}</span>{promoted && <span className="chip chip-primary ml-1.5">Promoted</span>}{(l.onlineFrom || l.onlineUntil) && <Countdown from={l.onlineFrom?.toISOString()} until={l.onlineUntil?.toISOString()} className="mt-1.5" />}{l.edits[0]?.status === 'PENDING' && <span className="chip chip-warning block w-fit mt-1.5">Changes in review</span>}{l.edits[0]?.status === 'REJECTED' && <Link href={`/account/listings/${l.ref}`} className="chip chip-danger block w-fit mt-1.5 no-underline">Changes not approved</Link>}</td><td className="td">{l.views}</td><td className="td">{l.calls}</td><td className="td">{l.whatsapps}</td>
                  <td className="td"><div className="flex gap-2 flex-wrap items-center">
                    <Link href={`/account/listings/${l.ref}`} className="border border-line rounded-lg px-3 py-2 text-small font-semibold no-underline min-h-[36px] flex items-center">Edit</Link>
                    {isNightlyStay(l.category, l.priceUnit) && l.status !== 'REMOVED' && <Link href={`/account/calendar/listing/${l.ref}`} className="border border-line rounded-lg px-3 py-2 text-small font-semibold no-underline min-h-[36px] flex items-center gap-1.5"><Icon name="calendar" size={14} />Calendar</Link>}
                    {canAuction(l) && <Link href={`/account/listings/${l.ref}/auction`} className="border border-line rounded-lg px-3 py-2 text-small font-semibold no-underline min-h-[36px] flex items-center gap-1.5"><Icon name="gavel" size={14} sw={2} />Auction it</Link>}
                    {['LIVE', 'PENDING_VISIT'].includes(l.status) && <Link href={`/promote/${l.ref}`} className="border border-ink rounded-lg px-3 py-2 text-small font-semibold no-underline min-h-[36px] flex items-center">Promote</Link>}
                    {l.status === 'EXPIRED' && !l.onlineUntil && <form action={renewListing}><input type="hidden" name="ref" value={l.ref} /><button className="border border-ink rounded-lg px-3 py-2 text-small font-semibold min-h-[36px]">Renew</button></form>}
                    {l.status === 'LIVE' && <form action={closeListing}><input type="hidden" name="ref" value={l.ref} /><button className="border border-line rounded-lg px-3 py-2 text-small font-semibold min-h-[36px]">{l.mode === 'rent' ? 'Mark rented' : 'Mark sold'}</button></form>}
                  </div></td></tr>); })}</tbody></table></div>)}
          </>)}

          {tab === 'requests' && (<>
            <div className="flex flex-wrap justify-between items-center gap-3 mt-1 mb-6"><h1 className="text-title font-bold tracking-tight">My requests</h1><Link href="/request" className="btn btn-dark"><Icon name="plus" size={18} sw={2} />New request</Link></div>
            {reqs.length === 0 ? <div className="card p-10 md:p-12 text-center"><p className="text-mute mb-5">Can&apos;t find what you need? Describe it and our team calls you back within 24 hours.</p><Link href="/request" className="btn btn-dark">Make a request</Link></div> : <div className="flex flex-col gap-4">{reqs.map((r) => { const at = REQUEST_STATUS.indexOf(r.status as (typeof REQUEST_STATUS)[number]); return (
              <div key={r.id} className="card p-6"><div className="flex flex-wrap justify-between gap-3"><div><div className="text-xs text-mute">Request {r.ref} · sent {r.createdAt.toLocaleDateString('en-GB')}</div><div className="text-lg font-semibold mt-1">{r.mode === 'rent' ? 'Rent' : 'Buy'}: {r.description || r.category}</div><div className="text-sm text-mute mt-0.5">{r.district || 'Anywhere'}{r.budgetMax ? ` · up to ${rwf(r.budgetMax)}` : ''}</div></div><span className={'chip h-fit ' + (r.status === 'CLOSED' ? 'chip-neutral' : r.status === 'NEW' ? 'chip-warning' : 'chip-success')}>{REQUEST_LABEL[r.status]}</span></div>
                <ol className="mt-5 flex flex-wrap gap-x-6 gap-y-2">{REQUEST_STATUS.map((s, i) => <li key={s} className={'flex items-center gap-2 text-sm ' + (i <= at ? 'font-semibold' : 'text-mute')}><span className={'w-3.5 h-3.5 rounded-full border-2 ' + (i <= at ? 'bg-ink border-ink' : 'border-line-strong')} />{REQUEST_LABEL[s]}</li>)}</ol></div>); })}</div>}
          </>)}

          {tab === 'favorites' && (<><h1 className="text-title font-bold tracking-tight mt-1 mb-6">Favourites</h1>
            {favs.length + favProducts.length === 0 ? <div className="card p-10 md:p-12 text-center"><Icon name="heart" size={36} sw={1.4} className="mx-auto" /><p className="text-mute mt-3 mb-5">Tap the heart on any home, car, product or stay to save it here.</p><Link href="/" className="btn btn-dark">Start exploring</Link></div> : <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-4 sm:gap-x-5 gap-y-7">{favs.map((f) => <ListingCard key={f.listingId} l={f.listing} fav />)}{favProducts.map(({ p, b }) => <ProductCard key={p.id} p={p} biz={cardBiz(b)} fav />)}</div>}</>)}

          {tab === 'trips' && (<><h1 className="text-title font-bold tracking-tight mt-1 mb-6">Trips</h1>
            {trips.length === 0 ? <div className="card p-8 md:p-12 max-w-[760px]"><Icon name="suitcase" size={40} sw={1.4} />
              <div className="text-xl font-semibold mt-4">No trips booked… yet</div>
              <p className="text-body text-mute mt-2 mb-6 leading-relaxed">Find a hotel room or a home by the night, pick your dates and book with IsokoX Protect: your money is held until you check in.</p>
              <Link href="/stays" className="btn btn-dark">Find a stay</Link></div>
              : <BookingList rows={trips} titles={titles} as="guest" toReview={toReview} />}</>)}

          {tab === 'reservations' && (<><h1 className="text-title font-bold tracking-tight mt-1 mb-2">Reservations</h1>
            <p className="text-body text-mute mb-6 max-w-[620px]">Stays booked through IsokoX. Accept requests within {STAY_BOOKING.hostAcceptHours} hours; you are paid {STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in.</p>
            {hostBookings.length === 0 ? <div className="card p-12 text-center text-mute">No reservations yet. Set a nightly price on a home, or add rooms to your hotel, and they appear here.</div>
              : <BookingList rows={hostBookings} titles={titles} as="host" toReview={toReview} />}</>)}

          {tab === 'reviews' && (<><h1 className="text-title font-bold tracking-tight mt-1 mb-2">Reviews</h1>
            <p className="text-body text-mute mb-6 max-w-[620px]">What guests wrote about your stays. You can reply once to each review; your reply is public.</p>
            {hostBookings.some((b) => toReview.has(b.id)) && <div className="card p-5 mb-6 flex flex-wrap items-center justify-between gap-3"><span className="text-body"><b>{hostBookings.filter((b) => toReview.has(b.id)).length}</b> guest{hostBookings.filter((b) => toReview.has(b.id)).length === 1 ? '' : 's'} to review</span>
              <Link href={`/bookings/${hostBookings.find((b) => toReview.has(b.id))!.id}/review`} className="btn btn-dark !min-h-[44px]">Write a review</Link></div>}
            {aboutMe.length === 0 ? <div className="card p-12 text-center text-mute">No reviews yet. Guests can review after check-out.</div> : (<>
              <div className="flex items-center gap-2 text-xl font-semibold mb-6"><Star size={18} />{myRating != null && (myRating.toFixed(2).endsWith('0') ? myRating.toFixed(1) : myRating.toFixed(2))} · {aboutMe.length} review{aboutMe.length === 1 ? '' : 's'}</div>
              <div className="flex flex-col gap-6">{aboutMe.map((r) => (
                <div key={r.id} className="card p-6"><div className="text-xs font-bold tracking-wide text-mute mb-3">{(reviewTitles.get(r.itemId) ?? 'Stay').toUpperCase()}</div>
                  <ReviewCard r={r} author={r.author} replyAs={u.id} back="/account?mode=hosting&tab=reviews" />
                  {r.privateNote && <div className="mt-3 rounded-xl bg-surface-muted px-4 py-3 text-sm"><b>Private note to you:</b> {r.privateNote}</div>}</div>))}</div></>)}</>)}

          {tab === 'edits' && (<><h1 className="text-title font-bold tracking-tight mt-1 mb-2">Edits in review</h1>
            <p className="text-body text-mute mb-6 max-w-[620px]">Changes to public listings wait for our team. Buyers keep seeing the approved version until then.</p>
            {edits.length === 0 ? <div className="card p-12 text-center text-mute">No changes waiting. Edit a listing from <Link href="/account?tab=listings" className="underline">My listings</Link>.</div> : (
              <div className="flex flex-col gap-3">{edits.map((l) => { const e = l.edits[0]; return (
                <div key={l.id} className="card p-5 flex flex-wrap items-center gap-4">
                  <div className="min-w-0 flex-1"><Link href={`/listings/${l.ref}`} className="font-semibold no-underline hover:underline">{l.title}</Link>
                    <div className="text-xs text-mute">Ref {l.ref} · sent {e.createdAt.toLocaleDateString('en-GB')}</div>
                    {e.status === 'REJECTED' && e.note && <div className="text-sm text-danger mt-1.5"><b>From our team:</b> {e.note}</div>}</div>
                  <span className={'chip ' + (e.status === 'PENDING' ? 'chip-warning' : 'chip-danger')}>{e.status === 'PENDING' ? 'In review' : 'Not approved'}</span>
                  <Link href={`/account/listings/${l.ref}`} className="border border-line rounded-lg px-3 py-2 text-small font-semibold no-underline min-h-[40px] flex items-center">{e.status === 'PENDING' ? 'View' : 'Edit again'}</Link>
                </div>); })}</div>)}</>)}

          {(tab === 'orders' || tab === 'foodorders') && (<><h1 className="text-title font-bold tracking-tight mt-1 mb-2">{tab === 'orders' ? 'Orders' : 'Food orders'}</h1>
            <p className="text-body text-mute mb-6 max-w-[620px]">{tab === 'orders' ? `Orders paid on IsokoX. Accept each one within ${FOOD.acceptMinutes} minutes: the money reaches your Mobile Money at once, less the ${FOOD.payFeePct}% fee. WhatsApp orders still go to your WhatsApp.` : 'Food you paid for on IsokoX.'}</p>
            {(tab === 'orders' ? kitchenOrders : myOrders).length === 0 ? <div className="card p-10 text-center text-mute">{tab === 'orders' ? <>No paid orders yet. Switch on <b>Pay now</b> in <Link href="/account/business/edit#food" className="underline">your food order settings</Link>.</> : 'No food orders yet.'}</div> : (
              <div className="flex flex-col gap-3">{(tab === 'orders' ? kitchenOrders : myOrders).map((o) => { const st = FOOD_STATUS[o.status]; return (
                <Link key={o.id} href={`/orders/${o.id}`} className={'card p-5 flex flex-wrap items-center gap-4 no-underline hover:border-ink transition ' + (o.status === 'PAID' && tab === 'orders' ? 'border-2 border-primary' : '')}>
                  <div className="min-w-0 flex-1"><div className="font-semibold">Order {o.ref}{o.name && tab === 'orders' ? ` · ${o.name}` : ''}</div><div className="text-sm text-mute">{o.createdAt.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' })} · {o.mode === 'delivery' ? `Delivery to ${o.district}` : 'Pickup'}</div></div>
                  <div className="text-right"><div className="font-semibold">{rwf(o.total)}</div><span className={`chip chip-${st?.tone ?? 'off'}`}>{o.status === 'PAID' && tab === 'orders' ? 'Accept now' : st?.label ?? o.status}</span></div>
                </Link>); })}</div>)}</>)}
          {tab === 'business' && <BusinessTab u={u} sp={sp} />}
          {tab === 'products' && <BusinessTab u={u} sp={sp} view="products" />}
          {tab === 'payments' && <PaymentsTab userId={u.id} />}
          {tab === 'bids' && <BidsTab userId={u.id} view={sp.view} />}
          {tab === 'auctions' && <SellerAuctionsTab userId={u.id} error={sp.error} />}

          {tab === 'settings' && (<><h1 className="text-title font-bold tracking-tight mt-1 mb-6">Profile and settings</h1>
            {sp.saved && <div role="status" className="mb-4 note note-success">Saved.</div>}
            {sp.error && <div role="alert" className="mb-4 note note-danger">{sp.error === 'phone-taken' ? 'That phone number is already on another account.' : 'Enter a valid Rwandan mobile number, e.g. 078 123 4567.'}</div>}
            <form action={updateProfile} className="card p-8 flex flex-col gap-5 max-w-[560px]">
              <div><label className="lbl" htmlFor="n">Full name</label><input id="n" name="name" defaultValue={u.name || ''} className="field" /></div>
              <div><label className="lbl">Username</label><div className="field bg-surface-muted text-mute">@{u.username}</div></div>
              <div><label className="lbl" htmlFor="ph">Phone</label><input id="ph" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={u.phone ?? ''} placeholder="078 123 4567" className="field" /><div className="text-xs text-mute mt-1.5">Optional. We fill it in for you when you list an item or pay. Never shown on your listings.</div></div>
              <div><label className="lbl" htmlFor="e">Email</label><input id="e" name="email" type="email" defaultValue={u.email || ''} className="field" /></div>
              <div><label className="lbl" htmlFor="l">Language</label><select id="l" name="lang" defaultValue={u.lang} className="field"><option value="en">English</option><option value="rw">Kinyarwanda</option></select></div>
              <button className="btn btn-dark self-start">Save changes</button></form></>)}
        </main>
      </div>
    </Shell>
  );
}

type BookingRow = typeof schema.bookings.$inferSelect;
/** Titles of the stays in these bookings (homes and hotel rooms). */
async function stayTitles(rows: Pick<BookingRow, 'itemKind' | 'itemId'>[]) {
  const ls = rows.filter((r) => r.itemKind === 'listing').map((r) => r.itemId), ps = rows.filter((r) => r.itemKind === 'product').map((r) => r.itemId);
  const [a, b] = await Promise.all([
    ls.length ? db.select({ id: schema.listings.id, t: schema.listings.title }).from(schema.listings).where(inArray(schema.listings.id, ls)) : [],
    ps.length ? db.select({ id: schema.products.id, t: schema.products.title }).from(schema.products).where(inArray(schema.products.id, ps)) : [],
  ]);
  return new Map([...a, ...b].map((x) => [x.id, x.t]));
}
const shortDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** Not over yet and still going ahead (a stay paid out after check-in is still "upcoming" until check-out). */
const upcoming = (b: BookingRow, today: string) => b.checkout > today && !['CANCELLED', 'DECLINED', 'EXPIRED', 'FAILED'].includes(b.status);
function BookingList({ rows, titles, as, toReview }: { rows: BookingRow[]; titles: Map<string, string>; as: 'guest' | 'host'; toReview: Set<string> }) {
  const today = new Date().toISOString().slice(0, 10);
  const groups: [string, BookingRow[]][] = as === 'guest'
    ? [['Upcoming', rows.filter((b) => upcoming(b, today))], ['Past and cancelled', rows.filter((b) => !upcoming(b, today))]]
    : [['Waiting for you', rows.filter((b) => b.status === 'REQUESTED')], ['Upcoming and current', rows.filter((b) => ['CONFIRMED', 'DISPUTED'].includes(b.status))], ['Past and cancelled', rows.filter((b) => !['REQUESTED', 'CONFIRMED', 'DISPUTED'].includes(b.status))]];
  return (
    <div className="flex flex-col gap-8">{groups.filter(([, list]) => list.length).map(([title, list]) => (
      <section key={title}><h2 className="text-lg font-semibold mb-3">{title}</h2>
        <div className="flex flex-col gap-3">{list.map((b) => { const st = BOOKING_STATUS[b.status]; return (
          <Link key={b.id} href={`/bookings/${b.id}`} className="card p-5 flex flex-wrap items-center gap-4 no-underline hover:border-ink transition">
            <div className="w-14 h-14 rounded-xl bg-surface-muted grid place-items-center shrink-0"><div className="text-center leading-tight"><div className="text-micro font-semibold uppercase text-mute">{shortDay(b.checkin).split(' ')[1]}</div><div className="text-lg font-bold">{shortDay(b.checkin).split(' ')[0]}</div></div></div>
            <div className="min-w-0 flex-1"><div className="font-semibold truncate">{titles.get(b.itemId) ?? 'Stay'}</div>
              <div className="text-sm text-mute">{shortDay(b.checkin)} – {shortDay(b.checkout)} · {b.nights} night{b.nights === 1 ? '' : 's'} · {b.guests} guest{b.guests === 1 ? '' : 's'} · {b.ref}</div></div>
            <div className="text-right"><div className="font-semibold">{rwf(as === 'host' ? b.payout : b.total)}</div>{toReview.has(b.id) ? <span className="chip chip-primary">Write a review</span> : <span className={`chip chip-${st.tone}`}>{as === 'guest' ? st.guest : st.label}</span>}</div>
          </Link>); })}</div></section>))}</div>
  );
}
