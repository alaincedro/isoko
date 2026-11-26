import { NextResponse } from 'next/server';
import { searchAll } from '@/lib/search';
import { isSpace } from '@/lib/config';
import { rwf, unitLabel } from '@/lib/util';
import { productVehicleName, isVehicleProduct, listingVehicleName } from '@/lib/vehicle';

export const dynamic = 'force-dynamic';

/**
 * Search-box suggestions: the top items for what has been typed so far, ranked like Best match. Returns only what a card
 * shows (title, price, where to go); never owner names or phones.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get('q') ?? '').slice(0, 80).trim();
  const space = u.searchParams.get('space');
  if (q.length < 2) return NextResponse.json({ items: [] });
  const res = await searchAll({ q, space: isSpace(space) ? space : undefined });
  const items = res.items.slice(0, 5).map((h) => {
    const price = h.auction ? `${rwf(h.auction.price)} · auction` : h.price == null ? 'Price on request' : `${rwf(h.price)} ${unitLabel(h.kind === 'listing' ? h.l.priceUnit : h.p.priceUnit)}`.trim();
    return h.kind === 'listing'
      ? { title: h.l.category === 'vehicle' ? listingVehicleName(h.l) : h.l.title, href: `/listings/${h.l.ref}`, price, where: h.l.district }
      : { title: isVehicleProduct(h.p) ? productVehicleName(h.p) : h.p.title, href: `/b/${h.biz.slug}/p/${h.p.ref}`, price, where: h.biz.name };
  });
  return NextResponse.json({ items, total: res.total, corrected: res.corrected }, { headers: { 'Cache-Control': 'no-store' } });
}
