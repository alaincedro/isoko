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

/** Card-sized variant for our own uploads; older or external photos fall back to the original. */
export const thumbUrl = (u: string) => (u.startsWith('/api/img/') ? u + '?s=sm' : u);
export const tintFor = catTint;
const TAGS: Record<string, string> = { URGENT: 'Urgent', QUICK: 'Quick deal' };

export function Photo({ l, className = '', size = 64 }: { l: Listing & { photos: Photo[] }; className?: string; size?: number }) {
  const p = l.photos[0];
  return p ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={thumbUrl(p.url)} alt={l.title} loading="lazy" decoding="async" className={'object-cover w-full h-full ' + className} />
  ) : (
    <div className={'w-full h-full flex items-center justify-center ' + className} style={{ background: tintFor(l.category) }}><Icon name={catIcon(l.category)} size={size} sw={1} className="opacity-35" /></div>
  );
}

/** Transmission and mileage, the details buyers scan after name, price and place. */
const vehicleDetails = (l: { attrs: string }) => { const a = parseJson<Record<string, string>>(l.attrs, {}); return [a.transmission, a.mileage && (/\d$/.test(a.mileage) ? `${Number(a.mileage.replace(/\D/g, '')).toLocaleString('en-US')} km` : a.mileage)].filter(Boolean).join(' · '); };

/** `stay`: the Stays search's dates, carried to the page and used for the total. */
export function ListingCard({ l, fav, stay, rating }: { l: Listing & { photos: Photo[] }; fav?: boolean; stay?: { qs: string; nights: number }; rating?: Rating }) {
  const tag = activeTag(l);
  const badge = tag ? TAGS[tag] : l.verified ? 'Verified' : null;
  return (
    <article className="flex flex-col gap-3">
      <div className="relative aspect-square rounded-2xl overflow-hidden">
        <Link href={`/listings/${l.ref}${stay && isStayItem(l.category, l.priceUnit) ? stay.qs : ''}`} aria-label={l.title} className="block w-full h-full"><Photo l={l} /></Link>
        {badge && <span className="absolute left-3 top-3 bg-white rounded-full px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 shadow-[0_1px_2px_rgba(0,0,0,.12)]"><Icon name={tag ? 'zap' : 'shield'} size={13} sw={2.4} />{badge}</span>}
        <div className="absolute right-1 top-1"><FavoriteButton listingId={l.id} initial={!!fav} /></div>
      </div>
      {(() => {
        const isStay = isStayItem(l.category, l.priceUnit) && l.mode === 'rent';
        const href = `/listings/${l.ref}${isStay && stay ? stay.qs : ''}`;
        const place = `${l.district}${l.sector ? `, ${l.sector}` : ''}`;
        // Short stays (homes rented by the day) read like Airbnb: place, name, host, price per night.
        if (isStay)
          return <StayBody href={href} place={place} name={l.title} host={l.contactName} verified={l.verified} price={l.price} unit={l.priceUnit} nights={stay?.nights} rating={rating} />;
        const vehicle = l.category === 'vehicle';
        return <ClassicBody href={href} name={vehicle ? listingVehicleName(l) : l.title} tag={l.mode === 'rent' ? 'For rent' : 'For sale'} price={l.price} unit={l.priceUnit}
          seller={<span className="truncate">{l.contactName}</span>} location={place} extra={(vehicle ? vehicleDetails(l) : metaLine(l)) || catLabel(l.category)} refCode={l.ref} />;
      })()}
    </article>
  );
}
