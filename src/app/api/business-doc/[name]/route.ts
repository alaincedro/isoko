import { readFile } from 'fs/promises';
import path from 'path';
import { getUser } from '@/lib/session';
import { UPLOAD_DIR } from '@/lib/uploads';

/** Only staff, or the user who uploaded the file (its name starts with their user id), can open a business document. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-z0-9-]+_[a-z0-9-]+\.(jpg|pdf)$/.test(name)) return new Response('Not found', { status: 404 });
  const u = await getUser();
  if (!u || (u.role !== 'STAFF' && !name.startsWith(u.id + '_'))) return new Response('Not found', { status: 404 });
  try {
    const buf = await readFile(path.join(UPLOAD_DIR, 'private', name));
    return new Response(buf, { headers: { 'Content-Type': name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch { return new Response('Not found', { status: 404 }); }
}
