import { eq } from 'drizzle-orm';
import { db, schema } from './db';
export async function getFavIds(userId?: string | null): Promise<Set<string>> {
  if (!userId) return new Set();
  // Listing and product ids are both UUIDs, so one set holds both kinds.
  const [rows, prods] = await Promise.all([
    db.select({ id: schema.favorites.listingId }).from(schema.favorites).where(eq(schema.favorites.userId, userId)),
    db.select({ id: schema.productFavorites.productId }).from(schema.productFavorites).where(eq(schema.productFavorites.userId, userId)),
  ]);
  return new Set([...rows, ...prods].map((r) => r.id));
}
