import { createClient } from '@libsql/client';
import { hashPassword } from '../src/lib/password';

/**
 * Production start-up (isokox.crt.rw), run by `npm run vercel-build` after the tables are updated:
 *  1. Seed the demo data only when the database is empty, so redeploys keep what testers did (DEMO_RESEED=1 wipes and reseeds).
 *  2. Apply one-time data updates not yet applied (prisma/catalog-update.ts).
 *  3. STAFF_PASSWORD: give every staff account (admin, verifier, callcentre, finance) this password instead of the shared
 *     demo password, so a tester who knows `isoko-dev-2026` can't open the admin console. Applied on every deploy.
 */
(async () => {
  const c = createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN });
  const n = Number((await c.execute('select count(*) as n from users')).rows[0]?.n ?? 0);
  if (n === 0 || process.env.DEMO_RESEED === '1') {
    console.log('[boot] seeding demo data');
    c.close();
    await (await import('./seed')).seeded;
  } else { console.log(`[boot] database has ${n} users, keeping it`); c.close(); }

  await (await import('./catalog-update')).updated; // one-time data updates (new categories…)

  const staffPw = (process.env.STAFF_PASSWORD || '').trim();
  if (staffPw) {
    if (staffPw.length < 12) { console.error('[boot] STAFF_PASSWORD must be at least 12 characters; staff passwords were not changed.'); process.exit(1); }
    const db = createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN });
    const r = await db.execute({ sql: "update users set password_hash = ?, failed_logins = 0, locked_until = null where role = 'STAFF'", args: [await hashPassword(staffPw)] });
    console.log(`[boot] staff password set for ${r.rowsAffected} staff account(s)`);
    db.close();
  } else console.log('[boot] STAFF_PASSWORD not set: staff accounts keep the demo password');
})();
