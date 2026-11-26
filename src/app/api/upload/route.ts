import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import sharp from 'sharp';
import { getUser } from '@/lib/session';
import { POLICY } from '@/lib/config';
import { UPLOAD_DIR } from '@/lib/uploads';

export const runtime = 'nodejs';

/**
 * Accepts large photos and stores two WebP files: the full photo (longest side
 * POLICY.photoMaxEdge) and a card thumbnail ("-sm"). EXIF rotation is applied and
 * all metadata, including GPS location, is stripped.
 */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: 'Log in first.' }, { status: 401 });
  const fd = await req.formData();
  const file = fd.get('file');
  if (!(file instanceof File)) return Response.json({ error: 'No file.' }, { status: 400 });
  const mb = Math.round(POLICY.photoMaxBytes / 1024 / 1024);
  if (file.size > POLICY.photoMaxBytes) return Response.json({ error: `Photo is larger than ${mb} MB.` }, { status: 400 });

  const input = Buffer.from(await file.arrayBuffer());
  let full: Buffer, thumb: Buffer;
  try {
    const base = sharp(input, { failOn: 'error', limitInputPixels: 100_000_000 }).rotate().toColourspace('srgb');
    const meta = await base.metadata();
    if (!meta.format || !['jpeg', 'png', 'webp', 'heif', 'avif', 'tiff', 'gif'].includes(meta.format)) throw new Error('format');
    const encode = (edge: number, quality: number) => base.clone()
      .resize(edge, edge, { fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
      .sharpen({ sigma: 0.5 }) // restores crispness lost when downscaling
      .webp({ quality, effort: 5, smartSubsample: true })
      .toBuffer();
    [full, thumb] = await Promise.all([encode(POLICY.photoMaxEdge, POLICY.photoQuality), encode(POLICY.photoThumbEdge, 78)]);
  } catch {
    return Response.json({ error: 'We could not read this photo. Use a JPG, PNG or WebP image (on iPhone, set Camera > Formats to "Most Compatible").' }, { status: 400 });
  }

  const id = randomUUID();
  const dir = UPLOAD_DIR;
  await mkdir(dir, { recursive: true }); // folder may not exist on a fresh checkout
  await Promise.all([writeFile(path.join(dir, `${id}.webp`), full), writeFile(path.join(dir, `${id}-sm.webp`), thumb)]);
  return Response.json({ url: `/api/img/${id}.webp` });
}
