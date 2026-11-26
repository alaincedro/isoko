import path from 'path';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { eq } from 'drizzle-orm';
import { db, schema } from './db';

/**
 * Where photos and private business documents are stored.
 *  - FILE_STORE=db: in the database (`files` table). For free hosting with no lasting disk (Vercel + Turso).
 *  - otherwise: on disk under UPLOAD_DIR (default ./uploads), e.g. a server with a persistent disk.
 * `area` keeps public photos and private documents apart ("public" | "private").
 */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
const inDb = () => process.env.FILE_STORE === 'db';
const diskPath = (area: 'public' | 'private', name: string) => (area === 'private' ? path.join(UPLOAD_DIR, 'private', name) : path.join(UPLOAD_DIR, name));

export async function saveFile(area: 'public' | 'private', name: string, data: Buffer, type: string) {
  if (inDb()) { await db.insert(schema.files).values({ name: `${area}/${name}`, type, data }).onConflictDoNothing(); return; }
  const p = diskPath(area, name);
  await mkdir(path.dirname(p), { recursive: true });
  await writeFile(p, data);
}
export async function loadFile(area: 'public' | 'private', name: string): Promise<Buffer | null> {
  if (inDb()) {
    const [f] = await db.select({ data: schema.files.data }).from(schema.files).where(eq(schema.files.name, `${area}/${name}`)).limit(1);
    if (f) return Buffer.from(f.data as Uint8Array);
  }
  try { return await readFile(diskPath(area, name)); } catch { return null; }
}
