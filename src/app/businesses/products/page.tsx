import { redirect } from 'next/navigation';
import { LEGACY_SECTOR } from '@/lib/catalog';

/** Old product catalogue address: products now live in the one site-wide search. */
export default async function Products({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = new URLSearchParams({ seller: 'business' });
  const category = sp.sector ? (sp.cat === 'Plots' ? 'land' : LEGACY_SECTOR[sp.sector] ?? sp.sector) : undefined;
  if (category) q.set('category', category);
  if (sp.cat) q.set('sub', sp.cat);
  for (const k of ['q', 'min', 'max', 'condition', 'stock', 'district'] as const) if (sp[k]) q.set(k, sp[k]!);
  redirect('/search?' + q.toString());
}
