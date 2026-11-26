import { loadFile } from '@/lib/uploads';

/** Serves uploaded photos. `?s=sm` returns the card thumbnail when one exists, else the original. */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-z0-9-]+\.(jpg|png|webp)$/.test(name)) return new Response('Not found', { status: 404 });
  const small = new URL(req.url).searchParams.get('s') === 'sm' ? name.replace(/\.(\w+)$/, '-sm.$1') : null;
  const type = name.endsWith('.png') ? 'image/png' : name.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  const headers = { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable' };
  for (const n of small ? [small, name] : [name]) {
    const buf = await loadFile('public', n);
    if (buf) return new Response(new Uint8Array(buf), { headers });
  }
  return new Response('Not found', { status: 404 });
}
