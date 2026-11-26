import { createClient } from '@libsql/client';

/**
 * First build step on Vercel: prove the database is reachable before creating tables, and say clearly why not.
 * Prints the database host and the error, never the token.
 */
(async () => {
  const url = (process.env.DATABASE_URL || '').trim();
  const token = (process.env.DATABASE_AUTH_TOKEN || '').trim();
  if (!url) { console.error('[dbcheck] DATABASE_URL is empty.'); process.exit(1); }
  if (url.startsWith('libsql://') && !token) { console.error('[dbcheck] DATABASE_AUTH_TOKEN is empty.'); process.exit(1); }
  if (token !== (process.env.DATABASE_AUTH_TOKEN || '')) console.warn('[dbcheck] DATABASE_AUTH_TOKEN has spaces or line breaks around it; remove them in the hosting settings.');
  try {
    const c = createClient({ url, authToken: token || undefined });
    await c.execute('select 1');
    await c.execute('create table if not exists __dbcheck (id integer)'); await c.execute('drop table __dbcheck'); // write access
    console.log(`[dbcheck] connected to ${url.replace(/^libsql:\/\//, '')} with read and write access`);
    c.close();
  } catch (e) {
    console.error(`[dbcheck] cannot use ${url.replace(/^libsql:\/\//, '')}: ${(e as Error).message}`);
    process.exit(1);
  }
})();
