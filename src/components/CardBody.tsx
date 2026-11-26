import Link from 'next/link';
import { Icon } from './Icon';
import { rwf, unitLabel } from '@/lib/util';
import { Star } from './Stars';
import { fmtAvg, showAvg, type Rating } from '@/lib/reviews';
import { Countdown } from './Countdown';
import type { AuctionCard } from '@/lib/auctions';

/**
 * Text under a card's photo. Two patterns, used by ListingCard and ProductCard:
 *  - Classic (classifieds and marketplace): 1. name, 2. price, 3. seller / renter name, 4. location; For sale / For rent on the right of the name.
 *  - Stay (hotels and short stays), like Airbnb: place, name, host, price per night.
 *  - Auction (eBay): same four lines; time left replaces For sale, and the price line is the current bid and the bid count.
 * `compact`: Airbnb home-page size (cards about 160-180px wide): 13px title, 12px details, no extra lines.
 */
const T = (compact?: boolean) => ({ main: compact ? 'text-[13px] leading-4' : 'text-[15px]', sub: compact ? 'text-xs leading-4' : 'text-[15px]', icon: compact ? 12 : 14 });
export function ClassicBody({ href, name, tag, price, unit, seller, location, extra, refCode, prominentPrice, compact, auction }: {
  href: string; name: string; tag: string; price: number | null; unit: string; seller: React.ReactNode; location: string; extra?: React.ReactNode; refCode: string; prominentPrice?: boolean; compact?: boolean; auction?: AuctionCard;
}) {
  const t = T(compact);
  return (
    <div className={'flex flex-col min-w-0 ' + (compact ? 'gap-px' : 'gap-0.5')}>
      <div className={'flex items-start justify-between ' + (compact ? 'gap-2' : 'gap-3')}>
        <Link href={href} className={t.main + ' font-semibold no-underline hover:underline min-w-0 ' + (compact ? 'line-clamp-2' : 'leading-snug line-clamp-2')}>{name}</Link>
        {auction ? <Countdown until={auction.endsAt} variant="text" now={Date.now()} className={(compact ? 'text-xs leading-4' : 'text-[13px] pt-px') + ' font-semibold'} />
          : <span className={(compact ? 'text-xs leading-4' : 'text-[13px] pt-px') + ' whitespace-nowrap ' + (tag === 'Open now' ? 'text-[#0B5D33] font-semibold' : 'text-mute')}>{tag}</span>}
      </div>
      {auction ? <span className={compact ? 'text-xs leading-4' : prominentPrice ? 'text-[17px] mt-0.5' : 'text-[15px]'}><b className="font-semibold">{rwf(auction.price)}</b> <span className={t.sub + ' text-mute'}>· {auction.bids ? `${auction.bids} bid${auction.bids === 1 ? '' : 's'}` : 'starting bid'}{!compact && auction.buyNow ? ` · or Buy It Now ${rwf(auction.buyNow)}` : ''}</span></span>
        : <span className={compact ? 'text-xs leading-4' : prominentPrice ? 'text-[17px] mt-0.5' : 'text-[15px]'}><b className="font-semibold">{rwf(price)}</b>{price != null && <> <span className={t.sub + ' text-mute'}>{unitLabel(unit)}</span></>}</span>}
      <span className={t.sub + ' text-mute flex items-center gap-1 min-w-0'}><Icon name="user" size={t.icon} className="shrink-0" />{seller}</span>
      <span className={t.sub + ' text-mute flex items-center gap-1 min-w-0'}><Icon name="pin" size={t.icon} className="shrink-0" /><span className="truncate">{location}</span></span>
      {!compact && extra && <span className="text-[13px] text-mute mt-1 min-w-0">{extra}</span>}
      {!compact && <span className="text-xs text-mute">Ref {refCode}</span>}
    </div>
  );
}

const NIGHTLY: Record<string, string> = { night: 'night', day: 'day', month: 'month' };
/** With `nights` (dates chosen in the Stays search), the total for the stay is shown first, like Airbnb. */
export function StayBody({ href, place, name, host, verified, price, unit, nights, rating, compact }: { href: string; place: string; name: string; host: string; verified?: boolean; price: number | null; unit: string; nights?: number; rating?: Rating; compact?: boolean }) {
  const t = T(compact);
  return (
    <div className={'flex flex-col min-w-0 ' + (compact ? 'gap-px' : '')}>
      <div className={'flex items-center justify-between ' + (compact ? 'gap-2' : 'gap-3')}><Link href={href} className={t.main + ' font-semibold no-underline hover:underline truncate'}>{place}</Link>
        {showAvg(rating) ? <span className={(compact ? 'text-xs' : 'text-[15px]') + ' flex items-center gap-1 whitespace-nowrap'} aria-label={`Rated ${fmtAvg(rating!)} from ${rating!.count} reviews`}><Star size={12} />{fmtAvg(rating!)}</span>
          : verified && <span className={(compact ? 'text-xs' : 'text-[13px]') + ' flex items-center gap-1 whitespace-nowrap'}><Icon name="shield" size={compact ? 12 : 13} sw={2.2} className="text-[#0B5D33]" />Verified</span>}</div>
      <span className={t.sub + ' text-mute truncate'}>{name}</span>
      <span className={t.sub + ' text-mute truncate'}>Hosted by {host}</span>
      {price != null && nights ? (<>
        <span className={t.sub + (compact ? '' : ' mt-1.5')}><b className="font-semibold underline">{rwf(price * nights)}</b> for {nights} {unit === 'day' ? 'day' : 'night'}{nights === 1 ? '' : 's'}</span>
        <span className={(compact ? 'text-xs' : 'text-[13px]') + ' text-mute'}>{rwf(price)} {NIGHTLY[unit] ?? ''}</span></>)
        : <span className={t.sub + (compact ? '' : ' mt-1.5')}>{price == null ? <b className="font-semibold">Price on request</b> : <><b className="font-semibold">{rwf(price)}</b> {NIGHTLY[unit] ?? unitLabel(unit).replace('/ ', '')}</>}</span>}
    </div>
  );
}
