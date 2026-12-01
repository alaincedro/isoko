import { createClient } from '@libsql/client';

/**
 * Production start-up (isokox.crt.rw): seed the demo data only when the database is empty, so restarts and
 * redeploys keep what testers did. Run after `drizzle-kit push`. Set DEMO_RESEED=1 to wipe and reseed.
 */
(async () => {
  const c = createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN });
  const n = Number((await c.execute('select count(*) as n from users')).rows[0]?.n ?? 0);
  c.close();
  if (n > 0 && process.env.DEMO_RESEED !== '1') { console.log(`[boot] database has ${n} users, keeping it`); return; }
  console.log('[boot] seeding demo data');
  await import('./seed');
})();
