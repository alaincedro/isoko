'use server';
import { createHash, randomInt } from 'crypto';
import { redirect } from 'next/navigation';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { sendSms } from '@/lib/sms';
import { PASSWORD_MIN, hashPassword, normUsername } from '@/lib/password';

/**
 * Self-service password reset by a 6-digit code sent to the account's phone. Same answer whether or not the account
 * exists or has a phone (no account discovery). Codes: 15 minutes, 5 tries, at most 3 per hour per account.
 */
const R = schema.passwordResets;
const MINUTES = 15, TRIES = 5, PER_HOUR = 3;
const hash = (code: string, userId: string) => createHash('sha256').update(`${userId}:${code}:${process.env.SESSION_SECRET || 'dev'}`).digest('hex');
const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? '').trim().slice(0, max);

export async function requestResetAction(fd: FormData) {
  const username = normUsername(str(fd, 'username', 40));
  const [u] = username ? await db.select({ id: schema.users.id, phone: schema.users.phone }).from(schema.users).where(eq(schema.users.username, username)).limit(1) : [];
  if (u?.phone) {
    const recent = await db.select({ id: R.id }).from(R).where(and(eq(R.userId, u.id), gt(R.createdAt, new Date(Date.now() - 3.6e6))));
    if (recent.length < PER_HOUR) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      await db.insert(R).values({ userId: u.id, codeHash: hash(code, u.id), expiresAt: new Date(Date.now() + MINUTES * 60_000) });
      await sendSms(u.phone, `IsokoX: your password reset code is ${code}. It works for ${MINUTES} minutes. Never share it.`).catch(() => {});
    }
  }
  redirect(`/login/reset?step=code&u=${encodeURIComponent(username ?? '')}`);
}

export async function confirmResetAction(fd: FormData) {
  const username = normUsername(str(fd, 'username', 40));
  const code = str(fd, 'code', 10).replace(/\D/g, ''), pw = String(fd.get('password') ?? '');
  const back = (e: string) => redirect(`/login/reset?step=code&u=${encodeURIComponent(username ?? '')}&error=${e}`);
  if (pw.length < PASSWORD_MIN) back('short');
  const [u] = username ? await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, username)).limit(1) : [];
  const [r] = u ? await db.select().from(R).where(and(eq(R.userId, u.id), isNull(R.usedAt), gt(R.expiresAt, new Date()))).orderBy(desc(R.createdAt)).limit(1) : [];
  if (!u || !r || r.attempts >= TRIES) back('code');
  if (r!.codeHash !== hash(code, u!.id)) { await db.update(R).set({ attempts: r!.attempts + 1 }).where(eq(R.id, r!.id)); back('code'); }
  await db.update(R).set({ usedAt: new Date() }).where(eq(R.id, r!.id));
  await db.update(schema.users).set({ passwordHash: await hashPassword(pw), failedLogins: 0, lockedUntil: null }).where(eq(schema.users.id, u!.id));
  redirect('/login?reset=1');
}
