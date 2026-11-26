import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { eq } from 'drizzle-orm';
import { db } from './db';

const COOKIE = 'isoko_session';
// In production a missing SESSION_SECRET would let anyone forge a login (the dev fallback is public), so refuse to run.
const key = () => {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build') throw new Error('SESSION_SECRET is not set. Add it in the hosting settings.');
  return new TextEncoder().encode(secret || 'dev-only-secret');
};

export async function createSession(userId: string) {
  const token = await new SignJWT({ uid: userId }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('30d').sign(key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30 });
}
export async function destroySession() { (await cookies()).delete(COOKIE); }

export async function getUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const u = await db.query.users.findFirst({ where: (t, { eq }) => eq(t.id, String(payload.uid)), with: { agent: true } });
    return u && !u.suspended ? u : null;
  } catch { return null; }
}
export async function requireUser(next = '/account') {
  const u = await getUser();
  if (!u) redirect('/login?next=' + encodeURIComponent(next));
  return u;
}
export async function requireStaff(roles: string[] = ['ADMIN','VERIFIER','CALLCENTRE','FINANCE']) {
  const u = await getUser();
  if (!u) redirect('/login?next=/admin');
  if (u.role !== 'STAFF' || !u.staffRole || (u.staffRole !== 'ADMIN' && !roles.includes(u.staffRole))) redirect('/');
  return u;
}
/** Buying, selling, bidding and booking are for customers only: staff accounts are sent back to the admin console. */
export async function requireCustomer(next = '/account') {
  const u = await requireUser(next);
  if (u.role === 'STAFF') redirect('/admin');
  return u;
}
