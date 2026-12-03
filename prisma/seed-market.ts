import { eq, inArray } from 'drizzle-orm';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import * as s from '../src/db/schema';
import { hashPassword } from '../src/lib/password';
import { priceFrom, standings } from '../src/lib/auctions';
import type { FoodSettings } from '../src/lib/food';

/**
 * Market-scale demo data (3 Dec 2026): about six times the launch seed, so every page and feature looks the way it
 * would with a live marketplace: Market rows and tiles, quick finders, deals, live auctions, verified stores, hotels in
 * every destination, restaurants, stays with reviews, saved items, request and verification queues.
 * No photos on purpose (DECISIONS → "Demo photos: none added on purpose"): cards show the tinted placeholders.
 * Every account uses the dev password. Safe to run twice (skips when its first listing exists).
 * Run alone with `npx tsx prisma/seed-market.ts`; the full seed runs it too.
 */
const DEV_PASSWORD = 'isoko-dev-2026';
const DAY = 864e5;

// Deterministic randomness, so every reseed gives the same demo.
let seed = 20261203;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const round = (n: number, to: number) => Math.round(n / to) * to;

const PEOPLE: [string, string][] = [
  ['jeanpaul', 'Jean Paul Nkurunziza'], ['solange', 'Solange Uwimana'], ['emmanuel', 'Emmanuel Hakizimana'], ['vestine', 'Vestine Mukandayisenga'], ['olivier', 'Olivier Ndahiro'],
  ['chantal', 'Chantal Umutoni'], ['fabrice', 'Fabrice Iradukunda'], ['josiane', 'Josiane Ingabire'], ['innocent', 'Innocent Bizimana'], ['alice', 'Alice Mutesi'],
  ['didier', 'Didier Kayitare'], ['yvonne', 'Yvonne Uwera'], ['gilbert', 'Gilbert Rwigema'], ['annette', 'Annette Mukamana'], ['samuel', 'Samuel Ndayisaba'],
  ['nadine', 'Nadine Umuhoza'], ['theogene', 'Théogène Habyarimana'], ['clarisse', 'Clarisse Uwase'], ['felix', 'Félix Manzi'], ['esperance', 'Espérance Nyiransabimana'],
  ['bosco', 'Bosco Twagirayezu'], ['liliane', 'Liliane Ishimwe'], ['kevin', 'Kevin Mugabo'], ['sylvie', 'Sylvie Kamikazi'], ['pacifique', 'Pacifique Niyonsenga'],
  ['gracieuse', 'Gracieuse Mukeshimana'], ['junior', 'Junior Ntwali'], ['diane', 'Diane Keza'], ['moses', 'Moses Kalisa'], ['ange', 'Ange Umutesi'],
];
const KIGALI: [string, string[]][] = [['Gasabo', ['Kacyiru', 'Kimihurura', 'Remera', 'Kibagabaga', 'Kimironko', 'Gisozi', 'Kinyinya', 'Nyarutarama', 'Rusororo']], ['Kicukiro', ['Gahanga', 'Kanombe', 'Niboye', 'Kagarama', 'Gikondo', 'Kicukiro', 'Gatenga']], ['Nyarugenge', ['Kiyovu', 'Nyamirambo', 'Muhima', 'Nyakabanda', 'Kimisagara', 'Rwezamenyo']]];
const TOWNS: [string, string][] = [['Musanze', 'Muhoza'], ['Rubavu', 'Gisenyi'], ['Huye', 'Ngoma'], ['Rwamagana', 'Kigabiro'], ['Muhanga', 'Nyamabuye'], ['Bugesera', 'Nyamata'], ['Karongi', 'Bwishyura'], ['Rusizi', 'Kamembe'], ['Nyagatare', 'Nyagatare'], ['Kayonza', 'Mukarange']];
const kigaliPlace = () => { const [d, secs] = pick(KIGALI); return [d, pick(secs)] as const; };

type L = { ref: string; owner: string; category: string; mode: 'sale' | 'rent'; title: string; description: string; district: string; sector?: string; price: number | null; unit?: string;
  bedrooms?: number; bathrooms?: number; sizeSqm?: number; attrs?: Record<string, string>; maxGuests?: number; minNights?: number; cancel?: string; status?: string; verified?: boolean; deal?: ['URGENT' | 'QUICK', number]; ago?: number };

