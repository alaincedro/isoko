'use server';
import { createHash, randomInt } from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, count, desc, eq, gt, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { POLICY } from '@/lib/config';
import { normPhone } from '@/lib/util';
import { sendSms } from '@/lib/sms';
import { createSession, destroySession } from '@/lib/session';

const hash = (code: string) => createHash('sha256').update(code + (process.env.SESSION_SECRET || '')).digest('hex');
const devMode = () => (process.env.SMS_PROVIDER || 'console') === 'console';

export async function sendCode(phoneRaw: string): Promise<{ ok: boolean; error?: string; dev?: string }> {
  const phone = normPhone(phoneRaw);
  if (!phone) return { ok: false, error: 'Enter a valid Rwandan mobile number, e.g. 078 123 4567.' };
  const [{ n: recent }] = await db.select({ n: count() }).from(schema.otpCodes).where(and(eq(schema.otpCodes.phone, phone), gt(schema.otpCodes.createdAt, new Date(Date.now() - 3600_000))));
  if (recent >= POLICY.otpMaxPerHour) return { ok: false, error: 'Too many codes requested. Try again in an hour.' };
  const code = devMode() ? '123456' : String(randomInt(100000, 999999));
  await db.insert(schema.otpCodes).values({ phone, codeHash: hash(code), expiresAt: new Date(Date.now() + POLICY.otpTtlMinutes * 60_000) });
  await sendSms(phone, `Your Isoko code is ${code}. It expires in ${POLICY.otpTtlMinutes} minutes.`);
  return { ok: true, dev: devMode() ? 'Dev mode: use code 123456' : undefined };
}

export async function verifyCode(phoneRaw: string, code: string, name?: string): Promise<{ ok: boolean; error?: string; isNew?: boolean }> {
  const phone = normPhone(phoneRaw);
  if (!phone) return { ok: false, error: 'Invalid phone number.' };
  const [otp] = await db.select().from(schema.otpCodes).where(and(eq(schema.otpCodes.phone, phone), isNull(schema.otpCodes.usedAt), gt(schema.otpCodes.expiresAt, new Date()))).orderBy(desc(schema.otpCodes.createdAt)).limit(1);
  if (!otp) return { ok: false, error: 'Code expired. Request a new one.' };
  if (otp.attempts >= POLICY.otpMaxAttempts) return { ok: false, error: 'Too many attempts. Request a new code.' };
  await db.update(schema.otpCodes).set({ attempts: otp.attempts + 1 }).where(eq(schema.otpCodes.id, otp.id));
  if (otp.codeHash !== hash(code.trim())) return { ok: false, error: 'That code is not right.' };
  await db.update(schema.otpCodes).set({ usedAt: new Date() }).where(eq(schema.otpCodes.id, otp.id));
  const [existing] = await db.select().from(schema.users).where(eq(schema.users.phone, phone)).limit(1);
  if (existing?.suspended) return { ok: false, error: 'This account is suspended. Contact support.' };
  const user = existing ?? (await db.insert(schema.users).values({ phone, name: name?.trim() || null }).returning())[0];
  if (existing && !existing.name && name?.trim()) await db.update(schema.users).set({ name: name.trim() }).where(eq(schema.users.id, user.id));
  await createSession(user.id);
  return { ok: true, isNew: !existing };
}

export async function logoutAction() { await destroySession(); redirect('/'); }
export async function setLang(fd: FormData) {
  const v = fd.get('lang') === 'rw' ? 'rw' : 'en';
  (await cookies()).set('lang', v, { path: '/', maxAge: 60 * 60 * 24 * 365 });
  const { revalidatePath } = await import('next/cache');
  revalidatePath('/', 'layout');
}
