'use server';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/lib/db';
import { getUser } from '@/lib/session';
import { intOrNull, newReqRef, normPhone } from '@/lib/util';

const Schema = z.object({ name: z.string().trim().min(2, 'Enter your name').max(80), phone: z.string(), mode: z.enum(['buy', 'rent']), category: z.string().min(1), district: z.string().optional(), description: z.string().max(1000).optional() });

export async function createRequest(_: { error?: string } | undefined, fd: FormData): Promise<{ error?: string }> {
  const parsed = Schema.safeParse({ name: fd.get('name'), phone: fd.get('phone'), mode: fd.get('mode'), category: fd.get('category'), district: String(fd.get('district') || ''), description: String(fd.get('description') || '') });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const phone = normPhone(parsed.data.phone);
  if (!phone) return { error: 'Enter a valid Rwandan mobile number so we can call you back.' };
  const u = await getUser();
  if (u?.role === 'STAFF') return { error: 'Staff accounts can’t send requests. Log in with a customer account.' };
  const code = String(fd.get('agent') || '').trim().toUpperCase();
  const [agent] = code ? await db.select().from(schema.agents).where(eq(schema.agents.code, code)).limit(1) : [];
  const valid = agent && agent.status === 'APPROVED' && agent.userId !== u?.id;
  const ref = newReqRef();
  const [r] = await db.insert(schema.requests).values({
    ref, userId: u?.id ?? null, name: parsed.data.name, phone, mode: parsed.data.mode, category: parsed.data.category, district: parsed.data.district || null,
    budgetMin: intOrNull(fd.get('min')), budgetMax: intOrNull(fd.get('max')), description: parsed.data.description || '', source: valid ? 'agent' : 'website', agentCode: valid ? code : null,
  }).returning();
  await db.insert(schema.requestEvents).values({ requestId: r.id, status: 'NEW', note: 'Request received' });
  redirect(`/request/thanks?ref=${ref}`);
}