function listings(): L[] {
  const out: L[] = [];
  const owner = () => pick(PEOPLE)[0];
  let h = 3001, l = 3001, v = 3001, b = 3001, x = 3001;
  // Homes to rent by the month (Market → Homes → Rent).
  const rentKinds: [string, number, number, number][] = [['studio', 0, 1, 180000], ['apartment', 1, 1, 280000], ['apartment', 2, 1, 420000], ['house', 2, 1, 380000], ['house', 3, 2, 650000], ['apartment', 3, 2, 900000], ['house', 4, 3, 1300000], ['villa', 5, 4, 2500000]];
  for (let i = 0; i < 22; i++) {
    const [kind, beds, baths, base] = pick(rentKinds); const [d, sec] = i < 18 ? kigaliPlace() : pick(TOWNS);
    const furnished = rnd() < 0.4;
    out.push({ ref: `H-${h++}`, owner: owner(), category: 'home', mode: 'rent', title: `${furnished ? 'Furnished ' : ''}${beds ? `${beds}-bedroom ${kind}` : 'Studio'} in ${sec}`, district: d, sector: sec,
      description: `${furnished ? 'Fully furnished, ' : ''}${pick(['quiet street', 'gated compound', 'close to the main road', 'near schools and shops', 'with a view over the city'])}. ${pick(['Water tank and backup power.', 'Parking for two cars.', 'Security guard at night.', 'Fibre internet available.', 'Small garden and a terrace.'])} Three months' rent in advance, negotiable.`,
      price: round(base * (furnished ? 1.35 : 1) * (0.85 + rnd() * 0.4), 10000), unit: 'month', bedrooms: beds || 1, bathrooms: baths, sizeSqm: 35 + beds * 40 + int(0, 30), verified: rnd() < 0.85, deal: i % 9 === 0 ? ['QUICK', int(2, 9)] : undefined, ago: int(1, 40) });
  }
  // Homes for sale.
  for (let i = 0; i < 12; i++) {
    const beds = int(2, 6); const [d, sec] = i < 9 ? kigaliPlace() : pick(TOWNS);
    out.push({ ref: `H-${h++}`, owner: owner(), category: 'home', mode: 'sale', title: `${beds}-bedroom ${beds > 4 ? 'villa' : 'house'}, ${sec}`, district: d, sector: sec,
      description: `${pick(['Built in 2019', 'Renovated last year', 'Solid brick house', 'New build, never lived in'])} on a ${int(3, 10) * 100} m² plot. ${pick(['Title deed ready.', 'Title deed ready, bank financing possible.', 'Payment plan available.'])} ${pick(['Annex for staff.', 'Large living room and an open kitchen.', 'Tiled throughout.'])}`,
      price: round(beds * (d === 'Gasabo' ? 32e6 : 20e6) * (0.8 + rnd() * 0.6), 500000), bedrooms: beds, bathrooms: Math.max(1, beds - 1), sizeSqm: 90 + beds * 45, verified: rnd() < 0.8, deal: i === 3 ? ['URGENT', 5] : undefined, ago: int(1, 50) });
  }
  // Land.
  for (let i = 0; i < 14; i++) {
    const farm = i >= 9; const [d, sec] = farm ? pick(TOWNS) : kigaliPlace(); const size = farm ? int(5, 40) * 1000 : int(3, 12) * 100;
    out.push({ ref: `L-${l++}`, owner: owner(), category: 'land', mode: 'sale', title: farm ? `Farm land, ${(size / 10000).toLocaleString('en-US')} ha, ${d}` : `Residential plot, ${size} m², ${sec}`, district: d, sector: sec,
      description: farm ? `Fertile ${pick(['red soil', 'valley land', 'hillside'])} with ${pick(['a water source nearby', 'road access', 'electricity at the boundary'])}. Good for ${pick(['coffee', 'maize and beans', 'avocado', 'a poultry farm'])}.` : `${pick(['Flat plot', 'Corner plot', 'Gently sloping plot'])} with ${pick(['tarmac road access', 'water and electricity on site', 'a view of the city'])}. ${pick(['Title deed ready for transfer.', 'Zoned residential, title deed ready.'])}`,
      price: farm ? round(size * int(800, 2500), 500000) : round(size * int(40000, 110000), 500000), sizeSqm: size, attrs: { titleDeed: 'yes' }, verified: rnd() < 0.75, deal: i === 5 ? ['URGENT', 3] : undefined, ago: int(1, 60) });
  }
  // Commercial space.
  const spaces: [string, string, number][] = [['Shop on the ground floor', 'Shops', 450000], ['Office floor', 'Offices', 1500000], ['Warehouse', 'Warehouses', 2200000], ['Event hall', 'Event venues', 350000], ['Kiosk near the bus park', 'Shops', 150000], ['Small office, 2 rooms', 'Offices', 380000]];
  for (const [t, , p] of spaces) { const [d, sec] = kigaliPlace(); out.push({ ref: `B-${b++}`, owner: owner(), category: 'commercial-space', mode: 'rent', title: `${t}, ${sec}`, district: d, sector: sec, description: `${pick(['Busy street with good foot traffic.', 'Lift, parking and 24-hour security.', 'Loading bay and three-phase power.'])} Available from next month.`, price: t === 'Event hall' ? p : round(p * (0.8 + rnd() * 0.5), 10000), unit: t === 'Event hall' ? 'day' : 'month', sizeSqm: int(20, 600), verified: true, ago: int(1, 30) }); }
  // Vehicles for sale and hire.
  const cars: [string, string, number, number][] = [['Toyota', 'RAV4', 2016, 15e6], ['Toyota', 'Corolla', 2015, 9e6], ['Toyota', 'Land Cruiser Prado', 2014, 38e6], ['Toyota', 'Vitz', 2012, 6.5e6], ['Toyota', 'Hilux', 2017, 28e6], ['Suzuki', 'Escudo', 2013, 8.5e6],
    ['Nissan', 'X-Trail', 2015, 13e6], ['Mitsubishi', 'Pajero', 2012, 16e6], ['Hyundai', 'Tucson', 2018, 21e6], ['Volkswagen', 'Polo', 2017, 11e6], ['Mercedes-Benz', 'C200', 2015, 24e6], ['Toyota', 'Premio', 2010, 7.5e6], ['Honda', 'Fit', 2014, 7e6], ['Kia', 'Sportage', 2019, 25e6], ['Toyota', 'Noah', 2013, 11.5e6], ['TVS', 'Apache 160 (motorcycle)', 2022, 1.8e6], ['Bajaj', 'Boxer 150 (motorcycle)', 2023, 1.4e6]];
  for (const [i, [make, model, year, p]] of cars.entries()) {
    const y = year + int(0, 3); const moto = model.includes('motorcycle');
    out.push({ ref: `V-${v++}`, owner: owner(), category: 'vehicle', mode: 'sale', title: `${make} ${model} ${y}`, district: pick(['Gasabo', 'Kicukiro', 'Nyarugenge', 'Musanze', 'Huye']),
      description: `${pick(['One owner, full service history.', 'Imported two years ago, kept in a garage.', 'New tyres and battery.', 'Clean interior, no accidents.'])} ${pick(['Papers ready for transfer.', 'Insurance valid until next year.', 'Can be inspected at any garage.'])}`,
      price: round(p * (1 + (y - year) * 0.08), 100000), attrs: { make, model: model.replace(' (motorcycle)', ''), year: String(y), transmission: moto ? 'Manual' : pick(['Automatic', 'Automatic', 'Manual']), mileage: `${int(moto ? 3 : 35, moto ? 25 : 160)},000 km` },
      verified: rnd() < 0.8, deal: i === 2 || i === 9 ? [i === 2 ? 'URGENT' : 'QUICK', int(2, 8)] : undefined, ago: int(1, 45) });
  }
  for (const [make, model, p] of [['Toyota', 'Land Cruiser V8 with driver', 180000], ['Toyota', 'RAV4', 60000], ['Toyota', 'Coaster bus, 29 seats', 250000], ['Suzuki', 'Jimny', 50000], ['Toyota', 'Hiace van', 90000]] as const)
    out.push({ ref: `V-${v++}`, owner: owner(), category: 'vehicle', mode: 'rent', title: `${make} ${model} for hire`, district: pick(['Gasabo', 'Kicukiro', 'Nyarugenge']), description: `Daily hire in Kigali and upcountry. ${pick(['Fuel not included.', 'Driver included.', 'Airport pickups on request.'])}`, price: p, unit: 'day', attrs: { make, model: model.split(' ').slice(0, 2).join(' '), year: String(int(2016, 2021)) }, verified: true, ago: int(1, 20) });
  // Everyday goods from private sellers (checked by phone).
  const goods: [string, string, string, number, string?][] = [
    ['E', 'electronics', 'iPhone 13, 128 GB, like new', 620000, 'Like new'], ['E', 'electronics', 'Samsung Galaxy S21', 390000, 'Good'], ['E', 'electronics', 'Dell Latitude 5420, Core i5', 480000, 'Good'], ['E', 'electronics', 'PlayStation 5 with two controllers', 750000, 'Like new'],
    ['E', 'electronics', 'Canon EOS 2000D camera kit', 520000, 'Good'], ['E', 'electronics', 'LG 43″ smart TV', 330000, 'Good'], ['E', 'electronics', 'JBL PartyBox speaker', 410000, 'Like new'], ['E', 'electronics', 'iPad 9th generation', 290000, 'Good'],
    ['F', 'furniture', 'L-shaped sofa, grey', 550000, 'Good'], ['F', 'furniture', 'Queen bed with mattress', 320000, 'Good'], ['F', 'furniture', 'Office chair, ergonomic', 95000, 'Like new'], ['F', 'furniture', 'Wardrobe, 3 doors', 210000, 'Good'], ['F', 'furniture', 'Garden table and four chairs', 160000, 'Fair'],
    ['A', 'fashion', 'Imigongo-print kitenge dress', 45000, 'New'], ['A', 'fashion', 'Men\'s leather shoes, size 43', 38000, 'Like new'], ['A', 'fashion', 'Wedding mushanana, full set', 150000, 'Like new'], ['A', 'fashion', 'Leather handbag', 60000, 'Good'],
    ['K', 'home-kitchen', 'Gas cooker, 4 burners with oven', 240000, 'Good'], ['K', 'home-kitchen', 'Blender and juicer set', 55000, 'Like new'], ['K', 'home-kitchen', 'Bedding set, king size', 70000, 'New'],
    ['Y', 'baby-kids', 'Baby stroller, foldable', 120000, 'Good'], ['Y', 'baby-kids', 'Car seat, 0 to 4 years', 85000, 'Good'], ['Y', 'baby-kids', 'Kids\' bicycle, 16″', 65000, 'Fair'],
    ['S', 'sports', 'Mountain bike, 21 speeds', 280000, 'Good'], ['S', 'sports', 'Treadmill, foldable', 650000, 'Like new'], ['S', 'sports', 'Camping tent for four', 90000, 'Good'],
    ['Q', 'hobbies', 'Acoustic guitar with case', 130000, 'Good'], ['Q', 'hobbies', 'Kinyarwanda novels, set of 12', 40000, 'Good'],
    ['N', 'pets', 'German Shepherd puppies, vaccinated', 250000], ['N', 'pets', 'Dog kennel, large', 70000, 'Good'],
    ['G', 'agriculture', 'Dairy cow, Friesian, 2nd calf', 900000], ['G', 'agriculture', 'Layers, 100 hens at point of lay', 750000], ['G', 'agriculture', 'Hand tractor, 12 hp', 2800000, 'Good'],
    ['P', 'energy', 'Solar kit, 200 W with battery', 380000, 'Like new'], ['P', 'energy', 'Generator 5.5 kVA', 650000, 'Good'],
    ['O', 'office', 'Office printer, HP LaserJet', 190000, 'Good'], ['O', 'office', 'Whiteboard 120 × 90 cm', 45000, 'Like new'],
  ];
  for (const [i, [pre, cat, title, p, cond]] of goods.entries()) {
    const [d, sec] = kigaliPlace();
    out.push({ ref: `${pre}-${x++}`, owner: owner(), category: cat, mode: 'sale', title, district: d, sector: sec, description: `${pick(['Moving abroad, must go this month.', 'Selling because I upgraded.', 'Barely used.', 'Works perfectly, can be tested before you buy.'])} ${pick(['Pickup in', 'Can deliver around', 'Meet in'])} ${sec}.`,
      price: round(p * (0.85 + rnd() * 0.3), 1000), attrs: cond ? { condition: cond } : {}, verified: rnd() < 0.7, deal: i % 7 === 3 ? [i % 2 ? 'URGENT' : 'QUICK', int(1, 7)] : undefined, ago: int(1, 35) });
  }
  // Homes let by the night (Stays), in every destination.
  const stays: [string, string, string, number, number][] = [
    ['Gasabo', 'Kimihurura', 'Garden apartment in Kimihurura', 55000, 4], ['Gasabo', 'Nyarutarama', 'Pool villa in Nyarutarama', 250000, 8], ['Kicukiro', 'Niboye', 'Cosy studio near the airport', 30000, 2], ['Nyarugenge', 'Nyamirambo', 'Rooftop flat in Nyamirambo', 40000, 3],
    ['Gasabo', 'Kacyiru', 'Two-bedroom flat with city view', 70000, 4], ['Gasabo', 'Kibagabaga', 'Family house with garden', 110000, 6], ['Musanze', 'Kinigi', 'Volcano-view cottage', 90000, 4], ['Musanze', 'Muhoza', 'Town flat near the market', 35000, 2],
    ['Rubavu', 'Gisenyi', 'Beach house on Lake Kivu', 160000, 8], ['Rubavu', 'Gisenyi', 'Lake-view studio', 45000, 2], ['Karongi', 'Bwishyura', 'Kibuye bay cottage', 75000, 4], ['Karongi', 'Rubengera', 'Island-view family house', 95000, 6],
    ['Kayonza', 'Mukarange', 'Farmhouse near Akagera', 85000, 6], ['Kayonza', 'Kabarondo', 'Safari bungalow', 120000, 4], ['Nyamasheke', 'Kagano', 'Tea-estate cottage near Nyungwe', 80000, 4], ['Rusizi', 'Kamembe', 'Lakeside flat in Kamembe', 40000, 3], ['Huye', 'Ngoma', 'Guest flat near the university', 30000, 2], ['Nyamagabe', 'Uwinka', 'Forest-edge cabin', 70000, 3],
  ];
  for (const [d, sec, title, p, g] of stays)
    out.push({ ref: `H-${h++}`, owner: owner(), category: 'home', mode: 'rent', title, district: d, sector: sec, description: `${pick(['Hot water, Wi-Fi and a full kitchen.', 'Breakfast on request, secure parking.', 'Quiet, clean and close to restaurants.'])} ${pick(['Self check-in with a lockbox.', 'The host lives nearby and can help with trips.', 'Weekly cleaning for longer stays.'])}`,
      price: p, unit: 'night', maxGuests: g, minNights: g > 6 ? 2 : 1, cancel: pick(['flexible', 'moderate', 'moderate', 'strict']), bedrooms: Math.max(1, Math.ceil(g / 2)), bathrooms: Math.max(1, Math.floor(g / 3)), verified: true, ago: int(5, 90) });
  // Queues for staff: waiting for the visit, needing information, expired and closed.
  for (const [i, t] of ['3-bedroom house in Kanombe', 'Plot in Kinyinya, 450 m²', 'Toyota Vitz 2014', 'Shop in Muhima', '2-bedroom apartment in Gisozi', 'Nissan Note 2013'].entries()) {
    const cat = t.includes('Plot') ? 'land' : t.includes('Toyota') || t.includes('Nissan') ? 'vehicle' : t.includes('Shop') ? 'commercial-space' : 'home';
    out.push({ ref: `${cat === 'land' ? 'L' : cat === 'vehicle' ? 'V' : cat === 'home' ? 'H' : 'B'}-${cat === 'land' ? l++ : cat === 'vehicle' ? v++ : cat === 'home' ? h++ : b++}`, owner: owner(), category: cat, mode: cat === 'land' || cat === 'vehicle' ? 'sale' : 'rent', title: t, district: pick(['Gasabo', 'Kicukiro', 'Nyarugenge']), description: 'Waiting for the verification visit.',
      price: cat === 'vehicle' ? 7_800_000 : cat === 'land' ? 24_000_000 : 450000, unit: cat === 'home' || cat === 'commercial-space' ? 'month' : 'once', status: i < 4 ? 'PENDING_VISIT' : 'NEEDS_INFO', ago: int(0, 3) });
  }
  return out;
}

