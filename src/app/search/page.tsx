import { Shell } from '@/components/Chrome';
import { CategoryBar, Results, SpaceSearch, SubBar, stayLabel } from '@/components/Browse';
import { catBySlug, loadCatalog, tabCats } from '@/lib/catalog';
import { destBy, isHowGet, isSpace } from '@/lib/config';
import { howFilterLabel } from '@/lib/how';
import { doorOf } from '@/lib/space';
import { redirect } from 'next/navigation';
import type { SearchParams } from '@/lib/listings';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getUser } from '@/lib/session';
import { Icon } from '@/components/Icon';
import Link from 'next/link';
import { saveSearch } from './actions';

export const dynamic = 'force-dynamic';
export default async function Search({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  await loadCatalog();
  const cat = catBySlug(sp.category);
  // Every search is in one door. Without ?space= the door comes from the category, else the intent (dates, guests, a
  // destination or stay words → Stays; the rest → Market), and the URL is rewritten so it can be shared and remembered.
  // A store's own search box (?store=) searches that store across both doors.
  // Quick finders send empty fields and the vehicle model on its own; tidy them into one clean, shareable URL.
  const raw = sp as Record<string, unknown>;
  const model = typeof raw.model === 'string' ? raw.model.trim() : '';
  const messy = 'model' in raw || Object.values(raw).some((v) => v === '' || Array.isArray(v));
  if ((!isSpace(sp.space) && !sp.store) || messy) {
    const p = new URLSearchParams(Object.entries(raw).filter(([k, v]) => typeof v === 'string' && v.trim() && k !== 'model') as [string, string][]);
    if (model) p.set('q', [p.get('q'), model].filter(Boolean).join(' '));
    if (!isSpace(sp.space) && !sp.store) p.set('space', doorOf({ ...sp, q: p.get('q') ?? undefined }));
    redirect('/search?' + p.toString());
  }
  const space = doorOf(sp);
  const scoped = isSpace(sp.space);
  const borrowed = !!cat && scoped && cat.space !== space && tabCats(space).some((c) => c.slug === cat.slug);
  const dest = destBy(sp.dest);
  const what = sp.sub ?? (sp.tag === 'deals' && !cat && !sp.q ? 'Deals' : (sp.get === 'auction' || sp.format === 'auction') && !cat && !sp.q ? 'Live auctions' : isHowGet(sp.get) && !cat && !sp.q ? howFilterLabel(sp.get) : sp.q?.trim() && !cat ? `Results for “${sp.q.trim()}”` : cat ? (borrowed ? `${cat.name} by the night` : cat.name) : !scoped ? 'Everything in this store' : space === 'stays' ? 'Stays' : 'Everything in Market');
  const stay = space === 'stays' && scoped ? stayLabel(sp) : '';
  // Saved searches (Zillow, eBay): the query string without paging is the search.
  const query = new URLSearchParams(Object.entries(sp).filter(([k, v]) => typeof v === 'string' && v && k !== 'page') as [string, string][]).toString();
  const user = await getUser();
  const saved = !!(user && query && (await db.select({ id: schema.savedSearches.id }).from(schema.savedSearches).where(and(eq(schema.savedSearches.userId, user.id), eq(schema.savedSearches.query, query))).limit(1)).length);
  const title = `${what}${space === 'market' && sp.mode === 'rent' ? ' to rent' : space === 'market' && sp.mode === 'sale' ? ' to buy' : ''}${sp.district ? ` in ${sp.district}` : dest ? ` in ${dest.label}` : ''}`;
  return (
    <Shell active="Listings" space={scoped ? space : undefined} query={sp}>
      <main>
      <CategoryBar sp={sp} base="/search" space={space} />
      <div className="max-w-[1440px] mx-auto px-4 md:px-10 pt-6 pb-4">
        {space === 'stays' && scoped && <div className="mb-6 [&>*]:mx-0"><SpaceSearch sp={sp} space="stays" /></div>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="page-title">{title}</h1>
          {query && user?.role !== 'STAFF' && (saved
            ? <Link href="/searches" className="btn btn-soft !min-h-[40px] !px-4 text-sm"><Icon name="check" size={16} sw={2.4} />Search saved</Link>
            : <form action={saveSearch}><input type="hidden" name="query" value={query} /><input type="hidden" name="label" value={title} /><button className="btn btn-outline !min-h-[40px] !px-4 text-sm"><Icon name="bell" size={16} sw={2} />Save this search</button></form>)}
        </div>
        {stay ? <p className="text-body text-mute mt-1 mb-4">{stay} · Showing places free for these dates</p> : <div className="mb-4" />}
        <SubBar sp={sp} base="/search" />
        <Results sp={sp} base="/search" sortBar />
      </div></main>
    </Shell>
  );
}
