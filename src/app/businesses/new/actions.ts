'use server';
import { redirect } from 'next/navigation';
import { and, eq, ne } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireCustomer } from '@/lib/session';
import { normPhone, parseJson } from '@/lib/util';
import { BUSINESS_TYPES, DISTRICTS } from '@/lib/config';
import { catBySlug, loadCatalog } from '@/lib/catalog';
import { myBusiness, uniqueSlug, type BizDoc } from '@/lib/business';

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) || '').trim().slice(0, max);

/** New application, or resubmission after staff asked for more information. Always goes back to review. */
export async function applyBusiness(fd: FormData) {
  const u = await requireCustomer('/businesses/new');
  const existing = await myBusiness(u.id);
  if (existing && !['NEEDS_INFO', 'REJECTED'].includes(existing.status)) redirect('/account?tab=business');
  const fail = (e: string): never => redirect('/businesses/new?error=' + e);

  const name = str(fd, 'name', 100), legalName = str(fd, 'legalName', 150);
  const tin = str(fd, 'tin', 20).replace(/\D/g, '');
  const phone = normPhone(str(fd, 'phone', 30));
  const sector = str(fd, 'sector'), district = str(fd, 'district'), businessType = str(fd, 'businessType');
  const docs = parseJson<BizDoc[]>(String(fd.get('documents') || '[]'), []).filter((d) => /^[a-z0-9-]+_[a-z0-9-]+\.(jpg|pdf)$/.test(d.name) && d.name.startsWith(u.id + '_')).slice(0, 4);
  if (name.length < 2 || legalName.length < 2) fail('name');
  if (!/^\d{9}$/.test(tin)) fail('tin');
  if (!phone) return fail('phone');
  await loadCatalog();
  if (!catBySlug(sector)?.active || !(DISTRICTS as readonly string[]).includes(district) || !BUSINESS_TYPES.some((t) => t.key === businessType)) fail('fields');
  if (!docs.some((d) => d.label.startsWith('Registration'))) fail('certificate');
  if (fd.get('authorised') !== 'on') fail('authorised');
  const B = schema.businesses;
  const [dupe] = await db.select({ id: B.id }).from(B).where(and(eq(B.tin, tin), ne(B.status, 'REJECTED'), existing ? ne(B.id, existing.id) : undefined)).limit(1);
  if (dupe) fail('tin-taken');

  const values = {
    name, legalName, tin, phone: phone!, sector, district, businessType,
    address: str(fd, 'address'), about: str(fd, 'about', 1000), applicantRole: str(fd, 'applicantRole', 60) || 'Owner',
    documents: JSON.stringify(docs), status: 'PENDING', verified: false, reviewNote: null, updatedAt: new Date(),
  };
  if (existing) await db.update(B).set({ ...values, slug: await uniqueSlug(name, existing.id) }).where(eq(B.id, existing.id));
  else await db.insert(B).values({ ...values, ownerId: u.id, slug: await uniqueSlug(name) });
  redirect('/account?tab=business&applied=1');
}
