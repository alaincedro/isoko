'use server';
import { redirect } from 'next/navigation';
import { and, count, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/lib/db';
import { requireCustomer } from '@/lib/session';
import { DEFAULT_CANCEL_POLICY, DISTRICTS, MAX_GUESTS, MAX_MIN_NIGHTS, POLICY, isCancelPolicy } from '@/lib/config';
import { isStayItem } from '@/lib/stays';
import { catBySlug, loadCatalog, newRef } from '@/lib/catalog';
import { normPhone } from '@/lib/util';
import { createAuction, termsProblem } from '@/lib/auctions';

const num = z.coerce.number().int().min(0).max(1e12).nullable().optional();
const Input = z.object({
  category: z.string().min(1).max(60), mode: z.enum(['sale', 'rent']),
  title: z.string().trim().min(5, 'Give your listing a title of at least 5 characters.').max(100),
  description: z.string().trim().max(2000).default(''),
  district: z.string().refine((d) => (DISTRICTS as readonly string[]).includes(d), 'Choose a district.'), sector: z.string().trim().max(60).optional(),
  price: num, priceUnit: z.enum(['once', 'month', 'day', 'night']), maxGuests: num, minNights: num, cancelPolicy: z.string().max(20).optional(), priceOnRequest: z.boolean().default(false),
  bedrooms: num, bathrooms: num, sizeSqm: num, attrs: z.record(z.string(), z.string().max(80)).default({}),
  contactName: z.string().trim().min(2, 'Enter the name buyers will see.').max(60), contactPhone: z.string(),
  photos: z.array(z.string().regex(/^\/api\/img\/[a-z0-9-]+\.(jpg|png|webp)$/)).max(POLICY.maxPhotos),
  visitDate: z.string().optional(), visitSlot: z.string().optional(), meetAt: z.string().max(200).optional(), wantsPremium: z.boolean().default(false),
  auction: z.object({ startPrice: z.number().int(), reserve: z.number().int().nullable(), buyNow: z.number().int().nullable(), durationDays: z.number().int() }).optional(),
});
export type PostInput = z.input<typeof Input>;

export async function createListing(raw: PostInput): Promise<{ error?: string }> {
  const u = await requireCustomer('/post');
  const p = Input.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  await loadCatalog();
  const cat = catBySlug(d.category);
  if (!cat || !cat.active || !cat.allowListings) return { error: 'Choose a category.' };
  if (!cat.modes.includes(d.mode)) return { error: `${cat.name} can only be listed for ${cat.modes.join(' or ')}.` };
  const phone = normPhone(d.contactPhone);
  if (!phone) return { error: 'Enter a valid Rwandan phone number for buyers to reach you.' };
  const auction = d.mode === 'sale' && cat.tools.includes('auctions') ? d.auction : undefined;
  if (auction) { const why = termsProblem(auction); if (why) return { error: why }; d.price = auction.startPrice; d.priceOnRequest = false; }
  if (!d.priceOnRequest && !d.price) return { error: 'Enter a price, or tick “Price on request”.' };
  if (cat.needsVisit && (!d.visitDate || !d.visitSlot || !(POLICY.visitSlots as string[]).includes(d.visitSlot))) return { error: 'Choose a day and time for the free verification visit.' };
  const unit = d.mode === 'sale' ? 'once' : d.priceUnit;
  if (unit === 'night' && !isStayItem(d.category, 'night')) return { error: 'Only homes can be let by the night.' };
  const stay = d.mode === 'rent' && isStayItem(d.category, unit);
  if (stay && !d.maxGuests) return { error: 'Say how many guests the place sleeps.' };
  const L = schema.listings;
  const [{ n }] = await db.select({ n: count() }).from(L).where(and(eq(L.ownerId, u.id), inArray(L.status, ['LIVE', 'PENDING_VISIT', 'NEEDS_INFO'])));
  const [biz] = await db.select().from(schema.businesses).where(and(eq(schema.businesses.ownerId, u.id), eq(schema.businesses.plan, 'pro'))).limit(1);
  if (!biz && n >= POLICY.maxLivePerUser) return { error: `You have ${POLICY.maxLivePerUser} active listings. Close one, or get the Business plan for unlimited listings.` };
  let ref = newRef(d.category);
  for (let i = 0; i < 5; i++) { const [t] = await db.select().from(L).where(eq(L.ref, ref)).limit(1); if (!t) break; ref = newRef(d.category); }
  const [l] = await db.insert(L).values({
    ref, ownerId: u.id, category: d.category, mode: d.mode, title: d.title, description: d.description, district: d.district, sector: d.sector || null,
    price: d.priceOnRequest ? null : d.price ?? null, priceUnit: unit, cancelPolicy: stay ? (isCancelPolicy(d.cancelPolicy) ? d.cancelPolicy : DEFAULT_CANCEL_POLICY) : null, maxGuests: stay ? Math.min(d.maxGuests ?? 1, MAX_GUESTS) : null, minNights: stay ? Math.min(Math.max(d.minNights ?? 1, 1), MAX_MIN_NIGHTS) : null, bedrooms: d.bedrooms ?? null, bathrooms: d.bathrooms ?? null, sizeSqm: d.sizeSqm ?? null,
    attrs: JSON.stringify(d.attrs), contactName: d.contactName, contactPhone: phone, status: 'PENDING_VISIT',
  }).returning();
  if (d.photos.length) await db.insert(schema.photos).values(d.photos.map((url, position) => ({ listingId: l.id, url, position })));
  if (auction) await createAuction({ kind: 'listing', id: l.id, ref: l.ref, title: l.title, sellerId: u.id, category: l.category, href: `/listings/${l.ref}`, live: false, sellerPhone: phone }, auction as { startPrice: number; reserve: number | null; buyNow: number | null; durationDays: number });
  if (cat.needsVisit) await db.insert(schema.visits).values({ listingId: l.id, slot: `${d.visitDate} ${d.visitSlot}`, meetAt: d.meetAt || '' });
  redirect(d.wantsPremium ? `/promote/${ref}` : `/account?posted=${ref}`);
}
