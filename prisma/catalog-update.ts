import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import * as s from '../src/db/schema';
import { applyCatalogUpdate2026, applyTwoDoors } from '../src/lib/catalog';

/** One-time data updates, each applied once per database (recorded in app_migrations). Run by boot.ts and `npm run db:update`. */
const UPDATES: [string, (db: never) => Promise<void>][] = [
  ['catalog-2026-12-marketplace', applyCatalogUpdate2026 as never],
  ['spaces-2026-12-two-doors', applyTwoDoors as never], // Rent & buy + Shop → Market
];
async function main() {
  const db = drizzle(createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN }), { schema: s });
  for (const [name, run] of UPDATES) {
    if ((await db.select().from(s.appMigrations).where(eq(s.appMigrations.name, name))).length) { console.log(`[update] ${name} already applied`); continue; }
    await run(db as never);
    await db.insert(s.appMigrations).values({ name });
    console.log(`[update] ${name} applied`);
  }
}
export const updated = main().catch((e) => { console.error(e); process.exit(1); });
