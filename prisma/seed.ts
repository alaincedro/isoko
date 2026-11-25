import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import * as s from '../src/db/schema';
import { hashPassword } from '../src/lib/password';
const DEV_PASSWORD = 'isoko-dev-2026';
const db = drizzle(createClient({ url: process.env.DATABASE_URL || 'file:./dev.db' }), { schema: s });
const day = 86400000;
const first = async <T,>(p: Promise<T[]>) => (await p)[0];

async function main() {
  for (const t of [s.requestEvents, s.reports, s.payments, s.visits, s.favorites, s.photos, s.listings, s.requests, s.agents, s.businesses, s.users]) await db.delete(t);
  const passwordHash = await hashPassword(DEV_PASSWORD); // every seeded account shares this dev password
  const staffDefs = [['admin', '+250780000001', 'Admin', 'ADMIN'], ['verifier', '+250780000002', 'Verifier', 'VERIFIER'], ['callcentre', '+250780000003', 'Call centre', 'CALLCENTRE'], ['finance', '+250780000004', 'Finance', 'FINANCE']];
  for (const [username, phone, name, staffRole] of staffDefs) await db.insert(s.users).values({ username, passwordHash, phone, name, role: 'STAFF', staffRole });
  const mk = async (username: string, phone: string, name: string, role = 'USER') => first(db.insert(s.users).values({ username, passwordHash, phone, name, role }).returning());
  const aline = await mk('aline', '+250788000011', 'Aline Uwase'), eric = await mk('eric', '+250788000012', 'Eric Mugisha'), divine = await mk('divine', '+250788000013', 'Divine Kamanzi'), patrick = await mk('patrick', '+250788000014', 'Patrick Habimana'), claire = await mk('claire', '+250788000015', 'Claire Nyirahabimana');
  const agentUser = await mk('jeanclaude', '+250788000020', 'Jean Claude Niyonzima', 'AGENT');
  await db.insert(s.agents).values({ userId: agentUser.id, code: 'AG-JC01', district: 'Gasabo', status: 'APPROVED' });
  const pendingAgent = await mk('sandrine', '+250788000021', 'Sandrine Mukamana');
  await db.insert(s.agents).values({ userId: pendingAgent.id, code: 'AG-SM02', district: 'Kicukiro', status: 'PENDING' });
  type L = { ref: string; owner: string; category: string; mode: string; title: string; description: string; district: string; sector?: string; price: number | null; priceUnit?: string; bedrooms?: number; bathrooms?: number; sizeSqm?: number; attrs?: object; status?: string; verified?: boolean; premium?: { tag: string; days: number }; views?: number; calls?: number; whatsapps?: number; ago?: number };
  const owners: Record<string, string> = { aline: aline.id, eric: eric.id, divine: divine.id, patrick: patrick.id, claire: claire.id };
  const phones: Record<string, string> = { aline: '+250788000011', eric: '+250788000012', divine: '+250788000013', patrick: '+250788000014', claire: '+250788000015' };
  const names: Record<string, string> = { aline: 'Aline', eric: 'Eric', divine: 'Divine', patrick: 'Patrick', claire: 'Claire' };
  const ls: L[] = [
    { ref: 'H-1042', owner: 'aline', category: 'home', mode: 'rent', title: 'Modern 3-bedroom house', description: 'Bright family house in a quiet part of Kicukiro, close to schools and the main road. Gated compound, private parking and a water tank.', district: 'Kicukiro', sector: 'Gahanga', price: 650000, priceUnit: 'month', bedrooms: 3, bathrooms: 2, sizeSqm: 180, verified: true, views: 1284, calls: 37, whatsapps: 52, ago: 5 },
    { ref: 'H-0988', owner: 'eric', category: 'home', mode: 'sale', title: 'Family villa with garden', description: 'Spacious villa on an 800 m² plot with a mature garden and staff quarters.', district: 'Gasabo', sector: 'Kacyiru', price: 185000000, bedrooms: 5, bathrooms: 4, sizeSqm: 420, verified: true, ago: 9 },
    { ref: 'H-1101', owner: 'divine', category: 'home', mode: 'rent', title: 'Furnished 2-bedroom apartment', description: 'Fully furnished apartment with 24/7 security and backup power.', district: 'Nyarugenge', sector: 'Kiyovu', price: 900000, priceUnit: 'month', bedrooms: 2, bathrooms: 2, sizeSqm: 110, verified: true, premium: { tag: 'URGENT', days: 14 }, views: 642, calls: 21, whatsapps: 30, ago: 2 },
    { ref: 'L-0317', owner: 'divine', category: 'land', mode: 'sale', title: 'Plot near the main road', description: 'Flat plot, 600 m², road access, title deed ready for transfer.', district: 'Gasabo', sector: 'Rusororo', price: 42000000, sizeSqm: 600, attrs: { titleDeed: 'yes' }, verified: true, ago: 12 },
    { ref: 'H-1077', owner: 'aline', category: 'home', mode: 'rent', title: 'Garden cottage, 2 bedrooms', description: 'Quiet cottage with a small garden on a calm street.', district: 'Gasabo', sector: 'Remera', price: 420000, priceUnit: 'month', bedrooms: 2, bathrooms: 1, sizeSqm: 90, verified: true, premium: { tag: 'QUICK', days: 7 }, ago: 3 },
    { ref: 'V-0554', owner: 'patrick', category: 'vehicle', mode: 'sale', title: 'Toyota RAV4, 2016', description: 'One careful owner, full service history, new tyres.', district: 'Nyarugenge', price: 14500000, attrs: { make: 'Toyota', year: '2016', transmission: 'Automatic', mileage: '82,000 km' }, verified: true, ago: 7 },
    { ref: 'V-0610', owner: 'patrick', category: 'vehicle', mode: 'rent', title: 'Land Cruiser with driver', description: 'Seven seats, airport pickups and upcountry trips.', district: 'Nyarugenge', price: 150000, priceUnit: 'day', attrs: { make: 'Toyota', year: '2019' }, verified: true, ago: 4 },
    { ref: 'E-0233', owner: 'claire', category: 'electronics', mode: 'sale', title: 'MacBook Air 13″, like new', description: 'Charger and box included. 6 months old.', district: 'Gasabo', sector: 'Kimihurura', price: 950000, attrs: { condition: 'Like new' }, verified: true, ago: 6 },
    { ref: 'F-0129', owner: 'eric', category: 'furniture', mode: 'sale', title: 'Solid wood dining set', description: 'Table and six chairs, solid mahogany.', district: 'Gasabo', sector: 'Remera', price: 380000, attrs: { condition: 'Good' }, verified: true, ago: 8 },
    { ref: 'H-1130', owner: 'divine', category: 'home', mode: 'rent', title: 'Office floor, 120 m²', description: 'Open plan floor with a lift and parking.', district: 'Gasabo', sector: 'Kimironko', price: 1200000, priceUnit: 'month', sizeSqm: 120, verified: true, ago: 10 },
    { ref: 'H-1150', owner: 'patrick', category: 'home', mode: 'rent', title: '2-bedroom apartment, Kiyovu', description: 'Awaiting verification visit.', district: 'Nyarugenge', sector: 'Kiyovu', price: 780000, priceUnit: 'month', bedrooms: 2, bathrooms: 1, status: 'PENDING_VISIT', ago: 1 },
    { ref: 'V-0602', owner: 'eric', category: 'vehicle', mode: 'sale', title: 'Toyota Hilux 2018', description: 'Awaiting verification visit.', district: 'Nyarugenge', price: 32000000, attrs: { make: 'Toyota', year: '2018' }, status: 'PENDING_VISIT', ago: 1 },
    { ref: 'L-0340', owner: 'claire', category: 'land', mode: 'sale', title: 'Farm land in Musanze', description: 'Fertile land, 2 hectares. Needs ownership document.', district: 'Musanze', price: 18000000, sizeSqm: 20000, status: 'NEEDS_INFO', ago: 2 },
  ];
  for (const x of ls) {
    const status = x.status ?? 'LIVE';
    const published = status === 'LIVE' ? new Date(Date.now() - (x.ago ?? 1) * day) : null;
    const l = await first(db.insert(s.listings).values({
      ref: x.ref, ownerId: owners[x.owner], category: x.category, mode: x.mode, title: x.title, description: x.description, district: x.district, sector: x.sector,
      price: x.price, priceUnit: x.priceUnit ?? 'once', bedrooms: x.bedrooms, bathrooms: x.bathrooms, sizeSqm: x.sizeSqm, attrs: JSON.stringify(x.attrs ?? {}),
      contactName: names[x.owner], contactPhone: phones[x.owner], status, verified: !!x.verified, verifiedAt: x.verified ? published : null, publishedAt: published,
      expiresAt: published ? new Date(published.getTime() + 60 * day) : null, plan: x.premium ? 'premium' : 'standard', tag: x.premium?.tag ?? null,
      promotedUntil: x.premium ? new Date(Date.now() + x.premium.days * day) : null, views: x.views ?? 0, calls: x.calls ?? 0, whatsapps: x.whatsapps ?? 0,
      needsInfoNote: status === 'NEEDS_INFO' ? 'Please upload a photo of the title deed or authorisation letter.' : null,
    }).returning());
    if (status === 'PENDING_VISIT') await db.insert(s.visits).values({ listingId: l.id, slot: '2026-11-27 ' + (x.ref === 'H-1150' ? '09:00-11:00' : '14:00-16:00'), meetAt: 'Kiyovu, near the roundabout' });
  }
  const pend = await first(db.select().from(s.listings).where(eq(s.listings.ref, 'H-1101')));
  if (pend) await db.insert(s.payments).values({ userId: divine.id, listingId: pend.id, kind: 'PREMIUM', days: 14, tag: 'URGENT', amount: 8000, method: 'MTN_MOMO', payerPhone: '+250788000013', status: 'PAID', providerRef: 'SEED-1' });
  const bs: [string, string, string, boolean][] = [['Kigali Motors', 'Car dealers', 'Gasabo', true], ['Urugo Realty', 'Real estate', 'Nyarugenge', true], ['TechHub Rwanda', 'Electronics', 'Kicukiro', true], ['Lake View Hotel', 'Hotels', 'Rubavu', true], ['Inzu Furniture', 'Furniture', 'Kicukiro', false], ['Build Right Ltd', 'Construction', 'Nyarugenge', true], ['Auto Express', 'Car dealers', 'Kicukiro', false], ['Amahoro Homes', 'Real estate', 'Gasabo', true], ['Digital Zone', 'Electronics', 'Nyarugenge', false]];
  for (const [name, sector, district, verified] of bs) await db.insert(s.businesses).values({ name, sector, district, phone: '+250788000100', verified, about: `${name} serves customers across ${district}.` });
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
  console.log(`Seeded. Every account's password is "${DEV_PASSWORD}". Staff: admin, verifier, callcentre, finance. Demo user: aline. Agent: jeanclaude.`);
}
main().catch((e) => { console.error(e); process.exit(1); });
