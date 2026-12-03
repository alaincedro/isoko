import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { db, schema } from '@/lib/db';
import { requireCustomer } from '@/lib/session';
import { deleteSearch } from '../search/actions';

export const dynamic = 'force-dynamic';
export default async function SavedSearches() {
  const u = await requireCustomer('/searches');
  const rows = await db.select().from(schema.savedSearches).where(eq(schema.savedSearches.userId, u.id)).orderBy(desc(schema.savedSearches.createdAt));
  return (
    <Shell>
      <main className="max-w-[760px] mx-auto px-4 md:px-10 pt-8 md:pt-12">
        <h1 className="page-title">Saved searches</h1>
        <p className="text-body text-mute mt-1 mb-6">Your searches, one tap away. Save one from any results page with “Save this search”.</p>
        {rows.length === 0 ? (
          <div className="rounded-2xl bg-surface-muted p-8 flex flex-col items-start gap-3"><Icon name="bell" size={28} className="text-primary-deep" /><div className="font-semibold text-subhead">No saved searches yet</div><p className="text-body text-mute">Search for a home, plot, car or product, then tap “Save this search” above the results.</p><Link href="/search" className="btn btn-primary mt-1">Start searching</Link></div>
        ) : (
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-3">
                <Link href={`/search?${r.query}`} className="flex-1 min-w-0 flex items-center gap-3 no-underline min-h-[48px] group">
                  <span className="w-10 h-10 rounded-xl bg-surface-muted grid place-items-center text-primary-deep shrink-0"><Icon name="search" size={18} sw={2} /></span>
                  <span className="min-w-0"><span className="block font-semibold truncate group-hover:underline">{r.label}</span><span className="block text-sm text-mute">Saved {r.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></span>
                </Link>
                <form action={deleteSearch}><input type="hidden" name="id" value={r.id} /><button className="text-sm font-medium text-mute hover:text-ink underline min-h-[44px] px-2">Remove</button></form>
              </li>))}
          </ul>)}
      </main>
    </Shell>
  );
}
