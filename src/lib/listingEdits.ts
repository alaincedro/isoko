import { eq } from 'drizzle-orm';
import { db, schema } from './db';
import { isCancelPolicy, DISTRICTS, MAX_GUESTS, MAX_MIN_NIGHTS, NIGHTLY_LISTING_CATS, NIGHTLY_UNITS, POLICY } from './config';
import { catBySlug } from './catalog';
import { intOrNull, normPhone, parseJson, rwf, unitLabel } from './util';
import type { Listing } from '@/db/schema';

/** Everything an owner can change on a listing. Category stays fixed (it decides the ref and the checks). */
export type EditData = {
  mode: 'sale' | 'rent'; title: string; description: string; district: string; sector: string | null;
  price: number | null; priceUnit: string; maxGuests?: number | null; minNights?: number | null; cancelPolicy?: string | null; bedrooms: number | null; bathrooms: number | null; sizeSqm: number | null;
  attrs: Record<string, string>; contactName: string; contactPhone: string; photos: string[];
};
/** Category-specific fields, shared by the edit form and the staff comparison. */
export const ATTR_FIELDS: Record<string, [string, string][]> = {
  vehicle: [['make', 'Brand'], ['model', 'Model'], ['year', 'Year'], ['transmission', 'Transmission'], ['mileage', 'Mileage']],
  land: [['titleDeed', 'Title deed ready']],
  electronics: [['condition', 'Condition']],
  furniture: [['condition', 'Condition']],
};
const PUBLIC = ['LIVE', 'EXPIRED', 'CLOSED'];
/** Edits to a listing buyers can see (or have seen) wait for staff; others apply at once and are checked in verification. */
export const needsReview = (l: Pick<Listing, 'status'>) => PUBLIC.includes(l.status);

export const currentData = (l: Listing, photos: { url: string }[]): EditData => ({
  mode: l.mode as 'sale' | 'rent', title: l.title, description: l.description, district: l.district, sector: l.sector,
  price: l.price, priceUnit: l.priceUnit, maxGuests: l.maxGuests, minNights: l.minNights, cancelPolicy: l.cancelPolicy, bedrooms: l.bedrooms, bathrooms: l.bathrooms, sizeSqm: l.sizeSqm,
  attrs: parseJson<Record<string, string>>(l.attrs, {}), contactName: l.contactName, contactPhone: l.contactPhone, photos: photos.map((p) => p.url),
});

export function parseEditForm(fd: FormData, l: Listing): { data?: EditData; error?: string } {
  const str = (k: string, max = 200) => String(fd.get(k) ?? '').trim().slice(0, max);
  const cat = catBySlug(l.category);
  const mode = str('mode') === 'rent' ? 'rent' : 'sale';
  if (cat && !cat.modes.includes(mode)) return { error: 'mode' };
  const title = str('title', 100);
  if (title.length < 5) return { error: 'title' };
  const district = str('district');
  if (!(DISTRICTS as readonly string[]).includes(district)) return { error: 'district' };
  const phone = normPhone(str('contactPhone', 30));
  if (!phone) return { error: 'phone' };
  const contactName = str('contactName', 60);
  if (contactName.length < 2) return { error: 'name' };
  const onRequest = fd.get('onRequest') === 'on';
  const price = onRequest ? null : intOrNull(fd.get('price'));
  if (!onRequest && !price) return { error: 'price' };
  const photos = parseJson<unknown[]>(String(fd.get('photos') || '[]'), []).filter((u): u is string => typeof u === 'string' && /^\/api\/img\/[a-z0-9-]+\.(jpg|png|webp)$/.test(u)).slice(0, POLICY.maxPhotos);
  const attrs: Record<string, string> = {};
  for (const [k] of ATTR_FIELDS[l.category] ?? []) { const v = str('attr_' + k, 80); if (v) attrs[k] = v; }
  const units = NIGHTLY_LISTING_CATS.includes(l.category) ? ['month', 'night', 'day'] : ['month', 'day'];
  const unit = mode === 'sale' ? 'once' : units.includes(str('priceUnit')) ? str('priceUnit') : 'month';
  const stay = mode === 'rent' && NIGHTLY_LISTING_CATS.includes(l.category) && NIGHTLY_UNITS.includes(unit);
  const maxGuests = stay ? intOrNull(fd.get('maxGuests')) : null, minNights = stay ? intOrNull(fd.get('minNights')) : null;
  if (stay && !maxGuests) return { error: 'guests' };
  return { data: {
    mode, title, description: str('description', 2000), district, sector: str('sector', 60) || null, price, priceUnit: unit,
    cancelPolicy: stay && isCancelPolicy(str('cancelPolicy')) ? str('cancelPolicy') : null,
    maxGuests: maxGuests ? Math.min(maxGuests, MAX_GUESTS) : null, minNights: minNights ? Math.min(Math.max(minNights, 1), MAX_MIN_NIGHTS) : null,
    bedrooms: intOrNull(fd.get('bedrooms')), bathrooms: intOrNull(fd.get('bathrooms')), sizeSqm: intOrNull(fd.get('sizeSqm')),
    attrs, contactName, contactPhone: phone, photos,
  } };
}

export async function applyEdit(listingId: string, d: EditData) {
  const { photos, attrs, ...rest } = d;
  await db.update(schema.listings).set({ ...rest, attrs: JSON.stringify(attrs), updatedAt: new Date() }).where(eq(schema.listings.id, listingId));
  await db.delete(schema.photos).where(eq(schema.photos.listingId, listingId));
  if (photos.length) await db.insert(schema.photos).values(photos.map((url, position) => ({ listingId, url, position })));
}

/** Rows of [field, before, after] for the fields that changed. Photos are compared separately. */
export function diffEdit(before: EditData, after: EditData, category: string): [string, string, string][] {
  const price = (d: EditData) => `${rwf(d.price)} ${unitLabel(d.priceUnit)}`.trim();
  const fields: [string, (d: EditData) => string][] = [
    ['Title', (d) => d.title], ['For', (d) => (d.mode === 'rent' ? 'Rent' : 'Sale')], ['Price', price],
    ['Location', (d) => `${d.district}${d.sector ? ', ' + d.sector : ''}`],
    ['Sleeps', (d) => String(d.maxGuests ?? '–')], ['Minimum nights', (d) => String(d.minNights ?? '–')], ['Cancellation', (d) => d.cancelPolicy ?? '–'],
    ['Bedrooms', (d) => String(d.bedrooms ?? '–')], ['Bathrooms', (d) => String(d.bathrooms ?? '–')], ['Size (m²)', (d) => String(d.sizeSqm ?? '–')],
    ...(ATTR_FIELDS[category] ?? []).map(([k, label]) => [label, (d: EditData) => d.attrs[k] ?? '–'] as [string, (d: EditData) => string]),
    ['Description', (d) => d.description || '–'], ['Name shown', (d) => d.contactName], ['Contact phone', (d) => d.contactPhone],
  ];
  return fields.map(([label, f]) => [label, f(before), f(after)] as [string, string, string]).filter(([, a, b]) => a !== b);
}
