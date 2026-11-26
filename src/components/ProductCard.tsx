import Link from 'next/link';
import { Icon } from './Icon';
import { thumbUrl } from './ListingCard';
import { productPhotos } from '@/lib/business';
import { NIGHTLY_UNITS, RENT_UNITS, STOCK_LABEL } from '@/lib/config';
import { isStayItem } from '@/lib/stays';
import type { Rating } from '@/lib/reviews';
import { catIcon, catTint } from '@/lib/catalog';
import { isVehicleProduct, productVehicleName } from '@/lib/vehicle';
import { ClassicBody, StayBody } from './CardBody';
import FavoriteButton from './FavoriteButton';
import { rwf, unitLabel } from '@/lib/util';
import type { Product } from '@/db/schema';
import type { AuctionCard } from '@/lib/auctions';

// A product's "sector" is its top category slug (Admin → Categories).
export const sectorTint = catTint;
const unitWord: Record<string, string> = { bag: 'bags', piece: 'pieces', kg: 'kg', sqm: 'm²', plate: 'plates', night: 'nights', day: 'days', month: 'months' };
export const moqLabel = (p: Pick<Product, 'minOrder' | 'priceUnit'>) => (p.minOrder && p.minOrder > 1 ? `Min. order ${p.minOrder} ${unitWord[p.priceUnit] ?? 'items'}` : null);

export function ProductThumb({ p, size = 44, className = '' }: { p: Product; size?: number; className?: string }) {
  const photo = productPhotos(p)[0];
  // eslint-disable-next-line @next/next/no-img-element
  return photo ? <img src={thumbUrl(photo)} alt={p.title} loading="lazy" decoding="async" className={'w-full h-full object-cover ' + className} />
    : <div className={'w-full h-full flex items-center justify-center ' + className} style={{ background: sectorTint(p.sector) }}><Icon name={catIcon(p.sector)} size={size} sw={1} className="opacity-35" /></div>;
}

/** Only what a card shows: never pass a whole business row (it holds the phone and documents). */
export const cardBiz = (b: { slug: string; name: string; verified: boolean; district: string }) => ({ slug: b.slug, name: b.name, verified: b.verified, district: b.district });

export function ProductCard({ p, biz, stay, rating, compact, auction, fav }: { fav?: boolean; p: Product; biz: { slug: string; name: string; verified?: boolean; district?: string; open?: boolean }; stay?: { qs: string; nights: number }; rating?: Rating; compact?: boolean; auction?: AuctionCard }) {
  const moq = moqLabel(p);
  const isStay = isStayItem(p.sector, p.priceUnit);
  const href = `/b/${biz.slug}/p/${p.ref}${isStay && stay ? stay.qs : ''}`;
  // Same anatomy as ListingCard so listings and products sit in one grid.
  return (
    <article className={'flex flex-col group ' + (compact ? 'gap-2' : 'gap-3')}>
      <div className={'relative overflow-hidden ' + (compact ? 'aspect-[20/19] rounded-[20px]' : 'aspect-square rounded-2xl')}>
        <Link href={href} aria-label={p.title} className="block w-full h-full"><ProductThumb p={p} className="transition duration-300 group-hover:scale-[1.03]" /></Link>
        {(auction || p.featured || biz.verified) && <span className="absolute left-3 top-3 bg-white rounded-full px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 shadow-[0_1px_2px_rgba(0,0,0,.12)]"><Icon name={auction ? 'gavel' : p.featured ? 'zap' : 'shield'} size={13} sw={2.4} />{auction ? 'Auction' : p.featured ? 'Featured' : 'Verified'}</span>}
        <div className="absolute right-1 top-1"><FavoriteButton id={p.id} kind="product" initial={!!fav} /></div>
        {p.stock !== 'in_stock' && <span className="absolute left-3 bottom-3 chip bg-ink/85 text-white">{STOCK_LABEL[p.stock]}</span>}
      </div>
      {(() => {
        const rent = RENT_UNITS.includes(p.priceUnit);
        // Hotels and stays: Airbnb pattern.
        if (!auction && (isStay || p.priceUnit === 'night'))
          return <StayBody href={href} place={`${biz.district ?? ''}${biz.district ? ', ' : ''}Rwanda`} name={p.title} host={biz.name} verified={biz.verified} price={p.price} unit={p.priceUnit} nights={isStay && NIGHTLY_UNITS.includes(p.priceUnit) ? stay?.nights : undefined} rating={rating} compact={compact} />;
        // Marketplace: name, price (prominent), seller's location; then minimum order and the seller.
        return <ClassicBody href={href} name={isVehicleProduct(p) ? productVehicleName(p) : p.title} tag={biz.open === true ? 'Open now' : biz.open === false ? 'Closed' : p.priceUnit === 'service' ? 'Service' : rent ? 'For rent' : 'For sale'} price={p.price} unit={p.priceUnit}
          seller={<><span className="truncate">{biz.name}</span>{biz.verified && <Icon name="shield" size={13} sw={2.2} className="text-[#0B5D33] shrink-0" />}</>} location={biz.district ?? ''} prominentPrice={!isVehicleProduct(p)} refCode={p.ref} compact={compact}
          extra={moq ?? undefined} auction={auction} />;
      })()}
    </article>
  );
}
