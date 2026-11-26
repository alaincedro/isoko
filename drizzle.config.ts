import { defineConfig } from 'drizzle-kit';
// Local SQLite file by default; a Turso database (libsql://…) with DATABASE_AUTH_TOKEN in production (Vercel).
const url = process.env.DATABASE_URL || 'file:./dev.db';
export default url.startsWith('libsql://')
  ? defineConfig({ dialect: 'turso', schema: './src/db/schema.ts', out: './drizzle', dbCredentials: { url, authToken: process.env.DATABASE_AUTH_TOKEN } })
  : defineConfig({ dialect: 'sqlite', schema: './src/db/schema.ts', out: './drizzle', dbCredentials: { url } });
