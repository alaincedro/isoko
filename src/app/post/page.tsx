import { Shell } from '@/components/Chrome';
import { requireUser } from '@/lib/session';
import PostForm from './PostForm';
export default async function Post() {
  const u = await requireUser('/post');
  return <Shell><PostForm name={u.name || ''} phone={u.phone ?? ''} /></Shell>;
}
