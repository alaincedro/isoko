import Link from 'next/link';
import { and, count, desc, eq, like, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { ProductCard, cardBiz, sectorTint } from '@/components/ProductCard';
import { activeCats, catIcon, catLabel, loadCatalog } from '@/lib/catalog';
import { initials, liveProductCond, publicBizCond } from '@/lib/business';
import { DISTRICTS, POLICY, PRICING } from '@/lib/config';
import { rwf } from '@/lib/util';

export const dynamic = 'force-dynamic';
export default async function Businesses({ searchParams }: { searchParams: Promise<{ q?: string; sector?: string; district?: string }> }) {
  await loadCatalog();
  const sp = await searchParams; const B = schema.businesses, P = schema.products;
  const conds = [publicBizCond(), sp.sector ? eq(B.sector, sp.sector) : undefined, sp.district ? eq(B.district, sp.district) : undefined, sp.q ? or(like(B.name, `%${sp.q}%`), like(B.about, `%${sp.q}%`)) : undefined];
  const rows = await db.select().from(B).where(and(...conds)).orderBy(desc(B.plan), desc(B.views), desc(B.createdAt)).limit(60);
  const counts = Object.fromEntries((await db.select({ b: P.businessId, n: count() }).from(P).where(liveProductCond()).groupBy(P.businessId)).map((r) => [r.b, r.n]));
  const featured = await db.query.products.findMany({ where: and(liveProductCond(), eq(P.featured, true), sp.sector ? eq(P.sector, sp.sector) : undefined), with: { business: true }, orderBy: desc(P.views), limit: 6 });
  const href = (sector?: string) => '/businesses' + (sector ? `?sector=${encodeURIComponent(sector)}` : '');
  return (
    <Shell active="Businesses"><main>
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pt-12 md:pt-14 pb-6">
        <h1 className="page-title">Verified businesses across Rwanda</h1>
        <p className="mt-3 mb-7 text-lg text-ink-soft max-w-[640px] leading-relaxed">Every business here showed us its registration before opening its store. Browse their products, then call or message them directly.</p>
        <form className="flex flex-wrap gap-3 items-center">
          {sp.sector && <input type="hidden" name="sector" value={sp.sector} />}
          <div className="flex-[1_1_320px] flex items-center gap-3 border border-line rounded-full px-5 py-3.5 shadow-pill focus-within:ring-2 focus-within:ring-ink"><Icon name="search" size={20} sw={2} /><input name="q" defaultValue={sp.q} placeholder="Search businesses by name or service" className="w-full outline-none text-body" aria-label="Search businesses" /></div>
          <select name="district" defaultValue={sp.district || ''} className="field !w-auto" aria-label="District"><option value="">Any district</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
          <button className="btn btn-dark">Search</button>
          <Link href={'/search?seller=business' + (sp.sector ? `&category=${sp.sector}` : '')} className="btn btn-outline">Browse all products</Link>
        </form>
        <div className="flex gap-2 mt-5 overflow-x-auto pb-1 -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap">{[undefined, ...activeCats().map((c) => c.slug)].map((s) => (
          <Link key={s ?? 'all'} href={href(s)} className={'inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold min-h-[44px] no-underline whitespace-nowrap ' + ((sp.sector || undefined) === s ? 'border-2 border-ink bg-surface-muted' : 'border border-line')}>{s && <Icon name={catIcon(s)} size={16} />}{s ? catLabel(s) : 'All categories'}</Link>))}</div>
      </section>

      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pb-10">
        {rows.length === 0 ? <div className="card p-12 text-center text-mute">No businesses found.</div> : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">{rows.map((b) => (
            <Link key={b.id} href={`/b/${b.slug}`} className="card overflow-hidden no-underline text-ink hover:shadow-card transition group">
              <div className="h-20 relative" style={{ background: `linear-gradient(120deg, ${sectorTint(b.sector)}, #fff)` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.coverUrl && <img src={b.coverUrl + (b.coverUrl.startsWith('/api/img/') ? '?s=sm' : '')} alt="" loading="lazy" className="w-full h-full object-cover" />}</div>
              <div className="px-5 pb-5 -mt-8">
                <div className="relative z-10 w-16 h-16 rounded-2xl bg-surface border-4 border-white shadow-xs overflow-hidden grid place-items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {b.logoUrl ? <img src={b.logoUrl} alt="" className="w-full h-full object-cover" /> : <span className="text-xl font-bold text-ink/70">{initials(b.name)}</span>}</div>
                <div className="mt-3 flex items-center gap-1.5"><span className="text-subhead font-semibold truncate group-hover:underline">{b.name}</span>{b.verified && <Icon name="shield" size={16} sw={2.2} className="text-success shrink-0" />}{b.plan === 'pro' && <span className="chip chip-primary ml-auto">Pro</span>}</div>
                <div className="text-sm text-mute">{catLabel(b.sector)} · {b.district}</div>
                <p className="text-sm text-ink-soft mt-2.5 line-clamp-2 min-h-[40px]">{b.about}</p>
                <div className="text-sm font-semibold mt-3">{counts[b.id] ? `${counts[b.id]} product${counts[b.id] === 1 ? '' : 's'}` : 'Visit store'} <Icon name="chevR" size={12} sw={2.6} className="inline -mt-0.5" /></div>
              </div>
            </Link>))}</div>)}
      </section>

      {featured.length > 0 && <section className="max-w-[1280px] mx-auto px-5 md:px-10 pb-10">
        <div className="flex items-baseline justify-between gap-3 mb-5"><h2 className="text-[24px] font-semibold tracking-tight">Featured products</h2><Link href="/search?seller=business" className="text-sm font-semibold underline">See all</Link></div>
        <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-x-4 gap-y-7">{featured.map(({ business, ...p }) => <ProductCard key={p.id} p={p} biz={cardBiz(business)} />)}</div></section>}

      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pb-10"><div className="bg-surface-muted rounded-3xl p-8 md:p-12 grid md:grid-cols-[1fr_auto] gap-8 items-center">
        <div className="max-w-[640px]"><h2 className="text-3xl font-bold tracking-tight mb-3">Sell on IsokoX as a business</h2>
          <ul className="flex flex-col gap-2.5 text-body text-ink-soft">{[
            'Your own store page with your logo, products and contact buttons',
            `Up to ${POLICY.businessFreeProducts} products free, in your sector's categories`,
            'Verified business badge once we check your registration',
            `Pro plan ${rwf(PRICING.businessYear)} / year: unlimited products and top placement`,
          ].map((t) => <li key={t} className="flex gap-2.5"><Icon name="check" size={18} sw={2.4} className="shrink-0 mt-0.5" />{t}</li>)}</ul></div>
        <Link href="/businesses/new" className="btn btn-primary !px-7">Open a business account</Link></div></section>
    </main></Shell>
  );
}
