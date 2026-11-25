'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { POLICY } from '@/lib/config';
import { checkPassword, hashPassword, normUsername, PASSWORD_MIN, USERNAME_HINT } from '@/lib/password';
import { createSession, destroySession } from '@/lib/session';

const GENERIC = 'That username and password do not match.';

export async function logIn(usernameRaw: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const username = normUsername(usernameRaw);
  if (!username || !password) return { ok: false, error: 'Enter your username and password.' };
  const [u] = await db.select().from(schema.users).where(eq(schema.users.username, username)).limit(1);
  if (!u) { await hashPassword(password); return { ok: false, error: GENERIC }; } // same cost either way
  if (u.lockedUntil && u.lockedUntil > new Date()) {
    const mins = Math.ceil((u.lockedUntil.getTime() - Date.now()) / 60_000);
    return { ok: false, error: `Too many tries. Try again in ${mins} minute${mins === 1 ? '' : 's'}.` };
  }
  if (!(await checkPassword(password, u.passwordHash))) {
    const failed = u.failedLogins + 1; const lock = failed >= POLICY.loginMaxAttempts;
    await db.update(schema.users).set({ failedLogins: lock ? 0 : failed, lockedUntil: lock ? new Date(Date.now() + POLICY.loginLockMinutes * 60_000) : null }).where(eq(schema.users.id, u.id));
    return { ok: false, error: lock ? `Too many tries. Try again in ${POLICY.loginLockMinutes} minutes.` : GENERIC };
  }
  if (u.suspended) return { ok: false, error: 'This account is suspended. Contact support.' };
  if (u.failedLogins || u.lockedUntil) await db.update(schema.users).set({ failedLogins: 0, lockedUntil: null }).where(eq(schema.users.id, u.id));
  await createSession(u.id);
  return { ok: true };
}

export async function signUp(input: { name: string; username: string; password: string }): Promise<{ ok: boolean; error?: string; field?: 'name' | 'username' | 'password' }> {
  const name = input.name.trim().slice(0, 80);
  if (name.length < 2) return { ok: false, field: 'name', error: 'Enter your name.' };
  const username = normUsername(input.username);
  if (!username) return { ok: false, field: 'username', error: USERNAME_HINT };
  if (input.password.length < PASSWORD_MIN) return { ok: false, field: 'password', error: `Use at least ${PASSWORD_MIN} characters.` };
  const [taken] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, username)).limit(1);
  if (taken) return { ok: false, field: 'username', error: 'That username is taken. Try another.' };
  const [u] = await db.insert(schema.users).values({ username, name, passwordHash: await hashPassword(input.password) }).returning();
  await createSession(u.id);
  return { ok: true };
}

export async function logoutAction() { await destroySession(); redirect('/'); }
export async function setLang(fd: FormData) {
  const v = fd.get('lang') === 'rw' ? 'rw' : 'en';
  (await cookies()).set('lang', v, { path: '/', maxAge: 60 * 60 * 24 * 365 });
  const { revalidatePath } = await import('next/cache');
  revalidatePath('/', 'layout');
}