type Prod = [category: string, title: string, price: number | null, unit?: string, x?: { brand?: string; condition?: string; minOrder?: number; stock?: string; specs?: [string, string][]; featured?: boolean; description?: string; maxGuests?: number; minNights?: number; tiers?: number[][] }];
type Biz = { name: string; sector: string; district: string; address: string; about: string; hours: string; plan?: string; food?: FoodSettings; products: Prod[] };

const STORES: Biz[] = [
  // Vehicles
  { name: 'Rwanda Car Centre', sector: 'vehicle', district: 'Kicukiro', address: 'Sonatubes, KK 3 Rd', plan: 'pro', hours: 'Mon to Sat, 8:00 to 18:00', about: 'Japanese imports with inspection reports, trade-ins and bank financing.', products: [
    ['Cars', 'Toyota Harrier 2017, hybrid', 27500000, 'once', { brand: 'Toyota', condition: 'used', featured: true, specs: [['Model', 'Harrier'], ['Year', '2017'], ['Mileage', '58,000 km'], ['Fuel', 'Hybrid'], ['Transmission', 'Automatic']] }],
    ['Cars', 'Toyota Corolla Axio 2016', 11200000, 'once', { brand: 'Toyota', condition: 'used', specs: [['Model', 'Corolla Axio'], ['Year', '2016'], ['Mileage', '66,000 km']] }],
    ['Cars', 'Subaru Forester 2015', 14800000, 'once', { brand: 'Subaru', condition: 'used', specs: [['Model', 'Forester'], ['Year', '2015'], ['Mileage', '91,000 km']] }],
    ['Cars', 'Mazda CX-5 2018', 22500000, 'once', { brand: 'Mazda', condition: 'used', specs: [['Model', 'CX-5'], ['Year', '2018']] }],
    ['Servicing & repairs', 'Pre-purchase inspection', 35000, 'service', { description: 'A 120-point check with a written report before you buy any car.' }]] },
  { name: 'Moto Plus Rwanda', sector: 'vehicle', district: 'Nyarugenge', address: 'Nyabugogo', hours: 'Every day, 7:00 to 19:00', about: 'New motorcycles, electric motos and spare parts, with payment plans.', products: [
    ['Motorcycles', 'TVS HLX 125, new', 1650000, 'once', { brand: 'TVS', condition: 'new', featured: true }], ['Motorcycles', 'Electric moto, 100 km range', 2400000, 'once', { condition: 'new', specs: [['Range', '100 km'], ['Charging', 'Battery swap']] }],
    ['Spare parts', 'Moto chain and sprocket kit', 28000, 'piece', { condition: 'new', minOrder: 1 }], ['Tyres & batteries', 'Moto tyre 2.75-17', 22000, 'piece', { condition: 'new' }]] },
  { name: 'Kivu Car Hire', sector: 'vehicle', district: 'Rubavu', address: 'Gisenyi, near the border', hours: 'Every day, 6:00 to 22:00', about: 'Four-by-fours and minibuses for safaris, weddings and airport transfers.', products: [
    ['Car hire', 'Land Cruiser safari with pop-up roof', 220000, 'day', { featured: true }], ['Car hire', 'Toyota RAV4, self-drive', 65000, 'day'], ['Car hire', 'Coaster minibus with driver', 260000, 'day']] },
  { name: 'Gikondo Auto Parts', sector: 'vehicle', district: 'Kicukiro', address: 'Gikondo, MAGERWA road', hours: 'Mon to Sat, 7:30 to 18:30', about: 'Genuine and quality spare parts for Japanese and European cars, delivered in Kigali.', products: [
    ['Spare parts', 'Shock absorbers, RAV4 (pair)', 160000, 'piece', { brand: 'KYB', condition: 'new' }], ['Spare parts', 'Oil filter, Toyota', 6000, 'piece', { brand: 'Toyota', condition: 'new', minOrder: 2, tiers: [[10, 5000], [50, 4500]] }],
    ['Tyres & batteries', 'Tyre 225/65 R17', 145000, 'piece', { brand: 'Bridgestone', condition: 'new' }], ['Spare parts', 'Headlight, Corolla 2014', 85000, 'piece', { condition: 'new' }]] },
  // Real estate
  { name: 'Kigali Prime Properties', sector: 'home', district: 'Gasabo', address: 'Kigali Heights, 4th floor', plan: 'pro', hours: 'Mon to Fri, 8:00 to 17:30', about: 'Apartments and houses in Kigali\'s best neighbourhoods, every one visited before listing.', products: [
    ['Apartments', '3-bedroom apartment, Nyarutarama', 1800000, 'month', { featured: true, specs: [['Bedrooms', '3'], ['Bathrooms', '3'], ['Furnished', 'Yes'], ['Pool', 'Shared']] }],
    ['Apartments', '1-bedroom serviced apartment, Kacyiru', 950000, 'month', { specs: [['Bedrooms', '1'], ['Cleaning', 'Weekly']] }],
    ['Houses for sale', '4-bedroom house, Kibagabaga', 165000000, 'once', { specs: [['Bedrooms', '4'], ['Plot', '600 m²']] }],
    ['Houses for rent', '5-bedroom house, Kiyovu', 3500000, 'month', { specs: [['Bedrooms', '5'], ['Garden', 'Yes']] }],
    ['Property management', 'Tenant search and rent collection', null, 'service', { description: 'One month\'s rent for finding a tenant, then 8% of rent collected.' }]] },
  { name: 'Afrihomes Estates', sector: 'home', district: 'Kicukiro', address: 'Kicukiro centre', hours: 'Mon to Sat, 8:00 to 17:00', about: 'Affordable new homes in Kicukiro and Bugesera, with payment plans over 5 years.', products: [
    ['Houses for sale', '3-bedroom bungalow, Gahanga', 62000000, 'once', { featured: true, specs: [['Bedrooms', '3'], ['Plot', '300 m²'], ['Payment plan', '5 years']] }],
    ['Houses for sale', '2-bedroom starter home, Nyamata', 38000000, 'once', { specs: [['Bedrooms', '2']] }], ['Plots', 'Serviced plot, 300 m², Gahanga', 18500000, 'once', { specs: [['Size', '300 m²']] }]] },
  // Electronics
  { name: 'Smart Phones Rwanda', sector: 'electronics', district: 'Nyarugenge', address: 'Downtown, Kigali City Tower', plan: 'pro', hours: 'Every day, 9:00 to 21:00', about: 'Official dealer for Samsung, Tecno and Infinix with a 12-month warranty.', products: [
    ['Phones & tablets', 'Samsung Galaxy S24, 256 GB', 1150000, 'once', { brand: 'Samsung', condition: 'new', featured: true, specs: [['Storage', '256 GB'], ['Warranty', '12 months']] }],
    ['Phones & tablets', 'Tecno Spark 20', 165000, 'once', { brand: 'Tecno', condition: 'new' }], ['Phones & tablets', 'Infinix Hot 40i', 135000, 'once', { brand: 'Infinix', condition: 'new' }],
    ['Phones & tablets', 'iPhone 15, 128 GB', 1250000, 'once', { brand: 'Apple', condition: 'new' }], ['Phones & tablets', 'iPhone 12, refurbished', 520000, 'once', { brand: 'Apple', condition: 'refurbished' }],
    ['Accessories', 'Screen protector, fitted', 5000, 'piece', { condition: 'new' }], ['Accessories', 'Power bank 20,000 mAh', 25000, 'piece', { brand: 'Oraimo', condition: 'new', tiers: [[10, 22000]] }]] },
  { name: 'Laptop World', sector: 'electronics', district: 'Gasabo', address: 'Remera, Giporoso', hours: 'Mon to Sat, 9:00 to 19:00', about: 'New and refurbished laptops for students and offices, with free setup.', products: [
    ['Laptops & computers', 'Lenovo ThinkPad E14, Core i7', 1100000, 'once', { brand: 'Lenovo', condition: 'new', featured: true }], ['Laptops & computers', 'MacBook Air M2', 1450000, 'once', { brand: 'Apple', condition: 'new' }],
    ['Laptops & computers', 'HP EliteBook 840, refurbished', 420000, 'once', { brand: 'HP', condition: 'refurbished' }], ['Laptops & computers', 'Desktop set for offices', 650000, 'once', { condition: 'new', minOrder: 1, tiers: [[5, 610000], [10, 590000]] }],
    ['Repairs & services', 'Laptop repair and cleaning', 25000, 'service']] },
  { name: 'Home Appliance Hub', sector: 'electronics', district: 'Kicukiro', address: 'Kicukiro, Sonatubes', hours: 'Mon to Sat, 8:30 to 19:00', about: 'Fridges, cookers, washing machines and TVs with delivery and installation.', products: [
    ['Home appliances', 'Washing machine 7 kg', 520000, 'once', { brand: 'LG', condition: 'new', featured: true }], ['Home appliances', 'Microwave 25 L', 115000, 'once', { brand: 'Samsung', condition: 'new' }],
    ['TV & audio', 'Smart TV 65″ QLED', 1350000, 'once', { brand: 'TCL', condition: 'new' }], ['Home appliances', 'Water dispenser, hot and cold', 145000, 'once', { condition: 'new' }], ['TV & audio', 'Soundbar 2.1', 210000, 'once', { brand: 'Sony', condition: 'new' }]] },
  { name: 'Lens & Light Studio', sector: 'electronics', district: 'Gasabo', address: 'Kimihurura', hours: 'Mon to Sat, 9:00 to 18:00', about: 'Cameras, lenses and lighting for photographers and video makers.', products: [
    ['Cameras', 'Sony A7 III body', 1850000, 'once', { brand: 'Sony', condition: 'used' }], ['Cameras', 'DJI Mini 3 drone', 780000, 'once', { brand: 'DJI', condition: 'new' }], ['Gaming', 'Nintendo Switch OLED', 480000, 'once', { brand: 'Nintendo', condition: 'new' }]] },
  // Furniture and home
  { name: 'Nyabugogo Furniture Mart', sector: 'furniture', district: 'Nyarugenge', address: 'Nyabugogo, furniture lane', hours: 'Every day, 7:00 to 19:00', about: 'Locally made furniture at workshop prices, delivered in Kigali.', products: [
    ['Living room', '7-seater sofa set', 980000, 'once', { condition: 'new', featured: true }], ['Bedroom', 'Double bed 5×6 with drawers', 350000, 'once', { condition: 'new' }],
    ['Kitchen & dining', 'Dining table for six', 420000, 'once', { condition: 'new' }], ['Outdoor', 'Garden bench, eucalyptus', 85000, 'once', { condition: 'new' }], ['Custom made', 'Built-in wardrobe, per metre', 180000, 'once', { stock: 'made_to_order', description: 'Measured at your home, ready in two weeks.' }]] },
  { name: 'Casa Décor Kigali', sector: 'home-kitchen', district: 'Gasabo', address: 'Kimironko market road', hours: 'Mon to Sat, 9:00 to 19:00', about: 'Bedding, kitchenware and décor, including baskets woven by Rwandan cooperatives.', products: [
    ['Home décor', 'Agaseke basket set of three', 45000, 'once', { condition: 'new', featured: true }], ['Bedding & bath', 'Cotton bed sheets, queen', 38000, 'once', { condition: 'new' }],
    ['Kitchen & cookware', 'Non-stick pot set, 8 pieces', 75000, 'once', { condition: 'new' }], ['Lighting', 'Rattan pendant lamp', 32000, 'once', { condition: 'new' }], ['Storage', 'Plastic storage boxes, set of 5', 22000, 'once', { condition: 'new' }]] },
  // Fashion and beauty
  { name: 'Kitenge House', sector: 'fashion', district: 'Nyarugenge', address: 'Nyamirambo, KN 2 Ave', plan: 'pro', hours: 'Mon to Sat, 9:00 to 20:00', about: 'African print clothing made to measure in our Nyamirambo workshop.', products: [
    ['Women\'s clothing', 'Kitenge wrap dress', 35000, 'once', { condition: 'new', featured: true }], ['Men\'s clothing', 'Kitenge shirt, short sleeves', 25000, 'once', { condition: 'new' }],
    ['Traditional wear', 'Mushanana, made to measure', 120000, 'once', { condition: 'new', stock: 'made_to_order' }], ['Bags', 'Kitenge tote bag', 15000, 'once', { condition: 'new', tiers: [[20, 12000]] }], ['Kids\' clothing', 'Kids\' kitenge outfit', 18000, 'once', { condition: 'new' }]] },
  { name: 'Urban Kicks', sector: 'fashion', district: 'Gasabo', address: 'Kigali Heights', hours: 'Every day, 10:00 to 21:00', about: 'Original sneakers, watches and streetwear.', products: [
    ['Shoes', 'Nike Air Force 1', 135000, 'once', { brand: 'Nike', condition: 'new' }], ['Shoes', 'Adidas Samba', 120000, 'once', { brand: 'Adidas', condition: 'new' }], ['Watches & jewellery', 'Casio G-Shock', 95000, 'once', { brand: 'Casio', condition: 'new' }]] },
  { name: 'Glow Beauty Rwanda', sector: 'health-beauty', district: 'Kicukiro', address: 'Kicukiro centre', hours: 'Mon to Sat, 9:00 to 20:00', about: 'Skincare, hair and fragrance, with products made in Rwanda.', products: [
    ['Skincare & make-up', 'Shea butter body cream', 9000, 'once', { condition: 'new', featured: true }], ['Hair & wigs', 'Human hair wig, 16″', 180000, 'once', { condition: 'new' }], ['Fragrances', 'Eau de parfum 100 ml', 65000, 'once', { condition: 'new' }], ['Personal care', 'Natural soap, pack of 6', 7500, 'once', { condition: 'new', tiers: [[20, 6500]] }]] },
  { name: 'MediCare Supplies', sector: 'health-beauty', district: 'Nyarugenge', address: 'Muhima', hours: 'Mon to Sat, 8:00 to 18:00', about: 'Medical supplies for clinics, pharmacies and homes.', products: [
    ['Medical supplies', 'Blood pressure monitor', 38000, 'once', { brand: 'Omron', condition: 'new' }], ['Medical supplies', 'Surgical gloves, box of 100', 7000, 'once', { condition: 'new', minOrder: 5, tiers: [[50, 6000]] }]] },
  // Kids, sports, hobbies, pets, office
  { name: 'Little Stars Baby Shop', sector: 'baby-kids', district: 'Gasabo', address: 'Kimironko', hours: 'Every day, 9:00 to 20:00', about: 'Everything for babies and small children, delivered the same day in Kigali.', products: [
    ['Baby gear', 'Travel system: stroller and car seat', 320000, 'once', { condition: 'new', featured: true }], ['Diapers & feeding', 'Diapers, size 4, 64 pieces', 18000, 'once', { condition: 'new', tiers: [[10, 16500]] }],
    ['Toys & games', 'Wooden building blocks', 25000, 'once', { condition: 'new' }], ['Learning & school', 'School bag with lunch box', 22000, 'once', { condition: 'new' }]] },
  { name: 'FitLife Sports', sector: 'sports', district: 'Kicukiro', address: 'Kicukiro, near Amahoro stadium road', hours: 'Mon to Sat, 9:00 to 19:00', about: 'Gym equipment, bicycles and team kits.', products: [
    ['Fitness & gym', 'Adjustable dumbbells, 2 × 24 kg', 260000, 'once', { condition: 'new' }], ['Bicycles', 'Road bike, aluminium', 650000, 'once', { condition: 'new', featured: true }],
    ['Football & team sports', 'Team kit, 15 shirts and shorts', 225000, 'once', { condition: 'new', minOrder: 1 }], ['Camping & outdoor', 'Hiking backpack 45 L', 70000, 'once', { condition: 'new' }]] },
  { name: 'Ikirezi Bookshop', sector: 'hobbies', district: 'Gasabo', address: 'Kacyiru', hours: 'Mon to Sat, 8:30 to 19:00', about: 'Books in Kinyarwanda, English and French, plus art supplies.', products: [
    ['Books', 'Rwandan history, illustrated', 28000, 'once', { condition: 'new' }], ['Art & crafts', 'Acrylic paint set, 24 colours', 22000, 'once', { condition: 'new' }], ['Musical instruments', 'Inanga, hand made', 90000, 'once', { condition: 'new', featured: true }]] },
  { name: 'Paws & Claws', sector: 'pets', district: 'Gasabo', address: 'Kibagabaga', hours: 'Mon to Sat, 9:00 to 18:00', about: 'Pet food, accessories and grooming.', products: [
    ['Pet food & supplies', 'Dry dog food 15 kg', 75000, 'once', { brand: 'Royal Canin', condition: 'new' }], ['Pet food & supplies', 'Cat litter 10 L', 15000, 'once', { condition: 'new' }]] },
  { name: 'School & Office Depot', sector: 'office', district: 'Nyarugenge', address: 'Downtown, Rue du Commerce', hours: 'Mon to Sat, 8:00 to 18:00', about: 'Stationery and school supplies, wholesale for schools and offices.', products: [
    ['Stationery', 'A4 paper, box of 5 reams', 32000, 'once', { condition: 'new', minOrder: 2, tiers: [[20, 30000], [100, 28500]] }], ['School supplies', 'Exercise books, pack of 24', 9600, 'once', { condition: 'new', tiers: [[50, 8800]] }],
    ['Office supplies', 'Office desk organiser', 14000, 'once', { condition: 'new' }]] },
  // Groceries, agriculture, energy, building, industrial
  { name: 'Fresh Farm Rwanda', sector: 'groceries', district: 'Kicukiro', address: 'Gikondo', hours: 'Every day, 6:00 to 20:00', about: 'Fresh produce from farms in Musanze and Rwamagana, delivered next morning.', products: [
    ['Fresh produce', 'Irish potatoes, 50 kg bag', 32000, 'bag', { minOrder: 1, featured: true }], ['Fresh produce', 'Avocados, box of 40', 16000, 'once'], ['Rice, flour & staples', 'Rice, 25 kg', 38000, 'bag', { tiers: [[10, 36000]] }],
    ['Beverages', 'Rwandan coffee beans, 1 kg', 18000, 'kg', { brand: 'Maraba' }], ['Packaged food & snacks', 'Honey, 1 kg jar', 12000, 'once']] },
  { name: 'AgroDealer Bugesera', sector: 'agriculture', district: 'Bugesera', address: 'Nyamata', hours: 'Mon to Sat, 7:00 to 18:00', about: 'Seeds, fertiliser and farm tools, with advice from our agronomist.', products: [
    ['Seeds & seedlings', 'Hybrid maize seed, 10 kg', 28000, 'once', { condition: 'new' }], ['Fertiliser & crop care', 'NPK 17-17-17, 50 kg', 46000, 'bag', { condition: 'new', minOrder: 1, featured: true }],
    ['Animal feed', 'Layers mash, 50 kg', 31000, 'bag', { condition: 'new' }], ['Farm tools & machinery', 'Knapsack sprayer 16 L', 35000, 'once', { condition: 'new' }], ['Livestock & poultry', 'Day-old chicks, layers', 1200, 'piece', { minOrder: 100 }]] },
  { name: 'SunPower Rwanda', sector: 'energy', district: 'Gasabo', address: 'Kinyinya', plan: 'pro', hours: 'Mon to Sat, 8:00 to 18:00', about: 'Solar systems for homes, schools and farms, installed with a 5-year warranty.', products: [
    ['Solar panels & kits', 'Home solar kit, 1 kW installed', 2200000, 'once', { condition: 'new', featured: true, description: 'Panels, inverter, batteries and installation.' }],
    ['Batteries & inverters', 'Lithium battery 5 kWh', 1650000, 'once', { condition: 'new' }], ['Generators', 'Diesel generator 10 kVA', 3400000, 'once', { condition: 'new' }], ['Gas & cooking fuel', 'Cooking gas refill, 12 kg', 21000, 'once']] },
  { name: 'Ubaka Hardware', sector: 'construction', district: 'Gasabo', address: 'Kinyinya', hours: 'Mon to Sat, 7:00 to 19:00', about: 'Building materials and tools, delivered to your site.', products: [
    ['Cement & blocks', 'Concrete blocks, 15 cm', 650, 'piece', { minOrder: 500, featured: true, tiers: [[2000, 600]] }], ['Tiles & finishes', 'Floor tiles 60×60, per m²', 13500, 'sqm', { condition: 'new', minOrder: 20 }],
    ['Plumbing & electrical', 'PVC pipe 4″, 6 m', 18000, 'piece', { condition: 'new' }], ['Building services', 'House plans and building permit help', null, 'service', { description: 'Architect plans and the Kigali building permit file.' }]] },
  { name: 'Kigali Pack & Print', sector: 'industrial', district: 'Kicukiro', address: 'Kigali Special Economic Zone', hours: 'Mon to Fri, 8:00 to 17:00', about: 'Packaging, labels and printing for small manufacturers.', products: [
    ['Packaging & printing', 'Printed paper bags, 1,000 pieces', 180000, 'once', { minOrder: 1, tiers: [[5, 165000]] }], ['Safety & workwear', 'Reflective vests, pack of 10', 25000, 'once', { condition: 'new' }],
    ['Shop & restaurant equipment', 'Commercial deep fryer', 850000, 'once', { condition: 'new' }]] },
  // Services
  { name: 'Sparkle Cleaning Services', sector: 'services', district: 'Gasabo', address: 'Remera', hours: 'Every day, 7:00 to 19:00', about: 'Home and office cleaning by trained, insured staff.', products: [
    ['Cleaning', 'Deep clean, 3-bedroom house', 60000, 'service', { featured: true }], ['Cleaning', 'Office cleaning, monthly', 250000, 'service'], ['Moving & delivery', 'House move within Kigali', 150000, 'service']] },
  { name: 'Ihuriro Events', sector: 'services', district: 'Nyarugenge', address: 'Nyamirambo', hours: 'Mon to Sat, 9:00 to 18:00', about: 'Weddings and events: decoration, chairs, tents and sound.', products: [
    ['Events & catering', 'Wedding decoration package', 1200000, 'service', { featured: true }], ['Events & catering', 'Tent for 200 guests', 300000, 'day'], ['Lessons & training', 'Kinyarwanda lessons, 10 hours', 80000, 'service']] },
];

