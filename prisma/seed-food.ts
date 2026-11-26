import { eq } from 'drizzle-orm';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import * as s from '../src/db/schema';
import { hashPassword } from '../src/lib/password';
import type { FoodSettings } from '../src/lib/food';

/**
 * A demo restaurant with a menu, opening hours and delivery, so Food has something to order from.
 * Owner login: ubuto (dev password). Safe to run twice. Run alone with `npx tsx prisma/seed-food.ts`.
 */
const FOOD: FoodSettings = { opens: '07:00', closes: '23:00', closedDays: [], pickup: true, delivery: true, districts: ['Gasabo', 'Kicukiro', 'Nyarugenge'], fee: 1500, mins: 35, minOrder: 5000, payNow: true };
const MENU: [string, string, number, string, boolean?][] = [
  ['Meals', 'Goat brochettes with fries', 4500, 'Three skewers of grilled goat, fries and kachumbari.'],
  ['Meals', 'Isombe with rice', 4000, 'Cassava leaves cooked with peanut and palm oil, served with rice.'],
  ['Meals', 'Grilled tilapia with chips', 9000, 'Whole Lake Kivu tilapia, chilli lime butter, chips or plantain.'],
  ['Meals', 'Chicken curry', 7500, 'Slow-cooked chicken in a mild curry with rice or chapati.'],
  ['Meals', 'Beef pilau', 5500, 'Spiced rice with beef, served with kachumbari.'],
  ['Meals', 'Vegetable buffet plate', 3500, 'Beans, plantain, sweet potato, rice and greens.', true],
  ['Drinks', 'Fresh passion juice', 2000, 'Pressed every morning. 500 ml.'],
  ['Drinks', 'African tea', 1500, 'Black tea with milk, ginger and spices.'],
  ['Drinks', 'Inyange water 1 L', 1000, ''],
  ['Catering', 'Office lunch box', 6000, 'Main, side and juice, packed for the office. Order 10 or more a day ahead.'],
];

export async function seedFood(db: LibSQLDatabase<typeof s>) {
  if ((await db.select({ id: s.businesses.id }).from(s.businesses).where(eq(s.businesses.slug, 'ubuto-kitchen')).limit(1)).length) return;
  let [u] = await db.select().from(s.users).where(eq(s.users.username, 'ubuto')).limit(1);
  if (!u) [u] = await db.insert(s.users).values({ username: 'ubuto', name: 'Grace Ingabire', phone: '+250788010030', passwordHash: await hashPassword('isoko-dev-2026') }).returning();
  const [b] = await db.insert(s.businesses).values({ ownerId: u.id, slug: 'ubuto-kitchen', name: 'Ubuto Kitchen', legalName: 'Ubuto Kitchen Ltd', sector: 'restaurants', district: 'Gasabo', address: 'KG 9 Ave, Kimihurura',
    phone: '+250788010030', about: 'Rwandan and East African home cooking, grilled fish from Lake Kivu and fresh juices. Delivery across Kigali.', hours: 'Every day, 07:00 to 23:00', tin: '109876543', applicantRole: 'Owner',
    status: 'APPROVED', verified: true, reviewNote: 'Approved at launch.', reviewedAt: new Date(), food: JSON.stringify(FOOD), views: 240 }).returning();
  let n = 20001;
  for (const [category, title, price, description, soldOut] of MENU)
    await db.insert(s.products).values({ ref: 'P-' + n++, businessId: b.id, sector: 'restaurants', category, title, price, priceUnit: category === 'Meals' || category === 'Catering' ? 'plate' : 'once', description, stock: soldOut ? 'out_of_stock' : 'in_stock', minOrder: category === 'Catering' ? 10 : null, views: 30 + (n % 7) * 11 });
}

if (process.argv[1]?.endsWith('seed-food.ts')) {
  (async () => {
    const { createClient } = await import('@libsql/client');
    const { drizzle } = await import('drizzle-orm/libsql');
    await seedFood(drizzle(createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN }), { schema: s }));
    console.log('Demo restaurant added (login: ubuto).');
  })();
}
