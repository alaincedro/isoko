import Link from 'next/link';
import { and, eq, like, or, desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { BUSINESS_SECTORS, DISTRICTS } from '@/lib/config';

export const dynamic = 'force-dynamic';
export default async function Businesses({ searchParams }: { searchParams: Promise<{ q?: string; sector?: string; district?: string }> }) {
  const sp = await searchParams; const B = schema.businesses;
  const conds = [sp.sector ? eq(B.sector, sp.sector) : undefined, sp.district ? eq(B.district, sp.district) : undefined, sp.q ? or(like(B.name, `%${sp.q}%`), like(B.about, `%${sp.q}%`)) : undefined];
  const rows = await db.select().from(B).where(and(...conds)).orderBy(desc(B.verified), desc(B.createdAt)).limit(60);
  const href = (sector?: string) => '/businesses' + (sector ? `?sector=${encodeURIComponent(sector)}` : '');
  return (
    <Shell active="Businesses">
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pt-14 pb-6">
        <h1 className="text-4xl md:text-[40px] font-bold tracking-tight leading-[1.1]">Shops and companies across Rwanda</h1>
        <p className="mt-3 mb-7 text-lg text-[#484848] max-w-[620px] leading-relaxed">A directory of local businesses. Call or message them straight from their profile.</p>
        <form className="flex flex-wrap gap-3 items-center">
          {sp.sector && <input type="hidden" name="sector" value={sp.sector} />}
          <div className="flex-[1_1_320px] flex items-center gap-3 border border-line rounded-full px-5 py-3.5 shadow-pill"><Icon name="search" size={20} sw={2} /><input name="q" defaultValue={sp.q} placeholder="Search businesses by name or service" className="w-full outline-none text-[15px]" aria-label="Search businesses" /></div>
          <select name="district" defaultValue={sp.district || ''} className="field !w-auto" aria-label="District"><option value="">Any district</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
          <button className="btn btn-dark">Search</button>
        </form>
        <div className="flex flex-wrap gap-2 mt-5">{[undefined, ...BUSINESS_SECTORS].map((s) => (
          <Link key={s ?? 'all'} href={href(s)} className={'inline-flex items-center rounded-full px-4 py-2.5 text-sm font-semibold min-h-[44px] no-underline ' + ((sp.sector || undefined) === s ? 'border-2 border-ink bg-wash' : 'border border-line')}>{s ?? 'All sectors'}</Link>))}</div>
      </section>
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pb-8">
        {rows.length === 0 ? <div className="card p-12 text-center text-mute">No businesses found.</div> : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-5">{rows.map((b) => (
            <div key={b.id} className="card p-5">
              <div className="flex gap-4 items-center"><div className="w-16 h-16 rounded-2xl bg-[#F1ECE6] flex items-center justify-center shrink-0"><Icon name="shop" size={28} sw={1.2} className="opacity-40" /></div>
                <div className="min-w-0"><div className="text-base font-semibold truncate">{b.name}</div><div className="text-sm text-mute">{b.sector} · {b.district}</div></div></div>
              <p className="text-sm text-[#484848] mt-3 line-clamp-2">{b.about}</p>
              <div className="flex items-center justify-between mt-4"><span className="text-xs font-semibold flex gap-1.5 items-center">{b.verified && <><Icon name="shield" size={14} sw={2.2} />Verified</>}</span>
                <a href={`tel:${b.phone}`} aria-label={`Call ${b.name}`} className="w-11 h-11 border border-line rounded-xl flex items-center justify-center"><Icon name="phone" size={18} /></a></div>
            </div>))}</div>)}
      </section>
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pb-8"><div className="bg-wash rounded-3xl p-8 md:p-12 flex flex-wrap gap-6 items-center justify-between">
        <div className="max-w-[560px]"><h2 className="text-3xl font-bold tracking-tight mb-2">Own a business? Get listed.</h2><p className="text-base leading-relaxed text-[#484848]">Get a profile page, a verified badge and direct calls from customers. Free to list, Pro plan RWF 120,000 per year adds the verified badge and priority placement.</p></div>
        <Link href="/businesses/new" className="btn btn-primary">List your business</Link></div></section>
    </Shell>
  );
}
