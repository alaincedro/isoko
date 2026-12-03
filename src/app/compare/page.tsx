import Link from 'next/link';
import type { Metadata } from 'next';
import { and, eq, inArray } from 'drizzle-orm';
import { Shell } from '@/components/Chrome';
import { db, schema } from '@/lib/db';
import { catLabel, loadCatalog } from '@/lib/catalog';
import { parseJson, rwf, unitLabel } from '@/lib/util';
import { thumbUrl } from '@/components/ListingCard';

export const metadata: Metadata = { title: 'Compare · IsokoX' };
export const dynamic = 'force-dynamic';

type Col = { key: string; href: string; title: string; img: string | null; price: string; seller: string; rows: Map<string, string> };

/** Side-by-side comparison of up to four listings or products, every spec in one table (Alibaba, Amazon). */
export default async function Compare({ searchParams }: { searchParams: Promise<{ items?: string }> }) {
  await loadCatalog();
  const keys = ((await searchParams).items ?? '').split(',').filter(Boolean).slice(0, 4);
  const lRefs = keys.filter((k) => k.startsWith('listing:')).map((k) => k.slice(8)), pRefs = keys.filter((k) => k.startsWith('product:')).map((k) => k.slice(8));
  const ls = lRefs.length ? await db.query.listings.findMany({ where: and(inArray(schema.listings.ref, lRefs), eq(schema.listings.status, 'LIVE')), with: { photos: { limit: 1 } } }) : [];
  const ps = pRefs.length ? await db.select({ p: schema.products, slug: schema.businesses.slug, biz: schema.businesses.name, verified: schema.businesses.verified }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(and(inArray(schema.products.ref, pRefs), eq(schema.products.status, 'LIVE'))) : [];
  const cols: Col[] = keys.flatMap((k): Col[] => {
    const l = ls.find((x) => `listing:${x.ref}` === k);
    if (l) {
      const attrs = parseJson<Record<string, string | number>>(l.attrs, {});
      const rows = new Map<string, string>([['Category', catLabel(l.category)], ['For', l.mode === 'rent' ? 'Rent' : 'Sale'], ['Location', `${l.district}${l.sector ? `, ${l.sector}` : ''}`], ['Verified', l.verified ? 'Yes' : 'Not yet']]);
      if (l.bedrooms != null) rows.set('Bedrooms', String(l.bedrooms));
      if (l.bathrooms != null) rows.set('Bathrooms', String(l.bathrooms));
      if (l.sizeSqm != null) rows.set('Size', `${l.sizeSqm.toLocaleString('en-US')} m²`);
      for (const [a, v] of Object.entries(attrs)) if (v !== '' && v != null) rows.set(a.charAt(0).toUpperCase() + a.slice(1).replace(/_/g, ' '), String(v));
      return [{ key: k, href: `/listings/${l.ref}`, title: l.title, img: l.photos[0] ? thumbUrl(l.photos[0].url) : null, price: `${rwf(l.price)} ${l.price != null ? unitLabel(l.priceUnit) : ''}`, seller: l.contactName, rows }];
    }
    const r = ps.find((x) => `product:${x.p.ref}` === k);
    if (!r) return [];
    const { p } = r, photos = parseJson<string[]>(p.photos, []);
    const rows = new Map<string, string>([['Category', p.category], ['Stock', p.stock.replace(/_/g, ' ')], ['Verified seller', r.verified ? 'Yes' : 'Not yet']]);
    if (p.brand) rows.set('Brand', p.brand);
    if (p.condition) rows.set('Condition', p.condition);
    if (p.minOrder) rows.set('Min. order', String(p.minOrder));
    for (const [a, v] of parseJson<[string, string][]>(p.specs, [])) rows.set(a, v);
    return [{ key: k, href: `/b/${r.slug}/p/${p.ref}`, title: p.title, img: photos[0] ? thumbUrl(photos[0]) : null, price: `${rwf(p.price)} ${p.price != null ? unitLabel(p.priceUnit) : ''}`, seller: r.biz, rows }];
  });
  const labels = [...new Set(cols.flatMap((c) => [...c.rows.keys()]))];
  return (
    <Shell>
      <main className="max-w-[1280px] mx-auto px-4 md:px-10 pt-8 md:pt-12">
        <h1 className="page-title">Compare</h1>
        {cols.length < 2 ? (
          <div className="mt-6 rounded-2xl bg-surface-muted p-8 max-w-[640px]"><div className="font-semibold text-subhead">Pick at least two items</div><p className="text-body text-mute mt-1">Tap “Compare” on any listing or product page, then come back here. You can compare up to four.</p><Link href="/search" className="btn btn-primary mt-4">Browse items</Link></div>
        ) : (
          <div className="mt-6 -mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse table-fixed">
              <thead><tr><th className="w-[140px]"><span className="sr-only">Detail</span></th>{cols.map((c) => (
                <th key={c.key} className="text-left align-top p-3 font-normal">
                  <Link href={c.href} className="block no-underline group"><span className="block aspect-[4/3] rounded-xl overflow-hidden bg-surface-muted">{c.img && <img src={c.img} alt="" className="w-full h-full object-cover" />}</span>
                    <span className="block mt-3 font-semibold leading-snug line-clamp-2 group-hover:underline">{c.title}</span></Link>
                  <span className="block mt-1 text-subhead font-bold">{c.price}</span><span className="block text-sm text-mute">{c.seller}</span>
                </th>))}</tr></thead>
              <tbody>{labels.map((lab) => (
                <tr key={lab} className="border-t border-line"><th scope="row" className="text-left align-top p-3 text-sm font-medium text-mute">{lab}</th>
                  {cols.map((c) => <td key={c.key} className="p-3 text-body align-top">{c.rows.get(lab) ?? <span className="text-mute">–</span>}</td>)}</tr>))}</tbody>
            </table>
          </div>)}
      </main>
    </Shell>
  );
}
