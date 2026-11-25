import { eq } from 'drizzle-orm';
import { db, schema } from './db';
export async function getFavIds(userId?: string | null): Promise<Set<string>> {
  if (!userId) return new Set();
  const rows = await db.select({ id: schema.favorites.listingId }).from(schema.favorites).where(eq(schema.favorites.userId, userId));
  return new Set(rows.map((r) => r.id));
}