const MENU: [string, string, number, string][] = [['Meals', 'Brochettes and fries', 5000, 'plate'], ['Meals', 'Fish and green bananas', 8000, 'plate'], ['Meals', 'Chicken and chapati', 7000, 'plate'], ['Meals', 'Rice, beans and vegetables', 3500, 'plate'], ['Meals', 'Pizza margherita', 9000, 'once'], ['Drinks', 'Fresh mango juice', 2500, 'once'], ['Drinks', 'Rwandan coffee', 2000, 'once'], ['Catering', 'Buffet for 20 people', 120000, 'once']];
const RESTAURANTS: { name: string; district: string; address: string; about: string; food: FoodSettings; dishes: number[] }[] = [
  { name: 'Inzozi Grill', district: 'Kicukiro', address: 'Kicukiro, KK 15 Rd', about: 'Charcoal-grilled meat and fish, open late.', food: { opens: '11:00', closes: '01:00', closedDays: [], pickup: true, delivery: true, districts: ['Kicukiro', 'Gasabo'], fee: 1500, mins: 40, minOrder: 6000, payNow: true }, dishes: [0, 1, 2, 5, 6] },
  { name: 'Mama Africa Kitchen', district: 'Nyarugenge', address: 'Nyamirambo, KN 2 Ave', about: 'Home-style Rwandan lunch buffet and catering.', food: { opens: '07:00', closes: '21:00', closedDays: [0], pickup: true, delivery: true, districts: ['Nyarugenge'], fee: 1000, mins: 30, minOrder: 3500, payNow: false }, dishes: [3, 1, 6, 7] },
  { name: 'Lakeside Pizzeria', district: 'Rubavu', address: 'Gisenyi beach road', about: 'Wood-fired pizza on Lake Kivu.', food: { opens: '12:00', closes: '23:00', closedDays: [1], pickup: true, delivery: false, districts: [], fee: 0, mins: 25, minOrder: 0, payNow: true }, dishes: [4, 5, 6] },
  { name: 'Volcano Café', district: 'Musanze', address: 'Musanze town centre', about: 'Breakfast, coffee and lunch before or after your trek.', food: { opens: '06:30', closes: '20:00', closedDays: [], pickup: true, delivery: true, districts: ['Musanze'], fee: 1000, mins: 30, minOrder: 4000, payNow: true }, dishes: [6, 5, 2, 3] },
];

