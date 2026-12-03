import { Shell } from '@/components/Chrome';
import { requireUser } from '@/lib/session';
import { clientCats, loadCatalog } from '@/lib/catalog';
import PostForm from './PostForm';
import { auctionFreeUntil, inAuctionLaunchOffer } from '@/lib/config';
export default async function Post({ searchParams }: { searchParams: Promise<{ format?: string }> }) {
  const auction = (await searchParams).format === 'auction';
  const u = await requireUser(auction ? '/post?format=auction' : '/post');
  await loadCatalog();
  // Only categories where private people may post (set per category in Admin → Categories).
  return <Shell><main><PostForm name={u.name || ''} phone={u.phone ?? ''} cats={clientCats().filter((c) => c.allowListings && c.modes.length > 0 && (!auction || (c.auctions && c.modes.includes('sale'))))} auction={auction} freeUntil={inAuctionLaunchOffer() ? auctionFreeUntil() : null} /></main></Shell>;
}
