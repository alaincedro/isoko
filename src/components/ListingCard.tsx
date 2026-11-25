import Link from 'next/link';
import { Icon, catIcon } from './Icon';
import { activeTag, metaLine } from '@/lib/listings';
import { rwf, unitLabel } from '@/lib/util';
import { catLabel } from '@/lib/config';
import FavoriteButton from './FavoriteButton';
import type { Listing, Photo } from '@/db/schema';

const TINTS: Record<string, string> = { home: '#F1ECE6', land: '#E9F0E6', vehicle: '#E4ECF3', electronics: '#ECEDEF', furniture: '#F2E9E4' };
/** Card-sized variant for our own uploads; older or external photos fall back to the original. */
export const thumbUrl = (u: string) => (u.startsWith('/api/img/') ? u + '?s=sm' : u);
export const tintFor = (c: string) => TINTS[c] ?? '#F1ECE6';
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

export function ListingCard({ l, fav }: { l: Listing & { photos: Photo[] }; fav?: boolean }) {
  const tag = activeTag(l);
  const badge = tag ? TAGS[tag] : l.verified ? 'Verified' : null;
  return (
    <article className="flex flex-col gap-3">
      <div className="relative aspect-square rounded-2xl overflow-hidden">
        <Link href={`/listings/${l.ref}`} aria-label={l.title} className="block w-full h-full"><Photo l={l} /></Link>
        {badge && <span className="absolute left-3 top-3 bg-white rounded-full px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 shadow-[0_1px_2px_rgba(0,0,0,.12)]"><Icon name={tag ? 'zap' : 'shield'} size={13} sw={2.4} />{badge}</span>}
        <div className="absolute right-1 top-1"><FavoriteButton listingId={l.id} initial={!!fav} /></div>
      </div>
      <div className="flex flex-col gap-0.5">
        <div className="flex justify-between gap-3"><span className="text-[15px] font-semibold">{l.district}{l.sector ? `, ${l.sector}` : ''}</span><span className="text-[13px] text-mute whitespace-nowrap">{l.mode === 'rent' ? 'For rent' : 'For sale'}</span></div>
        <Link href={`/listings/${l.ref}`} className="text-[15px] text-mute no-underline hover:underline">{l.title}</Link>
        <span className="text-[15px] text-mute">{metaLine(l) || catLabel(l.category)}</span>
        <span className="mt-1 text-[15px]"><b className="font-semibold">{rwf(l.price)}</b> {unitLabel(l.priceUnit)}</span>
        <span className="text-xs text-mute">Ref {l.ref}</span>
      </div>
    </article>
  );
}
