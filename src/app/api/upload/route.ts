import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { getUser } from '@/lib/session';
import { POLICY } from '@/lib/config';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: 'Log in first.' }, { status: 401 });
  const fd = await req.formData();
  const file = fd.get('file');
  if (!(file instanceof File)) return Response.json({ error: 'No file.' }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: 'Use a JPG, PNG or WebP image.' }, { status: 400 });
  if (file.size > POLICY.photoMaxBytes) return Response.json({ error: 'Photo is larger than 5 MB.' }, { status: 400 });
  const name = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), 'uploads');
  await mkdir(dir, { recursive: true }); // folder may not exist on a fresh checkout
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ url: `/api/img/${name}` });
}
