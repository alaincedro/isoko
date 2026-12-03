import Link from 'next/link';
import { Icon } from './Icon';
import { activeTag, metaLine } from '@/lib/listings';
import { isStayItem } from '@/lib/stays';
import type { Rating } from '@/lib/reviews';
import { listingVehicleName } from '@/lib/vehicle';
import { parseJson } from '@/lib/util';
import { rwf, unitLabel } from '@/lib/util';
import { catIcon, catLabel, catTint } from '@/lib/catalog';
import FavoriteButton from './FavoriteButton';
import { ClassicBody, StayBody } from './CardBody';
import type { Listing, Photo } from '@/db/schema';
import type { AuctionCard } from '@/lib/auctions';
import { cardAuction, howOf } from '@/lib/how';
import { HowBadge } from './HowBadge';

/** Card-sized variant for our own uploads; older or external photos fall back to the original. */
export const thumbUrl = (u: string) => (u.startsWith('/api/img/') ? u + '?s=sm' : u);
export const tintFor = catTint;
const TAGS: Record<string, string> = { URGENT: 'Urgent', QUICK: 'Quick deal' };

/** `full`: the original photo (item page hero) instead of the card thumbnail. */
export function Photo({ l, className = '', size = 64, full = false }: { l: Listing & { photos: Photo[] }; className?: string; size?: number; full?: boolean }) {
  const p = l.photos[0];
  return p ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={full ? p.url : thumbUrl(p.url)} alt={l.title} loading={full ? "eager" : "lazy"} decoding="async" className={'object-cover w-full h-full ' + className} />
  ) : (
    <div className={'w-full h-full flex items-center justify-center ' + className} style={{ background: tintFor(l.category) }}><Icon name={catIcon(l.category)} size={size} sw={1} className="opacity-35" /></div>
  );
}

/** Transmission and mileage, the details buyers scan after name, price and place. */
const vehicleDetails = (l: { attrs: string }) => { const a = parseJson<Record<string, string>>(l.attrs, {}); return [a.transmission, a.mileage && (/\d$/.test(a.mileage) ? `${Number(a.mileage.replace(/\D/g, '')).toLocaleString('en-US')} km` : a.mileage)].filter(Boolean).join(' · '); };

/** `stay`: the Stays search's dates, carried to the page and used for the total. */
/** `compact`: Airbnb home-page card size (landing rows). `auction`: null when the caller knows there is none (search). */
export async function ListingCard({ l, fav, stay, rating, compact, auction: given }: { l: Listing & { photos: Photo[] }; fav?: boolean; stay?: { qs: string; nights: number }; rating?: Rating; compact?: boolean; auction?: AuctionCard | null }) {
  const auction = await cardAuction('listing', l.id, given);
  const tag = activeTag(l);
  const how = howOf({ kind: 'listing', category: l.category, priceUnit: l.priceUnit, auction: !!auction });
  const stayCard = !auction && isStayItem(l.category, l.priceUnit) && l.mode === 'rent';
  // The photo badge is for trust and deals; Auction is the "how you get it" badge, and stay cards show Verified in their text.
  const badge = tag ? TAGS[tag] : l.verified && !stayCard ? 'Verified' : null;
  return (
    <article className={'flex flex-col group ' + (compact ? 'gap-2' : 'gap-3')}>
      <div className={'relative overflow-hidden ' + (compact ? 'aspect-[20/19] rounded-[20px]' : 'aspect-square rounded-2xl')}>
        <Link href={`/listings/${l.ref}${stay && isStayItem(l.category, l.priceUnit) ? stay.qs : ''}`} aria-label={l.title} className="block w-full h-full"><Photo l={l} className="transition duration-300 group-hover:scale-[1.03]" /></Link>
        {badge && <span className="absolute left-3 top-3 bg-surface rounded-full px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 shadow-xs"><Icon name={tag ? 'zap' : 'shield'} size={13} sw={2.4} />{badge}</span>}
        <div className="absolute right-1 top-1"><FavoriteButton id={l.id} initial={!!fav} /></div>
      </div>
      {(() => {
        const isStay = stayCard;
        const href = `/listings/${l.ref}${isStay && stay ? stay.qs : ''}`;
        const place = `${l.district}${l.sector ? `, ${l.sector}` : ''}`;
        // Short stays (homes rented by the day) read like Airbnb: place, name, host, price per night.
        if (isStay)
          return <StayBody href={href} place={place} name={l.title} host={l.contactName} verified={l.verified} price={l.price} unit={l.priceUnit} nights={stay?.nights} rating={rating} compact={compact} />;
        const vehicle = l.category === 'vehicle';
        return <ClassicBody href={href} name={vehicle ? listingVehicleName(l) : l.title} tag={l.mode === 'rent' ? 'For rent' : 'For sale'} price={l.price} unit={l.priceUnit}
          seller={<span className="truncate">{l.contactName}</span>} location={place} extra={(vehicle ? vehicleDetails(l) : metaLine(l)) || catLabel(l.category)} refCode={l.ref} compact={compact} auction={auction} />;
      })()}
      <HowBadge how={how} rent={l.mode === 'rent'} compact={compact} />
    </article>
  );
}
