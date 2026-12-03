import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import * as s from '../src/db/schema';
import { hashPassword } from '../src/lib/password';
import { insertDefaultCatalog, LEGACY_SECTOR } from '../src/lib/catalog';
import { seedStayReviews } from './seed-reviews';
import { seedAuctions } from './seed-auctions';
import { seedFood } from './seed-food';
import { seedMarket } from './seed-market';
const DEV_PASSWORD = 'isoko-dev-2026';
const db = drizzle(createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN }), { schema: s });
const day = 86400000;
const first = async <T,>(p: Promise<T[]>) => (await p)[0];

async function main() {
  for (const t of [s.watches, s.auctionEvents, s.bids, s.auctions, s.reviews, s.bookingEvents, s.bookings, s.stayBlocks, s.dealEvents, s.deals, s.listingEdits, s.categories, s.requestEvents, s.reports, s.payments, s.visits, s.favorites, s.photos, s.listings, s.requests, s.agents, s.products, s.businesses, s.users]) await db.delete(t);
  await insertDefaultCatalog(db as never); // category tree (Admin → Categories)
  const passwordHash = await hashPassword(DEV_PASSWORD); // every seeded account shares this dev password
  const staffDefs = [['admin', '+250780000001', 'Admin', 'ADMIN'], ['verifier', '+250780000002', 'Verifier', 'VERIFIER'], ['callcentre', '+250780000003', 'Call centre', 'CALLCENTRE'], ['finance', '+250780000004', 'Finance', 'FINANCE']];
  for (const [username, phone, name, staffRole] of staffDefs) await db.insert(s.users).values({ username, passwordHash, phone, name, role: 'STAFF', staffRole });
  const mk = async (username: string, phone: string, name: string, role = 'USER') => first(db.insert(s.users).values({ username, passwordHash, phone, name, role }).returning());
  const aline = await mk('aline', '+250788000011', 'Aline Uwase'), eric = await mk('eric', '+250788000012', 'Eric Mugisha'), divine = await mk('divine', '+250788000013', 'Divine Kamanzi'), patrick = await mk('patrick', '+250788000014', 'Patrick Habimana'), claire = await mk('claire', '+250788000015', 'Claire Nyirahabimana');
  const agentUser = await mk('jeanclaude', '+250788000020', 'Jean Claude Niyonzima', 'AGENT');
  await db.insert(s.agents).values({ userId: agentUser.id, code: 'AG-JC01', district: 'Gasabo', status: 'APPROVED' });
  const pendingAgent = await mk('sandrine', '+250788000021', 'Sandrine Mukamana');
  await db.insert(s.agents).values({ userId: pendingAgent.id, code: 'AG-SM02', district: 'Kicukiro', status: 'PENDING' });
  type L = { ref: string; owner: string; category: string; mode: string; title: string; description: string; district: string; sector?: string; price: number | null; priceUnit?: string; maxGuests?: number; minNights?: number; bedrooms?: number; bathrooms?: number; sizeSqm?: number; attrs?: object; status?: string; verified?: boolean; premium?: { tag: string; days: number }; views?: number; calls?: number; whatsapps?: number; ago?: number };
  const owners: Record<string, string> = { aline: aline.id, eric: eric.id, divine: divine.id, patrick: patrick.id, claire: claire.id };
  const phones: Record<string, string> = { aline: '+250788000011', eric: '+250788000012', divine: '+250788000013', patrick: '+250788000014', claire: '+250788000015' };
  const names: Record<string, string> = { aline: 'Aline', eric: 'Eric', divine: 'Divine', patrick: 'Patrick', claire: 'Claire' };
  const ls: L[] = [
    { ref: 'H-1042', owner: 'aline', category: 'home', mode: 'rent', title: 'Modern 3-bedroom house', description: 'Bright family house in a quiet part of Kicukiro, close to schools and the main road. Gated compound, private parking and a water tank.', district: 'Kicukiro', sector: 'Gahanga', price: 650000, priceUnit: 'month', bedrooms: 3, bathrooms: 2, sizeSqm: 180, verified: true, views: 1284, calls: 37, whatsapps: 52, ago: 5 },
    { ref: 'H-0988', owner: 'eric', category: 'home', mode: 'sale', title: 'Family villa with garden', description: 'Spacious villa on an 800 m² plot with a mature garden and staff quarters.', district: 'Gasabo', sector: 'Kacyiru', price: 185000000, bedrooms: 5, bathrooms: 4, sizeSqm: 420, verified: true, ago: 9 },
    { ref: 'H-1101', owner: 'divine', category: 'home', mode: 'rent', title: 'Furnished 2-bedroom apartment', description: 'Fully furnished apartment with 24/7 security and backup power.', district: 'Nyarugenge', sector: 'Kiyovu', price: 900000, priceUnit: 'month', bedrooms: 2, bathrooms: 2, sizeSqm: 110, verified: true, premium: { tag: 'URGENT', days: 14 }, views: 642, calls: 21, whatsapps: 30, ago: 2 },
    { ref: 'L-0317', owner: 'divine', category: 'land', mode: 'sale', title: 'Plot near the main road', description: 'Flat plot, 600 m², road access, title deed ready for transfer.', district: 'Gasabo', sector: 'Rusororo', price: 42000000, sizeSqm: 600, attrs: { titleDeed: 'yes' }, verified: true, ago: 12 },
    { ref: 'H-1077', owner: 'aline', category: 'home', mode: 'rent', title: 'Garden cottage, 2 bedrooms', description: 'Quiet cottage with a small garden on a calm street.', district: 'Gasabo', sector: 'Remera', price: 420000, priceUnit: 'month', bedrooms: 2, bathrooms: 1, sizeSqm: 90, verified: true, premium: { tag: 'QUICK', days: 7 }, ago: 3 },
    { ref: 'V-0554', owner: 'patrick', category: 'vehicle', mode: 'sale', title: 'Toyota RAV4, 2016', description: 'One careful owner, full service history, new tyres.', district: 'Nyarugenge', price: 14500000, attrs: { make: 'Toyota', model: 'RAV4', year: '2016', transmission: 'Automatic', mileage: '82,000 km' }, verified: true, ago: 7 },
    { ref: 'V-0610', owner: 'patrick', category: 'vehicle', mode: 'rent', title: 'Land Cruiser with driver', description: 'Seven seats, airport pickups and upcountry trips.', district: 'Nyarugenge', price: 150000, priceUnit: 'day', attrs: { make: 'Toyota', model: 'Land Cruiser', year: '2019' }, verified: true, ago: 4 },
    { ref: 'E-0233', owner: 'claire', category: 'electronics', mode: 'sale', title: 'MacBook Air 13″, like new', description: 'Charger and box included. 6 months old.', district: 'Gasabo', sector: 'Kimihurura', price: 950000, attrs: { condition: 'Like new' }, verified: true, ago: 6 },
    { ref: 'F-0129', owner: 'eric', category: 'furniture', mode: 'sale', title: 'Solid wood dining set', description: 'Table and six chairs, solid mahogany.', district: 'Gasabo', sector: 'Remera', price: 380000, attrs: { condition: 'Good' }, verified: true, ago: 8 },
    { ref: 'H-1130', owner: 'divine', category: 'home', mode: 'rent', title: 'Office floor, 120 m²', description: 'Open plan floor with a lift and parking.', district: 'Gasabo', sector: 'Kimironko', price: 1200000, priceUnit: 'month', sizeSqm: 120, verified: true, ago: 10 },
    { ref: 'H-1150', owner: 'patrick', category: 'home', mode: 'rent', title: '2-bedroom apartment, Kiyovu', description: 'Awaiting verification visit.', district: 'Nyarugenge', sector: 'Kiyovu', price: 780000, priceUnit: 'month', bedrooms: 2, bathrooms: 1, status: 'PENDING_VISIT', ago: 1 },
    { ref: 'V-0602', owner: 'eric', category: 'vehicle', mode: 'sale', title: 'Toyota Hilux 2018', description: 'Awaiting verification visit.', district: 'Nyarugenge', price: 32000000, attrs: { make: 'Toyota', model: 'Hilux', year: '2018' }, status: 'PENDING_VISIT', ago: 1 },
    { ref: 'L-0340', owner: 'claire', category: 'land', mode: 'sale', title: 'Farm land in Musanze', description: 'Fertile land, 2 hectares. Needs ownership document.', district: 'Musanze', price: 18000000, sizeSqm: 20000, status: 'NEEDS_INFO', ago: 2 },
    // Stays: homes let by the night (shown under the Stays tab).
    { ref: 'H-1201', owner: 'aline', category: 'home', mode: 'rent', title: 'Lakeside cottage with garden', description: 'Two-bedroom cottage a short walk from the Lake Kivu beach. Fully equipped kitchen, hot water, Wi-Fi and a quiet garden with a view of the lake.', district: 'Rubavu', sector: 'Gisenyi', price: 60000, priceUnit: 'night', maxGuests: 4, minNights: 2, bedrooms: 2, bathrooms: 1, verified: true, views: 310, ago: 6 },
    { ref: 'H-1202', owner: 'divine', category: 'home', mode: 'rent', title: 'Bright studio in Kiyovu', description: 'Studio with a queen bed, desk and kitchenette, 10 minutes from the city centre. Ideal for work trips.', district: 'Nyarugenge', sector: 'Kiyovu', price: 35000, priceUnit: 'night', maxGuests: 2, minNights: 1, bedrooms: 1, bathrooms: 1, verified: true, views: 188, ago: 3 },
    { ref: 'H-1203', owner: 'patrick', category: 'home', mode: 'rent', title: 'Family house near Volcanoes park', description: 'Four bedrooms, a fireplace and a big garden, 20 minutes from the park headquarters in Kinigi. A caretaker lives on site.', district: 'Musanze', sector: 'Kinigi', price: 120000, priceUnit: 'night', maxGuests: 8, minNights: 2, bedrooms: 4, bathrooms: 3, verified: true, views: 402, ago: 8 },
  ];
  for (const x of ls) {
    const status = x.status ?? 'LIVE';
    const published = status === 'LIVE' ? new Date(Date.now() - (x.ago ?? 1) * day) : null;
    const l = await first(db.insert(s.listings).values({
      ref: x.ref, ownerId: owners[x.owner], category: x.category, mode: x.mode, title: x.title, description: x.description, district: x.district, sector: x.sector,
      price: x.price, priceUnit: x.priceUnit ?? 'once', maxGuests: x.maxGuests ?? null, minNights: x.minNights ?? null, bedrooms: x.bedrooms, bathrooms: x.bathrooms, sizeSqm: x.sizeSqm, attrs: JSON.stringify(x.attrs ?? {}),
      contactName: names[x.owner], contactPhone: phones[x.owner], status, verified: !!x.verified, verifiedAt: x.verified ? published : null, publishedAt: published,
      expiresAt: published ? new Date(published.getTime() + 60 * day) : null, plan: x.premium ? 'premium' : 'standard', tag: x.premium?.tag ?? null,
      promotedUntil: x.premium ? new Date(Date.now() + x.premium.days * day) : null, views: x.views ?? 0, calls: x.calls ?? 0, whatsapps: x.whatsapps ?? 0,
      needsInfoNote: status === 'NEEDS_INFO' ? 'Please upload a photo of the title deed or authorisation letter.' : null,
    }).returning());
    if (status === 'PENDING_VISIT') await db.insert(s.visits).values({ listingId: l.id, slot: '2026-11-27 ' + (x.ref === 'H-1150' ? '09:00-11:00' : '14:00-16:00'), meetAt: 'Kiyovu, near the roundabout' });
  }
  const pend = await first(db.select().from(s.listings).where(eq(s.listings.ref, 'H-1101')));
  if (pend) await db.insert(s.payments).values({ userId: divine.id, listingId: pend.id, kind: 'PREMIUM', days: 14, tag: 'URGENT', amount: 8000, method: 'MTN_MOMO', payerPhone: '+250788000013', status: 'PAID', providerRef: 'SEED-1' });
  // Launch businesses: approved at launch, each with an owner login (username below, dev password) and a starter catalogue.
  type Prod = [category: string, title: string, price: number | null, unit?: string, extra?: { maxGuests?: number; minNights?: number; brand?: string; condition?: string; minOrder?: number; stock?: string; specs?: [string, string][]; featured?: boolean; description?: string }];
  const bs: { name: string; user: string; sector: string; district: string; address: string; plan?: string; about: string; hours: string; products: Prod[] }[] = [
    { name: 'Kigali Motors', user: 'kigalimotors', sector: 'Car dealers', district: 'Gasabo', address: 'KG 11 Ave, Kimihurura', plan: 'pro', hours: 'Mon to Sat, 8:00 to 18:00', about: 'Imported and locally used cars with inspection reports, trade-ins and financing through partner banks.', products: [
      ['Cars', 'Toyota RAV4 2017, automatic', 17500000, 'once', { brand: 'Toyota', condition: 'used', featured: true, specs: [['Model', 'RAV4'], ['Year', '2017'], ['Mileage', '74,000 km'], ['Fuel', 'Petrol'], ['Transmission', 'Automatic']] }],
      ['Cars', 'Suzuki Swift 2019', 9800000, 'once', { brand: 'Suzuki', condition: 'used', specs: [['Model', 'Swift'], ['Year', '2019'], ['Mileage', '41,000 km'], ['Fuel', 'Petrol']] }],
      ['Tyres & batteries', 'Car battery 70Ah, fitted', 95000, 'piece', { condition: 'new', specs: [['Warranty', '12 months']] }],
      ['Servicing & repairs', 'Full service with oil change', 60000, 'service', { description: 'Engine oil, filters, brake check and a 40-point inspection. About 2 hours.' }]] },
    { name: 'Urugo Realty', user: 'urugo', sector: 'Real estate', district: 'Nyarugenge', address: 'KN 4 Ave, Kiyovu', plan: 'pro', hours: 'Mon to Fri, 8:30 to 17:30', about: 'Homes, apartments and plots across Kigali. Every property is visited before we list it.', products: [
      ['Apartments', '2-bedroom apartment, Kiyovu', 850000, 'month', { featured: true, specs: [['Bedrooms', '2'], ['Bathrooms', '2'], ['Furnished', 'Yes']] }],
      ['Plots', 'Residential plot, 500 m², Kanombe', 28000000, 'once', { specs: [['Size', '500 m²'], ['Title deed', 'Ready']] }],
      ['Property management', 'Rent collection and property care', null, 'service', { description: 'We find tenants, collect rent and handle repairs. Fee agreed per property.' }]] },
    { name: 'TechHub Rwanda', user: 'techhub', sector: 'Electronics', district: 'Kicukiro', address: 'KK 15 Rd, Sonatubes', hours: 'Every day, 9:00 to 20:00', about: 'Phones, laptops and accessories with official warranty. Repairs in our own workshop.', products: [
      ['Phones & tablets', 'Samsung Galaxy A55, 256 GB', 520000, 'once', { brand: 'Samsung', condition: 'new', featured: true, specs: [['Storage', '256 GB'], ['Warranty', '12 months']] }],
      ['Laptops & computers', 'HP ProBook 450 G10, Core i5', 980000, 'once', { brand: 'HP', condition: 'new', specs: [['RAM', '16 GB'], ['Storage', '512 GB SSD']] }],
      ['Accessories', 'USB-C fast charger 25W', 18000, 'piece', { brand: 'Samsung', condition: 'new', minOrder: 1 }],
      ['Repairs & services', 'Phone screen replacement', 45000, 'service', { description: 'Same-day replacement for most models. Price depends on the model.' }]] },
    { name: 'Lake View Hotel', user: 'lakeview', sector: 'Hotels', district: 'Rubavu', address: 'Lake Kivu shore, Gisenyi', hours: 'Reception open 24 hours', about: 'Lakeside rooms, a terrace restaurant and conference space on Lake Kivu.', products: [
      ['Rooms', 'Deluxe double room with lake view', 95000, 'night', { featured: true, maxGuests: 2, minNights: 1, description: 'Breakfast for two included.' }],
      ['Conference & events', 'Conference hall, up to 120 guests', 450000, 'day', { description: 'Projector, sound system, coffee breaks and lunch.' }],
      ['Packages & tours', 'Weekend boat trip and dinner for two', 160000, 'once']] },
    { name: 'Inzu Furniture', user: 'inzu', sector: 'Furniture', district: 'Kicukiro', address: 'Gikondo industrial zone', hours: 'Mon to Sat, 8:00 to 17:00', about: 'Solid wood furniture made in our Gikondo workshop. Custom sizes on request.', products: [
      ['Living room', '3-seater sofa, fabric', 650000, 'once', { condition: 'new', stock: 'made_to_order', specs: [['Lead time', '10 days']] }],
      ['Bedroom', 'Queen bed frame, mahogany', 480000, 'once', { condition: 'new' }],
      ['Office', 'Office desk 140 cm', 220000, 'once', { condition: 'new', minOrder: 1 }]] },
    { name: 'Build Right Ltd', user: 'buildright', sector: 'Construction', district: 'Nyarugenge', address: 'Nyabugogo, near the bus park', hours: 'Mon to Sat, 7:00 to 18:00', about: 'Building materials at trade prices with delivery across Kigali.', products: [
      ['Cement & blocks', 'Cement 42.5R, 50 kg bag', 14500, 'bag', { brand: 'CIMERWA', condition: 'new', minOrder: 20, featured: true, description: 'Delivery in Kigali for orders of 50 bags or more.' }],
      ['Steel & iron sheets', 'Iron sheets, gauge 28, 3 m', 12000, 'piece', { condition: 'new', minOrder: 10 }],
      ['Tools & equipment hire', 'Concrete mixer hire', 40000, 'day', { condition: 'used' }]] },
    { name: 'Auto Express', user: 'autoexpress', sector: 'Car dealers', district: 'Kicukiro', address: 'Kicukiro centre', hours: 'Mon to Sat, 8:00 to 18:00', about: 'Genuine and quality spare parts for Toyota, Nissan and Suzuki.', products: [
      ['Spare parts', 'Brake pads, Toyota RAV4 (front)', 35000, 'piece', { condition: 'new', brand: 'Toyota' }],
      ['Car hire', 'Toyota Corolla hire', 45000, 'day']] },
    { name: 'Amahoro Homes', user: 'amahoro', sector: 'Real estate', district: 'Gasabo', address: 'Kimironko', hours: 'Mon to Fri, 8:00 to 17:00', about: 'Affordable homes in Gasabo, sold with payment plans.', products: [
      ['Houses for sale', '3-bedroom house, Kibagabaga', 95000000, 'once', { specs: [['Bedrooms', '3'], ['Plot', '400 m²']] }]] },
    { name: 'Digital Zone', user: 'digitalzone', sector: 'Electronics', district: 'Nyarugenge', address: 'Downtown, CHIC building', hours: 'Every day, 9:00 to 19:00', about: 'TVs, sound systems and home appliances.', products: [
      ['TV & audio', 'Smart TV 55″ 4K', 690000, 'once', { brand: 'Hisense', condition: 'new' }],
      ['Home appliances', 'Fridge 260 L, double door', 560000, 'once', { brand: 'Hisense', condition: 'new' }]] },
  ];
  let pref = 10001;
  for (const b of bs) {
    const owner = await mk(b.user, '+2507880' + String(pref).slice(-5), b.name);
    const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const biz = await first(db.insert(s.businesses).values({ ownerId: owner.id, slug, name: b.name, legalName: b.name + ' Ltd', sector: LEGACY_SECTOR[b.sector], district: b.district, address: b.address, phone: '+250788000100', about: b.about, hours: b.hours, tin: String(100000000 + pref), applicantRole: 'Owner', status: 'APPROVED', verified: true, plan: b.plan ?? 'free', reviewNote: 'Approved at launch.', reviewedAt: new Date(), views: 300 + (pref % 7) * 90 }).returning());
    for (const [category, title, price, unit, x = {}] of b.products) {
      await db.insert(s.products).values({ ref: 'P-' + pref++, businessId: biz.id, sector: category === 'Plots' ? 'land' : LEGACY_SECTOR[b.sector], category, title, price, priceUnit: unit ?? 'once', maxGuests: x.maxGuests ?? null, minNights: x.minNights ?? null, description: x.description ?? '', brand: x.brand, condition: x.condition, minOrder: x.minOrder, stock: x.stock ?? 'in_stock', specs: JSON.stringify(x.specs ?? []), featured: !!x.featured, views: 40 + (pref % 11) * 17 });
    }
  }
  await seedStayBlocks();
  await seedStayReviews(db);
  await seedAuctions(db);
  await seedFood(db);
  await seedMarket(db); // market-scale demo: about six times the launch data
  // One application waiting in the staff verification queue.
  const applicant = await mk('nshuti', '+250788000030', 'Nshuti Gasana');
  await db.insert(s.businesses).values({ ownerId: applicant.id, slug: 'nyamirambo-hardware', name: 'Nyamirambo Hardware', legalName: 'Nyamirambo Hardware Ltd', businessType: 'company', tin: '108765432', applicantRole: 'Owner', sector: 'construction', district: 'Nyarugenge', address: 'Nyamirambo, KN 2 Ave', phone: '+250788000030', about: 'Tools, paint and plumbing supplies.', status: 'PENDING' });
  const rq = [
    { ref: 'R-2210', name: 'Marie Mukeshimana', phone: '+250788111001', mode: 'rent', category: 'home', district: 'Kicukiro', budgetMax: 700000, description: '3-bedroom house, near a school.', status: 'MATCHED', source: 'agent', agentCode: 'AG-JC01', user: aline.id },
    { ref: 'R-2214', name: 'Samuel Ndayisaba', phone: '+250788111002', mode: 'rent', category: 'home', district: 'Kicukiro', budgetMax: 700000, description: '3-bedroom house to rent.', status: 'NEW', source: 'walkin' },
    { ref: 'R-2213', name: 'Olivier Habineza', phone: '+250788111003', mode: 'buy', category: 'land', district: 'Bugesera', budgetMax: 40000000, description: 'Plot for a small farm.', status: 'NEW', source: 'agent', agentCode: 'AG-JC01' },
    { ref: 'R-2204', name: 'Grace Uwimana', phone: '+250788111004', mode: 'buy', category: 'land', district: 'Gasabo', budgetMax: 45000000, description: 'Plot near the main road.', status: 'SEARCHING', source: 'website' },
    { ref: 'R-2198', name: 'Eric Mugisha', phone: '+250788000012', mode: 'buy', category: 'vehicle', district: 'Nyarugenge', budgetMax: 16000000, description: 'Toyota RAV4, 2014 to 2018.', status: 'CLOSED', source: 'website', user: eric.id },
  ];
  for (const r of rq) {
    const { user, ...rest } = r as typeof r & { user?: string };
    const c = await first(db.insert(s.requests).values({ ...rest, userId: user, createdAt: new Date(Date.now() - 2 * day) }).returning());
    await db.insert(s.requestEvents).values({ requestId: c.id, status: 'NEW', note: 'Request received' });
  }
  const f = await first(db.select().from(s.listings).where(eq(s.listings.ref, 'F-0129')));
  if (f) await db.insert(s.reports).values({ listingId: f.id, reason: 'Looks like a duplicate listing' });
  console.log(`Seeded. Every account's password is "${DEV_PASSWORD}". Staff: admin, verifier, callcentre, finance. Demo user: aline. Agent: jeanclaude. Business owners: kigalimotors, techhub, buildright (and others); pending applicant: nshuti.`);
}
/** Finishes when seeding is done, so prisma/boot.ts can run steps after it. */
export const seeded = main().catch((e) => { console.error(e); process.exit(1); });

/** A few nights already taken, so the calendars and date search have something to show.  */
export async function seedStayBlocks() {
  const iso = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const L = s.listings, P = s.products;
  const at = async (kind: 'listing' | 'product', ref: string, from: number, to: number) => {
    const [row] = kind === 'listing' ? await db.select({ id: L.id }).from(L).where(eq(L.ref, ref)) : await db.select({ id: P.id }).from(P).where(eq(P.title, ref));
    if (row) await db.insert(s.stayBlocks).values({ itemKind: kind, itemId: row.id, start: iso(from), end: iso(to), kind: 'blocked', note: 'Seed' });
  };
  await at('listing', 'H-1201', 4, 8);
  await at('listing', 'H-1201', 20, 23);
  await at('listing', 'H-1203', 10, 14);
  await at('product', 'Deluxe double room with lake view', 2, 5);
}
