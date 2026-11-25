import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from '@/db/schema';

// SQLite file by default. For production use Turso (set DATABASE_URL=libsql://... and DATABASE_AUTH_TOKEN) or port the schema to Postgres.
const g = globalThis as unknown as { __client?: ReturnType<typeof createClient> };
const client = g.__client ?? createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN });
if (process.env.NODE_ENV !== 'production') g.__client = client;
export const db = drizzle(client, { schema });
export { schema };
