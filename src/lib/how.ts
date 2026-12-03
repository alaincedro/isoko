import { HOW_GET, PROTECT, protectMode, type HowGet, type Space } from './config';
import { hasTool } from './catalog';
import { isNightlyStay } from './stays';
import { cardInfo, isRunning, latestAuctions, type AuctionCard } from './auctions';

/**
 * "How you get it" (Site structure v2): one per item, shown as a badge on every card and offered as one search filter
 * (?get=), with the same words. Rules, first match wins:
 *  1. Auction: a running auction.
 *  2. Book online: a stay priced per night or day, while stay bookings are paid on IsokoX (PROTECT_MODE live).
 *  3. Buy with IsokoX Protect: a private home, land or vehicle listing (PROTECT.categories), while Protect is live.
 *  4. Order: a dish or product from a store with the food menu tool (orders by WhatsApp or Pay now).
 *  5. Contact the seller: everything else (call, WhatsApp or IsokoX Messages).
 * Call after `await loadCatalog()`.
 */
type Item = { kind: 'listing' | 'product'; category: string; priceUnit: string; auction?: boolean };
export function howOf(x: Item): HowGet {
  const live = protectMode() === 'live';
  if (x.auction) return 'auction';
  if (live && isNightlyStay(x.category, x.priceUnit)) return 'book';
  if (live && x.kind === 'listing' && PROTECT.categories.includes(x.category)) return 'protect';
  if (x.kind === 'product' && hasTool(x.category, 'menu')) return 'order';
  return 'contact';
}
export const howInfo = (k: HowGet) => HOW_GET.find((h) => h.key === k)!;
/** Card wording: Protect on a rental reads "Rent with IsokoX Protect" (a monthly flat isn't bought). */
export const howLabel = (k: HowGet, rent?: boolean) => (k === 'protect' && rent ? 'Rent with IsokoX Protect' : howInfo(k).label);
/** Filter wording: the Protect choice covers sales and rentals. */
export const howFilterLabel = (k: HowGet) => (k === 'protect' ? 'Buy or rent with IsokoX Protect' : howInfo(k).label);
/** The choices the filter offers in a door (Book online needs live bookings, Protect needs live Protect). */
export function howChoices(space: Space) {
  const live = protectMode() === 'live';
  return HOW_GET.filter((h) => (h.space === 'both' || h.space === space) && (live || (h.key !== 'book' && h.key !== 'protect')));
}

/** A card's running auction when the caller didn't say (undefined = unknown; null = known to have none). */
export async function cardAuction(kind: 'listing' | 'product', id: string, given: AuctionCard | null | undefined) {
  if (given !== undefined) return given ?? undefined;
  const a = (await latestAuctions([{ kind, id }])).get(`${kind}:${id}`);
  return a && isRunning(a) ? cardInfo(a) : undefined;
}
