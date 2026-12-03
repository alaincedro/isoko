import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { getUser, requireUser } from '@/lib/session';
import { catBySlug, clientCats, loadCatalog } from '@/lib/catalog';
import { db, schema } from '@/lib/db';
import PostForm from './PostForm';
import { NIGHTLY_LISTING_CATS, NIGHTLY_UNITS, auctionFreeUntil, inAuctionLaunchOffer } from '@/lib/config';

type SP = { format?: string; category?: string; mode?: string; unit?: string };

/**
 * "Sell or host" (Site structure v2): starts with "What are you listing?" and sends each answer to the form that
 * already handles it: the listing form (pre-set for a stay, property, a vehicle or an auction), the product form for an
 * approved store, or opening a store for hotels and businesses. With a choice in the URL it shows the listing form.
 */
export default async function Post({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  await loadCatalog();
  const auction = sp.format === 'auction';
  if (!auction && !sp.category) return <Chooser />;
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === 'string' && v) as [string, string][]).toString();
  const u = await requireUser('/post?' + qs);
  // Only categories where private people may post (set per category in Admin → Categories).
  const cats = clientCats().filter((c) => c.allowListings && c.modes.length > 0 && (!auction || (c.auctions && c.modes.includes('sale'))));
  const cat = cats.find((c) => c.slug === sp.category);
  const mode = cat && (sp.mode === 'sale' || sp.mode === 'rent') && cat.modes.includes(sp.mode) ? sp.mode : undefined;
  const unit = cat && mode === 'rent' && sp.unit && NIGHTLY_UNITS.includes(sp.unit) && NIGHTLY_LISTING_CATS.includes(cat.slug) ? sp.unit : undefined;
  return <Shell><main><PostForm name={u.name || ''} phone={u.phone ?? ''} cats={cats} auction={auction} freeUntil={inAuctionLaunchOffer() ? auctionFreeUntil() : null} initial={cat ? { category: cat.slug, mode, unit } : undefined} /></main></Shell>;
}

async function Chooser() {
  const user = await getUser();
  const [biz] = user ? await db.select({ status: schema.businesses.status, sector: schema.businesses.sector }).from(schema.businesses).where(eq(schema.businesses.ownerId, user.id)).limit(1) : [];
  const store = biz?.status === 'APPROVED';
  const home = catBySlug('home'), vehicle = catBySlug('vehicle');
  type Opt = { icon: string; title: string; body: string; href: string };
  const groups: { title: string; opts: (Opt | false)[] }[] = [
    { title: 'Host guests (Stays)', opts: [
      !!home?.allowListings && { icon: 'bed', title: 'A room or a home, by the night', body: 'Guests book by date. You keep a calendar and set the minimum stay.', href: '/post?category=home&mode=rent&unit=night' },
      { icon: 'building', title: 'A hotel, guesthouse or lodge', body: store ? 'Add rooms to your store, priced per night, with bookings and reviews.' : 'Open a verified store, then add your rooms priced per night.', href: store ? '/account/business/products/new' : '/businesses/new' },
    ] },
    { title: 'Sell or rent out (Market)', opts: [
      !!home?.allowListings && { icon: 'home', title: 'Property', body: 'A house, flat, land or commercial space, for sale or by the month. Free visit by our team.', href: '/post?category=home' },
      !!vehicle?.allowListings && { icon: 'car', title: 'A vehicle', body: 'A car or motorcycle to sell or hire out. Free visit by our team.', href: '/post?category=vehicle' },
      { icon: 'tech', title: 'Something else', body: 'Phones, furniture, fashion, equipment… checked by phone, live the same day.', href: '/post?category=electronics' },
      { icon: 'gavel', title: 'Something to auction', body: 'Set a starting bid and let buyers bid. Free to list.', href: '/post?format=auction' },
      { icon: 'shop', title: store ? 'Products for your store' : 'Products as a business', body: store ? 'Add a product to your verified store.' : 'Open a verified store: your own page, a catalogue and a Verified badge.', href: store ? '/account/business/products/new' : '/businesses/new' },
    ] },
  ];
  return (
    <Shell><main className="max-w-[1180px] mx-auto px-4 md:px-10 pt-8 md:pt-12 pb-16">
      <h1 className="page-title">What are you listing?</h1>
      <p className="text-body md:text-subhead text-ink-soft mt-2 max-w-[640px]">Listing is free. Pick one and we open the right form. <Link href="/pricing" className="underline">What IsokoX costs</Link></p>
      {groups.map((g, gi) => (
        <section key={g.title} aria-labelledby={`g-${gi}`} className="pt-8">
          <h2 id={`g-${gi}`} className="eyebrow mb-3">{g.title}</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{g.opts.filter((o): o is Opt => !!o).map((o) => (
            <li key={o.title}><Link href={o.href} className="card h-full p-5 flex gap-4 no-underline hover:border-ink hover:shadow-card transition group">
              <span className="w-12 h-12 rounded-xl bg-primary-mist text-primary-deep grid place-items-center shrink-0"><Icon name={o.icon} size={24} /></span>
              <span className="min-w-0"><span className="block text-subhead font-semibold group-hover:underline">{o.title}</span><span className="block text-small text-mute mt-1">{o.body}</span></span>
            </Link></li>))}</ul>
        </section>))}
    </main></Shell>
  );
}