const HOTELS: { name: string; district: string; address: string; about: string; plan?: string; rooms: [string, number, number][]; extras?: Prod[] }[] = [
  { name: 'Kigali Hills Hotel', district: 'Gasabo', address: 'Kacyiru, KG 7 Ave', plan: 'pro', about: 'Business hotel near the Convention Centre with a pool and airport shuttle.', rooms: [['Standard room, king bed', 120000, 2], ['Executive suite', 240000, 3], ['Family room', 180000, 4]], extras: [['Conference & events', 'Meeting room, up to 40 people', 350000, 'day']] },
  { name: 'Nyamirambo Guesthouse', district: 'Nyarugenge', address: 'Nyamirambo, KN 101 St', about: 'Friendly guesthouse with a rooftop terrace in Kigali\'s liveliest neighbourhood.', rooms: [['Double room, shared bathroom', 28000, 2], ['Double room, private bathroom', 38000, 2]] },
  { name: 'Airport Lodge Kanombe', district: 'Kicukiro', address: 'Kanombe, 5 minutes from the airport', about: 'Quiet rooms for early flights, with free airport transfers.', rooms: [['Twin room', 55000, 2], ['Double room', 60000, 2]] },
  { name: 'Virunga Gorilla Lodge', district: 'Musanze', address: 'Kinigi, near the park headquarters', plan: 'pro', about: 'Stone cottages with fireplaces and views of the volcanoes.', rooms: [['Volcano-view cottage', 320000, 2], ['Family cottage', 450000, 4]], extras: [['Packages & tours', 'Golden monkey trek with transport', 180000, 'once']] },
  { name: 'Musanze Town Inn', district: 'Musanze', address: 'Musanze town centre', about: 'Simple, clean rooms close to the bus park and restaurants.', rooms: [['Single room', 30000, 1], ['Double room', 42000, 2]] },
  { name: 'Kivu Sands Resort', district: 'Rubavu', address: 'Gisenyi beach', plan: 'pro', about: 'Beachfront resort on Lake Kivu with a spa and water sports.', rooms: [['Garden room', 140000, 2], ['Lake-view suite', 260000, 3]], extras: [['Restaurant & bar', 'Sunset dinner on the beach', 70000, 'once']] },
  { name: 'Kibuye Bay Lodge', district: 'Karongi', address: 'Kibuye, on the bay', about: 'Lodge on the water with boat trips to the islands.', rooms: [['Bay-view room', 95000, 2], ['Family bungalow', 160000, 5]], extras: [['Packages & tours', 'Island boat tour', 45000, 'once']] },
  { name: 'Akagera Safari Camp', district: 'Kayonza', address: 'Near the Akagera park gate', plan: 'pro', about: 'Tented camp at the edge of Akagera National Park.', rooms: [['Luxury safari tent', 380000, 2], ['Family tent', 520000, 4]], extras: [['Packages & tours', 'Game drive, full day', 250000, 'once']] },
  { name: 'Nyungwe Forest Retreat', district: 'Nyamasheke', address: 'Gisakura tea estate', about: 'Cottages in the tea plantations, minutes from the forest and its canopy walk.', rooms: [['Tea-estate cottage', 210000, 2], ['Forest suite', 290000, 3]], extras: [['Packages & tours', 'Chimpanzee trek with guide', 120000, 'once']] },
  { name: 'Huye Heritage Hotel', district: 'Huye', address: 'Near the Ethnographic Museum', about: 'Calm hotel in Rwanda\'s university town.', rooms: [['Standard double', 50000, 2], ['Twin room', 50000, 2]] },
];

