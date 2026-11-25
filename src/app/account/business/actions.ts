'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, count, eq, ne } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { myBusiness, productAllowance } from '@/lib/business';
import { MAX_GUESTS, MAX_MIN_NIGHTS, POLICY, PRODUCT_UNITS, isCancelPolicy } from '@/lib/config';
import { isNightlyStay } from '@/lib/stays';
import { catBySlug, loadCatalog } from '@/lib/catalog';
import { intOrNull, newProductRef, normPhone, parseJson } from '@/lib/util';

const P = schema.products, B = schema.businesses;
const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) || '').trim().slice(0, max);
const ownImage = (u: unknown): u is string => typeof u === 'string' && /^\/api\/img\/[a-z0-9-]+\.(webp|jpg|png)$/.test(u);
const MAX_FEATURED = 6;

async function approvedBusiness(next: string) {
  const u = await requireUser(next);
  const b = await myBusiness(u.id);
  if (!b || b.status !== 'APPROVED') redirect('/account?tab=business');
  return b;
}
const refresh = (slug: string) => { revalidatePath(`/b/${slug}`); revalidatePath('/businesses'); revalidatePath('/search'); };

/** Storefront details. Name, sector and TIN were verified, so changing them goes through support. */
export async function updateBusinessProfile(fd: FormData) {
  const b = await approvedBusiness('/account/business/edit');
  const phone = normPhone(str(fd, 'phone', 30));
  if (!phone) redirect('/account/business/edit?error=phone');
  const logo = str(fd, 'logoUrl', 120), cover = str(fd, 'coverUrl', 120);
  await db.update(B).set({ ...(['split', 'host_only'].includes(str(fd, 'stayFeeModel')) ? { stayFeeModel: str(fd, 'stayFeeModel') } : {}), about: str(fd, 'about', 1000), hours: str(fd, 'hours', 120), address: str(fd, 'address'), phone, logoUrl: ownImage(logo) ? logo : null, coverUrl: ownImage(cover) ? cover : null, updatedAt: new Date() }).where(eq(B.id, b.id));
  refresh(b.slug); redirect('/account?tab=business&saved=1');
}

export async function saveProduct(fd: FormData) {
  const ref = str(fd, 'ref', 20);
  const b = await approvedBusiness(ref ? `/account/business/products/${ref}` : '/account/business/products/new');
  const back = (e: string): never => redirect(`/account/business/products/${ref || 'new'}?error=${e}`);
  const [existing] = ref ? await db.select().from(P).where(and(eq(P.ref, ref), eq(P.businessId, b.id))).limit(1) : [];
  if (ref && !existing) redirect('/account?tab=products');
  if (existing?.status === 'REMOVED') back('removed');

  const title = str(fd, 'title', 120);
  // "<category slug>|<sub-category name>": a business can list in any active category (Admin → Categories).
  await loadCatalog();
  const [sector, category] = str(fd, 'category').split('|');
  const cat = catBySlug(sector);
  if (title.length < 3) back('title');
  if (!cat?.active || !cat.subs.some((s) => s.active && s.name === category)) back('category');
  const onRequest = fd.get('onRequest') === 'on';
  const price = onRequest ? null : intOrNull(fd.get('price'));
  if (!onRequest && (price == null || price <= 0)) back('price');
  const unit = PRODUCT_UNITS.some((x) => x.key === str(fd, 'priceUnit')) ? str(fd, 'priceUnit') : 'once';
  const stock = ['in_stock', 'made_to_order', 'out_of_stock'].includes(str(fd, 'stock')) ? str(fd, 'stock') : 'in_stock';
  const condition = cat!.condition && ['new', 'used', 'refurbished'].includes(str(fd, 'condition')) ? str(fd, 'condition') : null;
  const photos = parseJson<unknown[]>(String(fd.get('photos') || '[]'), []).filter(ownImage).slice(0, POLICY.productMaxPhotos);
  // "Label: value" per line, like a spec sheet.
  const specs = str(fd, 'specs', 2000).split('\n').map((l) => l.split(/:(.*)/s).map((x) => x.trim())).filter(([k, v]) => k && v).slice(0, 15).map(([k, v]) => [k.slice(0, 40), v.slice(0, 120)]);
  const minOrder = intOrNull(fd.get('minOrder'));
  let featured = b.plan === 'pro' && fd.get('featured') === 'on';
  if (featured && !existing?.featured) {
    const [{ n }] = await db.select({ n: count() }).from(P).where(and(eq(P.businessId, b.id), eq(P.featured, true), eq(P.status, 'LIVE')));
    if (n >= MAX_FEATURED) featured = false;
  }
    const stay = isNightlyStay(sector, unit); // stay fields only for a Stays item priced per night or day
  const guests = intOrNull(fd.get('maxGuests')), minN = intOrNull(fd.get('minNights'));
  const policy = stay && isCancelPolicy(str(fd, 'cancelPolicy')) ? str(fd, 'cancelPolicy') : null;
  const values = { cancelPolicy: policy, maxGuests: stay && guests ? Math.min(guests, MAX_GUESTS) : null, minNights: stay && minN ? Math.min(Math.max(minN, 1), MAX_MIN_NIGHTS) : null, sector, category, title, description: str(fd, 'description', 3000), brand: str(fd, 'brand', 60) || null, price, priceUnit: unit, minOrder: minOrder && minOrder > 1 ? minOrder : null, stock, condition, specs: JSON.stringify(specs), photos: JSON.stringify(photos), featured, updatedAt: new Date() };

  if (existing) await db.update(P).set(values).where(eq(P.id, existing.id));
  else {
    if (!(await productAllowance(b)).canAdd) back('limit');
    let newRef = newProductRef();
    while ((await db.select({ id: P.id }).from(P).where(eq(P.ref, newRef)).limit(1)).length) newRef = newProductRef();
    await db.insert(P).values({ ...values, ref: newRef, businessId: b.id, status: 'LIVE' });
  }
  refresh(b.slug); redirect('/account?tab=products&saved=1');
}

/** Hide / show / delete one of my products. Products removed by staff stay removed. */
export async function setProductStatus(fd: FormData) {
  const b = await approvedBusiness('/account?tab=business');
  const [p] = await db.select().from(P).where(and(eq(P.ref, str(fd, 'ref', 20)), eq(P.businessId, b.id), ne(P.status, 'REMOVED'))).limit(1);
  const action = str(fd, 'action');
  if (p) {
    if (action === 'delete') await db.delete(P).where(eq(P.id, p.id));
    else if (action === 'hide') await db.update(P).set({ status: 'HIDDEN', featured: false }).where(eq(P.id, p.id));
    else if (action === 'show') {
      if (!(await productAllowance(b)).canAdd) redirect('/account?tab=products&error=limit');
      await db.update(P).set({ status: 'LIVE' }).where(eq(P.id, p.id));
    }
  }
  refresh(b.slug); redirect('/account?tab=products');
}
