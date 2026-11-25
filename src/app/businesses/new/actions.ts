'use server';
import { redirect } from 'next/navigation';
import { db, schema } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { normPhone } from '@/lib/util';
export async function createBusiness(fd: FormData) {
  const u = await requireUser('/businesses/new');
  const name = String(fd.get('name') || '').trim().slice(0, 100); const phone = normPhone(String(fd.get('phone') || ''));
  if (name.length < 2 || !phone) redirect('/businesses/new');
  await db.insert(schema.businesses).values({ ownerId: u.id, name, sector: String(fd.get('sector') || 'Other'), district: String(fd.get('district') || 'Gasabo'), phone, about: String(fd.get('about') || '').slice(0, 500), verified: false });
  redirect('/account?tab=business');
}
