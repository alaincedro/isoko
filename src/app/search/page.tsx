import { Shell } from '@/components/Chrome';
import { CategoryBar, Results, SpaceSearch, SubBar, stayLabel } from '@/components/Browse';
import { catBySlug, loadCatalog, tabCats } from '@/lib/catalog';
import { isSpace } from '@/lib/config';
import { resolveSpace, spaceInfo } from '@/lib/space';
import type { SearchParams } from '@/lib/listings';

export const dynamic = 'force-dynamic';
export default async function Search({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  await loadCatalog();
  const cat = catBySlug(sp.category);
  // The tab shown: ?space=, else the category's tab, else the last tab. Results are limited to a tab only when ?space= is set.
  const space = await resolveSpace(sp);
  const scoped = isSpace(sp.space);
  const borrowed = !!cat && scoped && cat.space !== space && tabCats(space).some((c) => c.slug === cat.slug);
  const what = sp.sub ?? (sp.q?.trim() && !cat ? `Results for “${sp.q.trim()}”` : cat ? (borrowed ? `${cat.name} by the night` : cat.name) : scoped ? (space === 'stays' ? 'Stays' : `Everything in ${spaceInfo(space).label}`) : 'Everything on IsokoX');
  const stay = space === 'stays' && scoped ? stayLabel(sp) : '';
  return (
    <Shell active="Listings" space={space} search={<SpaceSearch sp={sp} space={space} />}>
      <CategoryBar sp={sp} base="/search" space={space} />
      <main className="max-w-[1360px] mx-auto px-4 md:px-10 pt-6 pb-4">
        <h1 className="text-[26px] md:text-[30px] font-bold tracking-tight">{what}{space === 'rentbuy' && sp.mode === 'rent' ? ' to rent' : space === 'rentbuy' && sp.mode === 'sale' ? ' to buy' : ''}{sp.district ? ` in ${sp.district}` : ''}</h1>
        {stay ? <p className="text-[15px] text-mute mt-1 mb-4">{stay} · Showing places free for these dates</p> : <div className="mb-4" />}
        <SubBar sp={sp} base="/search" />
        <Results sp={sp} base="/search" sortBar />
      </main>
    </Shell>
  );
}
