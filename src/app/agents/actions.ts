'use server';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { randomInt } from 'crypto';
import { db, schema } from '@/lib/db';
import { requireCustomer } from '@/lib/session';

export async function applyAgent(fd: FormData) {
  const u = await requireCustomer('/agents');
  const [ex] = await db.select().from(schema.agents).where(eq(schema.agents.userId, u.id)).limit(1);
  if (!ex) {
    const name = String(fd.get('name') || '').trim();
    if (name && !u.name) await db.update(schema.users).set({ name }).where(eq(schema.users.id, u.id));
    let code = '';
    for (let i = 0; i < 5; i++) { code = 'AG-' + randomInt(1000, 9999); const [t] = await db.select().from(schema.agents).where(eq(schema.agents.code, code)).limit(1); if (!t) break; }
    await db.insert(schema.agents).values({ userId: u.id, code, district: String(fd.get('district') || '') || null, status: 'PENDING' });
  }
  redirect('/agent');
}
