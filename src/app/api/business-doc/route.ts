import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import sharp from 'sharp';
import { getUser } from '@/lib/session';
import { UPLOAD_DIR } from '@/lib/uploads';

export const runtime = 'nodejs';
const MAX = 15 * 1024 * 1024;

/**
 * Proof-of-business uploads (registration certificate, licence). Stored outside the public
 * image folder; only the applicant and staff can open them via GET /api/business-doc/[name].
 * Photos are re-encoded (keeps text readable, strips GPS); PDFs are stored as they are.
 */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: 'Log in first.' }, { status: 401 });
  const file = (await req.formData()).get('file');
  if (!(file instanceof File)) return Response.json({ error: 'No file.' }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: 'File is larger than 15 MB.' }, { status: 400 });
  const buf = Buffer.from(await file.arrayBuffer());
  const id = `${user.id}_${randomUUID()}`; // owner id prefix = who may open it
  let name: string, out: Buffer;
  if (buf.subarray(0, 5).toString() === '%PDF-') { name = `${id}.pdf`; out = buf; }
  else {
    try { out = await sharp(buf, { limitInputPixels: 100_000_000 }).rotate().resize(2400, 2400, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88, mozjpeg: true }).toBuffer(); }
    catch { return Response.json({ error: 'Upload a PDF or a clear photo (JPG, PNG, WebP).' }, { status: 400 }); }
    name = `${id}.jpg`;
  }
  const dir = path.join(UPLOAD_DIR, 'private');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), out);
  return Response.json({ name });
}
