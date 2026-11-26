import Link from 'next/link';
import { and, count, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Icon } from './Icon';
import { catIcon, catTint } from '@/lib/catalog';
import { publicBizCond, liveProductCond } from '@/lib/business';
import { foodOf, openState } from '@/lib/food';
import { rwf } from '@/lib/util';

export type Restaurant = { slug: string; name: string; verified: boolean; district: string; about: string; coverUrl: string | null; logoUrl: string | null; sector: string; dishes: number; open: boolean; hours: string; delivery: string };

/**
 * Restaurants in a food category, open ones first (the Uber Eats / Glovo home row: you pick a place, then dishes from
 * its menu). Only restaurants with at least one live dish.
 */
export async function restaurantsIn(sector: string): Promise<Restaurant[]> {
  const B = schema.businesses, P = schema.products;
  const rows = await db.select({ b: B, dishes: count(P.id) }).from(B).innerJoin(P, and(eq(P.businessId, B.id), liveProductCond())).where(and(publicBizCond(), eq(B.sector, sector))).groupBy(B.id);
  return rows.map(({ b, dishes }) => {
    const f = foodOf(b), st = openState(f);
    const delivery = f.delivery ? [f.fee ? `Delivery ${rwf(f.fee)}` : 'Free delivery', f.mins ? `${f.mins} min` : ''].filter(Boolean).join(' · ') : f.pickup ? 'Pickup only' : '';
    return { slug: b.slug, name: b.name, verified: b.verified, district: b.district, about: b.about, coverUrl: b.coverUrl, logoUrl: b.logoUrl, sector: b.sector, dishes, open: st.open, hours: st.label, delivery };
  }).sort((a, b) => Number(b.open) - Number(a.open) || b.dishes - a.dishes);
}

/** Same footprint as the other landing-row cards: photo 20:19, then name, open state, delivery, place. */
export function RestaurantCard({ r }: { r: Restaurant }) {
  const thumb = r.coverUrl ? r.coverUrl + (r.coverUrl.startsWith('/api/img/') ? '?s=sm' : '') : null;
  return (
    <article className="flex flex-col gap-2 group">
      <Link href={`/b/${r.slug}#menu`} aria-label={r.name} className="relative block aspect-[20/19] rounded-[20px] overflow-hidden" style={{ background: catTint(r.sector) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {thumb ? <img src={thumb} alt="" loading="lazy" className="w-full h-full object-cover transition duration-300 group-hover:scale-[1.03]" />
          : r.logoUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.logoUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
          : <span className="w-full h-full grid place-items-center"><Icon name={catIcon(r.sector)} size={64} sw={1} className="opacity-35" /></span>}
        <span className={'absolute left-3 top-3 rounded-full px-2.5 py-1.5 text-xs font-semibold shadow-[0_1px_2px_rgba(0,0,0,.12)] ' + (r.open ? 'bg-white text-[#0B5D33]' : 'bg-ink/85 text-white')}>{r.open ? 'Open now' : 'Closed'}</span>
      </Link>
      <div className="flex flex-col gap-px min-w-0">
        <Link href={`/b/${r.slug}#menu`} className="text-[13px] leading-4 font-semibold no-underline hover:underline flex items-center gap-1 min-w-0"><span className="truncate">{r.name}</span>{r.verified && <Icon name="shield" size={12} sw={2.2} className="text-[#0B5D33] shrink-0" />}</Link>
        <span className="text-xs leading-4 text-mute truncate">{r.hours}</span>
        {r.delivery && <span className="text-xs leading-4 text-mute truncate">{r.delivery}</span>}
        <span className="text-xs leading-4 text-mute flex items-center gap-1 min-w-0"><Icon name="pin" size={12} className="shrink-0" /><span className="truncate">{r.district} · {r.dishes} dish{r.dishes === 1 ? '' : 'es'}</span></span>
      </div>
    </article>
  );
}