const PENDING_BIZ: [string, string, string][] = [['Rubavu Fish Traders', 'groceries', 'Rubavu'], ['Kigali Tile Centre', 'construction', 'Gasabo'], ['Bright Minds Academy', 'services', 'Kicukiro'], ['Eastern Motors', 'vehicle', 'Rwamagana']];

const REVIEW_GOOD = ['Spotless, exactly like the listing, and the host answered every message within minutes.', 'Great location and a very comfortable bed. We would stay again.', 'Quiet and clean with hot water all day. Check-in was easy.', 'Lovely view and friendly staff. Breakfast was excellent.', 'Perfect for a weekend away. Everything worked and the host gave great tips.', 'Very good value. Wi-Fi was fast enough for video calls.'];
const REVIEW_OK = ['Good place overall. The road up is rough after rain, so plan for that.', 'Nice room, but the walls are thin and it was noisy on Saturday night.', 'Comfortable stay. Hot water took a while in the mornings.'];
const HOST_NOTES = ['A pleasure to host. Left everything tidy.', 'Great communication and respected the house rules.', 'Welcome back any time.'];

export async function seedMarket(db: LibSQLDatabase<typeof s>) {
  if ((await db.select({ id: s.listings.id }).from(s.listings).where(eq(s.listings.ref, 'H-3001')).limit(1)).length) { console.log('[seed-market] already applied'); return; }
  const passwordHash = await hashPassword(DEV_PASSWORD);
  const ids = new Map<string, string>();
  const userId = async (username: string, name?: string, role = 'USER') => {
    if (ids.has(username)) return ids.get(username)!;
    const [ex] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.username, username)).limit(1);
    const id = ex?.id ?? (await db.insert(s.users).values({ username, passwordHash, name: name ?? username, phone: '+2507885' + String(10000 + ids.size).slice(-5), role }).returning())[0].id;
    ids.set(username, id); return id;
  };
  for (const [u, n] of PEOPLE) await userId(u, n);
  for (const [i, [u, n, d]] of ([['emile', 'Emile Ndayambaje', 'Musanze'], ['rose', 'Rose Mukarugwiza', 'Huye'], ['david', 'David Nsengiyumva', 'Rubavu'], ['honorine', 'Honorine Umubyeyi', 'Rwamagana']] as const).entries()) {
    const id = await userId(u, n, 'AGENT');
    await db.insert(s.agents).values({ userId: id, code: `AG-${u.slice(0, 2).toUpperCase()}${10 + i}`, district: d, status: i < 3 ? 'APPROVED' : 'PENDING' }).onConflictDoNothing();
  }

  // Listings.
  const ls = listings();
  const nameOf = new Map(PEOPLE);
  for (const x of ls) {
    const status = x.status ?? 'LIVE';
    const published = status === 'LIVE' ? new Date(Date.now() - Math.min(x.ago ?? 1, 55) * DAY) : null; // under the 60-day listing life, so nothing is born expired
    const views = status === 'LIVE' ? int(15, 900) : 0;
    const [row] = await db.insert(s.listings).values({ ref: x.ref, ownerId: await userId(x.owner), category: x.category, mode: x.mode, title: x.title, description: x.description, district: x.district, sector: x.sector,
      price: x.price, priceUnit: x.unit ?? 'once', maxGuests: x.maxGuests ?? null, minNights: x.minNights ?? null, cancelPolicy: x.cancel ?? null, bedrooms: x.bedrooms, bathrooms: x.bathrooms, sizeSqm: x.sizeSqm, attrs: JSON.stringify(x.attrs ?? {}),
      contactName: (nameOf.get(x.owner) ?? x.owner).split(' ')[0], contactPhone: '+2507885' + String(20000 + ls.indexOf(x)).slice(-5), status, verified: !!x.verified && status === 'LIVE', verifiedAt: x.verified ? published : null, publishedAt: published,
      expiresAt: published ? new Date(published.getTime() + 60 * DAY) : null, plan: x.deal ? 'premium' : 'standard', tag: x.deal?.[0] ?? null, promotedUntil: x.deal ? new Date(Date.now() + x.deal[1] * DAY) : null,
      views, calls: Math.floor(views / int(12, 30)), whatsapps: Math.floor(views / int(8, 20)), needsInfoNote: status === 'NEEDS_INFO' ? 'Please send a photo of the registration card or the title deed.' : null }).returning();
    if (status === 'PENDING_VISIT') await db.insert(s.visits).values({ listingId: row.id, slot: `${new Date(Date.now() + int(1, 4) * DAY).toISOString().slice(0, 10)} ${pick(['09:00-11:00', '11:00-13:00', '14:00-16:00'])}`, meetAt: `${x.district} sector office` });
  }

  // Stores, hotels and restaurants (approved and verified), each with an owner login: the slug without dashes.
  let pref = 30001;
  const addBiz = async (b: { name: string; sector: string; district: string; address: string; about: string; hours: string; plan?: string; food?: FoodSettings }, products: Prod[]) => {
    const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const owner = await userId(slug.replace(/-/g, '').slice(0, 20), b.name);
    const [biz] = await db.insert(s.businesses).values({ ownerId: owner, slug, name: b.name, legalName: b.name + ' Ltd', sector: b.sector, district: b.district, address: b.address, phone: '+2507886' + String(pref).slice(-5), about: b.about, hours: b.hours,
      tin: String(110000000 + pref), applicantRole: 'Owner', status: 'APPROVED', verified: true, plan: b.plan ?? 'free', reviewNote: 'Approved (demo).', reviewedAt: new Date(Date.now() - int(10, 120) * DAY), food: JSON.stringify(b.food ?? {}), views: int(40, 1500), calls: int(2, 60), whatsapps: int(5, 120) }).returning();
    for (const [category, title, price, unit, x = {}] of products)
      await db.insert(s.products).values({ ref: 'P-' + pref++, businessId: biz.id, sector: category === 'Plots' ? 'land' : b.sector, category, title, price, priceUnit: unit ?? 'once', maxGuests: x.maxGuests ?? null, minNights: x.minNights ?? null, cancelPolicy: x.maxGuests ? 'moderate' : null,
        description: x.description ?? '', brand: x.brand, condition: x.condition, minOrder: x.minOrder, stock: x.stock ?? 'in_stock', specs: JSON.stringify(x.specs ?? []), tiers: JSON.stringify(x.tiers ?? []), featured: !!x.featured, views: int(10, 600), enquiries: int(0, 40),
        createdAt: new Date(Date.now() - int(1, 60) * DAY) });
    return biz;
  };
  for (const b of STORES) await addBiz(b, b.products);
  for (const h of HOTELS) await addBiz({ ...h, sector: 'hotels', hours: 'Reception open 24 hours' }, [...h.rooms.map(([t, p, g]): Prod => ['Rooms', t, p, 'night', { maxGuests: g, minNights: 1, description: 'Breakfast included. Free Wi-Fi.', featured: g === 2 && p > 200000 }]), ...(h.extras ?? [])]);
  for (const r of RESTAURANTS) await addBiz({ ...r, sector: 'restaurants', hours: `Every day, ${r.food.opens} to ${r.food.closes}` }, r.dishes.map((i): Prod => { const [c, t, p, u] = MENU[i]; return [c, t, p, u, { minOrder: c === 'Catering' ? 1 : undefined }]; }));
  for (const [name, sector, district] of PENDING_BIZ) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await db.insert(s.businesses).values({ ownerId: await userId(slug.replace(/-/g, '').slice(0, 20), name), slug, name, legalName: name + ' Ltd', businessType: 'company', tin: String(120000000 + pref++), applicantRole: 'Owner', sector, district, address: `${district} centre`, phone: '+250788700000', about: 'Application waiting for review.', status: 'PENDING' });
  }

  // Live auctions with bids, spread from one hour to a week, plus two waiting for the winner to pay.
  const bidders = PEOPLE.map(([u]) => u).concat(['aline', 'eric', 'claire', 'sandrine']);
  const auctionable = (await db.select({ id: s.listings.id, ref: s.listings.ref, seller: s.listings.ownerId, title: s.listings.title, price: s.listings.price, category: s.listings.category }).from(s.listings)
    .where(inArray(s.listings.ref, ls.filter((x) => x.mode === 'sale' && !x.status && !x.deal && x.price).map((x) => x.ref)))).filter((r) => r.category !== 'home').slice(0, 30);
  const prods = (await db.select({ id: s.products.id, seller: s.businesses.ownerId, title: s.products.title, price: s.products.price, unit: s.products.priceUnit, sector: s.products.sector }).from(s.products).innerJoin(s.businesses, eq(s.businesses.id, s.products.businessId))
    .where(inArray(s.products.sector, ['electronics', 'furniture', 'fashion', 'sports', 'hobbies', 'vehicle', 'baby-kids']))).filter((p) => p.unit === 'once' && p.price && p.price > 20000);
  const items = [...auctionable.filter((_, i) => i % 2 === 0).map((r) => ({ kind: 'listing' as const, ...r })), ...prods.filter((_, i) => i % 3 === 0).map((p) => ({ kind: 'product' as const, ...p }))].slice(0, 26);
  let aref = 600101;
  for (const [i, it] of items.entries()) {
    if (!it.seller || !it.price) continue;
    const worth = it.price, start = round(worth * 0.7, 1000), days = pick([3, 5, 7, 7, 10]);
    const awaiting = i >= items.length - 2;
    const endsInMin = awaiting ? -int(60, 600) : [70, 150, 400, 900, 1500, 2600, 4200, 6000, 8000, 11000][i % 10] + int(0, 60);
    const endsAt = new Date(Date.now() + endsInMin * 6e4), startsAt = new Date(endsAt.getTime() - days * DAY);
    const [a] = await db.insert(s.auctions).values({ ref: 'A-' + aref++, itemKind: it.kind, itemId: it.id, sellerId: it.seller, title: it.title, startPrice: start, reserve: i % 4 === 1 ? round(worth * 0.95, 1000) : null,
      buyNow: i % 3 === 0 ? round(worth * 1.1, 1000) : null, durationDays: days, startsAt, endsAt, status: 'LIVE', price: start, createdAt: startsAt, updatedAt: startsAt }).returning();
    await db.insert(s.auctionEvents).values({ auctionId: a.id, status: 'LIVE', note: 'Demo auction (seed).', actor: 'system', createdAt: startsAt });
    const n = i % 5 === 4 ? 0 : int(1, 7);
    let max = start;
    for (let k = 0; k < n; k++) {
      max = round(max * (1 + 0.03 + rnd() * 0.08), 1000);
      const who = await userId(pick(bidders));
      if (who === it.seller) continue;
      await db.insert(s.bids).values({ auctionId: a.id, bidderId: who, maxAmount: max, createdAt: new Date(startsAt.getTime() + (k + 1) * ((Date.now() - startsAt.getTime()) / (n + 1))) });
    }
    for (let k = 0; k < int(0, 4); k++) await db.insert(s.watches).values({ userId: await userId(pick(bidders)), auctionId: a.id }).onConflictDoNothing();
    const bids = await db.select().from(s.bids).where(eq(s.bids.auctionId, a.id));
    const ranks = standings(bids), price = priceFrom(a, ranks);
    const ended = awaiting && ranks[0];
    await db.update(s.auctions).set({ price, bidCount: bids.length, bidders: ranks.length, leaderId: ranks[0]?.bidderId ?? null, leaderMax: ranks[0]?.max ?? null,
      ...(ended ? { status: 'AWAITING_PAYMENT', outcome: 'sold', winnerId: ranks[0].bidderId, winningPrice: price, endedAt: endsAt, payBy: new Date(endsAt.getTime() + 48 * 3.6e6) } : {}) }).where(eq(s.auctions.id, a.id));
    if (ended) await db.insert(s.auctionEvents).values({ auctionId: a.id, status: 'AWAITING_PAYMENT', note: `Auction ended. Won for RWF ${price.toLocaleString('en-US')}.`, actor: 'system', createdAt: endsAt });
    if (it.kind === 'listing') await db.update(s.listings).set({ price, priceUnit: 'once' }).where(eq(s.listings.id, it.id));
    else await db.update(s.products).set({ price, priceUnit: 'once' }).where(eq(s.products.id, it.id));
  }

  // Past stays with two-way reviews, so ratings show on most stays (3+ reviews gives the ★ average), and some booked nights ahead.
  const stayL = await db.select({ id: s.listings.id, host: s.listings.ownerId, price: s.listings.price }).from(s.listings).where(inArray(s.listings.ref, ls.filter((x) => x.unit === 'night').map((x) => x.ref)));
  const stayP = await db.select({ id: s.products.id, host: s.businesses.ownerId, price: s.products.price }).from(s.products).innerJoin(s.businesses, eq(s.businesses.id, s.products.businessId)).where(eq(s.products.priceUnit, 'night'));
  const stays = [...stayL.map((x) => ({ kind: 'listing' as const, ...x })), ...stayP.filter((p) => p.price).map((x) => ({ kind: 'product' as const, ...x }))];
  const iso = (n: number) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
  let bk = 300101;
  for (const [si, st] of stays.entries()) {
    if (!st.host || !st.price) continue;
    const count = si % 4 === 3 ? 1 : int(2, 5);
    for (let k = 0; k < count; k++) {
      const guest = await userId(pick(bidders)); if (guest === st.host) continue;
      const nights = int(1, 4), ago = 10 + k * 21 + int(0, 12), subtotal = st.price * nights, guestFee = Math.round(subtotal * 0.1), hostFee = Math.round(subtotal * 0.03);
      const out = new Date(Date.now() - (ago - nights) * DAY);
      const [b] = await db.insert(s.bookings).values({ ref: 'BK-' + bk++, itemKind: st.kind, itemId: st.id, guestId: guest, hostId: st.host, checkin: iso(-ago), checkout: iso(-ago + nights), nights, guests: 2, nightly: st.price, subtotal, guestFee, hostFee, feeModel: 'split',
        total: subtotal + guestFee, payout: subtotal - hostFee, policy: 'moderate', guestPhone: '+250788000012', method: 'MTN_MOMO', payoutPhone: '+250788000011', payoutMethod: 'MTN_MOMO', status: 'COMPLETED', payoutAmount: subtotal - hostFee, payoutStatus: 'PAID', payoutRef: 'SEED',
        createdAt: new Date(Date.now() - (ago + 7) * DAY), updatedAt: out }).returning();
      await db.insert(s.stayBlocks).values({ itemKind: st.kind, itemId: st.id, start: iso(-ago), end: iso(-ago + nights), kind: 'booked', bookingId: b.id, note: b.ref });
      await db.insert(s.bookingEvents).values({ bookingId: b.id, status: 'COMPLETED', note: 'Demo stay (seed).', actor: 'system', createdAt: out });
      const rating = rnd() < 0.78 ? 5 : 4;
      const scores = (n: number, keys: string[]) => JSON.stringify(Object.fromEntries(keys.map((key, i) => [key, i === 4 && n === 4 ? 4 : i === 2 && n === 4 ? 3 : n])));
      await db.insert(s.reviews).values({ bookingId: b.id, by: 'guest', authorId: guest, subjectId: st.host, itemKind: st.kind, itemId: st.id, rating, scores: scores(rating, ['cleanliness', 'accuracy', 'checkin', 'communication', 'location', 'value']),
        comment: rating === 5 ? pick(REVIEW_GOOD) : pick(REVIEW_OK), status: 'PUBLISHED', publishedAt: out, createdAt: out });
      await db.insert(s.reviews).values({ bookingId: b.id, by: 'host', authorId: st.host, subjectId: guest, itemKind: st.kind, itemId: st.id, rating: 5, scores: scores(5, ['cleanliness', 'communication', 'rules']), comment: pick(HOST_NOTES), status: 'PUBLISHED', publishedAt: out, createdAt: out });
    }
    if (si % 3 === 0) { const from = int(3, 40); await db.insert(s.stayBlocks).values({ itemKind: st.kind, itemId: st.id, start: iso(from), end: iso(from + int(2, 5)), kind: 'blocked', note: 'Seed' }); }
  }

  // Saved items for the demo buyers, so the hallway's Saved row and Account → Favourites have something.
  const liveL = await db.select({ id: s.listings.id }).from(s.listings).where(inArray(s.listings.ref, ls.filter((x) => !x.status).map((x) => x.ref)));
  const someP = (await db.select({ id: s.products.id }).from(s.products)).filter((_, i) => i % 9 === 0);
  for (const u of ['aline', 'eric', 'claire']) {
    const uid = await userId(u);
    for (let k = 0; k < 6; k++) await db.insert(s.favorites).values({ userId: uid, listingId: pick(liveL).id }).onConflictDoNothing();
    for (let k = 0; k < 3; k++) await db.insert(s.productFavorites).values({ userId: uid, productId: pick(someP).id }).onConflictDoNothing();
  }

  // Requests for the call centre, in every state.
  const RQ: [string, string, string, number, string][] = [['rent', 'home', 'Kicukiro', 500000, '2-bedroom house with parking.'], ['buy', 'vehicle', 'Gasabo', 12000000, 'Toyota RAV4 or Nissan X-Trail, 2014 or newer.'], ['buy', 'land', 'Bugesera', 15000000, 'Plot for a family house near the new airport.'],
    ['rent', 'commercial-space', 'Nyarugenge', 800000, 'Shop on a busy street downtown.'], ['buy', 'electronics', 'Gasabo', 900000, 'Laptop for video editing.'], ['rent', 'home', 'Musanze', 300000, 'Furnished flat for six months.'], ['buy', 'furniture', 'Kicukiro', 1200000, 'Full furniture for a 3-bedroom house.'],
    ['buy', 'agriculture', 'Nyagatare', 3000000, 'Ten dairy cows.'], ['buy', 'construction', 'Gasabo', 5000000, 'Cement and iron sheets for a house, delivered.'], ['rent', 'vehicle', 'Rubavu', 400000, 'Minibus for a wedding, two days.'], ['rent', 'home', 'Gasabo', 1500000, 'House for an NGO office.'], ['buy', 'home', 'Kicukiro', 70000000, '3-bedroom house, payment plan.']];
  const states = ['NEW', 'NEW', 'SEARCHING', 'MATCHED', 'CALLED_BACK', 'CLOSED'];
  for (const [i, [mode, category, district, budgetMax, description]] of [...RQ, ...RQ].entries()) {
    const [, name] = PEOPLE[(i * 7) % PEOPLE.length];
    const [c] = await db.insert(s.requests).values({ ref: 'R-' + (3100 + i), name, phone: '+2507887' + String(10000 + i).slice(-5), mode, category, district, budgetMax: round(budgetMax * (0.8 + rnd() * 0.4), 10000), description, status: states[i % states.length],
      source: pick(['website', 'agent', 'walkin']), createdAt: new Date(Date.now() - int(0, 20) * DAY - int(0, 20) * 3.6e6) }).returning();
    await db.insert(s.requestEvents).values({ requestId: c.id, status: 'NEW', note: 'Request received' });
  }

  // A few open reports for Trust → Listings & reports.
  for (const [i, reason] of ['Price looks too low, possible scam', 'Same car posted twice', 'Phone number in the description'].entries()) await db.insert(s.reports).values({ listingId: liveL[i * 5].id, reason });
  console.log(`[seed-market] added ${ls.length} listings, ${STORES.length + HOTELS.length + RESTAURANTS.length} businesses, auctions, stays with reviews, saved items and requests.`);
}

if (process.argv[1]?.endsWith('seed-market.ts')) {
  (async () => {
    const { createClient } = await import('@libsql/client');
    const { drizzle } = await import('drizzle-orm/libsql');
    await seedMarket(drizzle(createClient({ url: process.env.DATABASE_URL || 'file:./dev.db', authToken: process.env.DATABASE_AUTH_TOKEN }), { schema: s }));
  })();
}
