import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import * as s from '../src/db/schema';
import { applyCatalogUpdate2026 } from '../src/lib/catalog';

/** One-time data updates, each applied once per database (recorded in app_migrations). Run by boot.ts and `npm run db:update`. */
const NAME = 'catalog-2026-12-marketplace';
async function main() {
  const db = drizzle(createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN }), { schema: s });
  if ((await db.select().from(s.appMigrations).where(eq(s.appMigrations.name, NAME))).length) { console.log(`[update] ${NAME} already applied`); return; }
  await applyCatalogUpdate2026(db as never);
  await db.insert(s.appMigrations).values({ name: NAME });
  console.log(`[update] ${NAME} applied`);
}
export const updated = main().catch((e) => { console.error(e); process.exit(1); });
