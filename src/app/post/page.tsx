import { Shell } from '@/components/Chrome';
import { requireUser } from '@/lib/session';
import { clientCats, loadCatalog } from '@/lib/catalog';
import PostForm from './PostForm';
export default async function Post() {
  const u = await requireUser('/post');
  await loadCatalog();
  // Only categories where private people may post (set per category in Admin → Categories).
  return <Shell><PostForm name={u.name || ''} phone={u.phone ?? ''} cats={clientCats().filter((c) => c.allowListings && c.modes.length > 0)} /></Shell>;
}
