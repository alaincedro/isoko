import { Shell } from '@/components/Chrome';
import { CategoryBar, Results, SearchPill } from '@/components/Browse';
import { DISTRICTS } from '@/lib/config';
import type { SearchParams } from '@/lib/listings';

export const dynamic = 'force-dynamic';
export default async function Search({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  return (
    <Shell active="Listings">
      <div className="flex justify-center px-5 py-5 border-b border-[#EBEBEB]"><SearchPill sp={sp} action="/search" /></div>
      <CategoryBar sp={sp} base="/search" />
      <form className="flex flex-wrap items-end gap-3 px-5 md:px-10 py-4 border-b border-[#EBEBEB]" action="/search">
        {sp.category && <input type="hidden" name="category" value={sp.category} />}{sp.mode && <input type="hidden" name="mode" value={sp.mode} />}{sp.q && <input type="hidden" name="q" value={sp.q} />}
        <label className="text-xs font-semibold">District<select name="district" defaultValue={sp.district || ''} className="field !min-h-[44px] !py-2 mt-1 w-44 font-normal"><option value="">Any</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></label>
        <label className="text-xs font-semibold">Min price (RWF)<input name="min" defaultValue={sp.min} inputMode="numeric" className="field !min-h-[44px] !py-2 mt-1 w-40 font-normal" /></label>
        <label className="text-xs font-semibold">Max price (RWF)<input name="max" defaultValue={sp.max} inputMode="numeric" className="field !min-h-[44px] !py-2 mt-1 w-40 font-normal" /></label>
        <label className="text-xs font-semibold">Bedrooms<select name="beds" defaultValue={sp.beds || ''} className="field !min-h-[44px] !py-2 mt-1 w-28 font-normal"><option value="">Any</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}</select></label>
        <label className="text-xs font-semibold">Sort<select name="sort" defaultValue={sp.sort || ''} className="field !min-h-[44px] !py-2 mt-1 w-44 font-normal"><option value="">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select></label>
        <label className="flex items-center gap-2 text-sm font-semibold min-h-[44px]"><input type="checkbox" name="verified" value="1" defaultChecked={sp.verified === '1'} className="w-5 h-5" />Verified only</label>
        <button className="btn btn-dark !min-h-[44px]">Apply</button>
      </form>
      <main className="max-w-[1360px] mx-auto px-5 md:px-10 pt-6"><Results sp={sp} base="/search" /></main>
    </Shell>
  );
}
