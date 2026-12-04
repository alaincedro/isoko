// Single source of truth for business rules. Prices and policies are decisions, change them here.
export const SITE = { name: 'IsokoX', tagline: 'Buy, sell and rent across Rwanda' };

export const DISTRICTS = [
  'Gasabo','Kicukiro','Nyarugenge',
  'Burera','Gakenke','Gicumbi','Musanze','Rulindo',
  'Gisagara','Huye','Kamonyi','Muhanga','Nyamagabe','Nyanza','Nyaruguru','Ruhango',
  'Bugesera','Gatsibo','Kayonza','Kirehe','Ngoma','Nyagatare','Rwamagana',
  'Karongi','Ngororero','Nyabihu','Nyamasheke','Rubavu','Rusizi','Rutsiro',
] as const;

/** The five provinces and their districts, in the order of DISTRICTS (the Stays menu lists every district by province). */
export const PROVINCES: { name: string; districts: readonly string[] }[] = [
  { name: 'Kigali City', districts: DISTRICTS.slice(0, 3) }, { name: 'Northern', districts: DISTRICTS.slice(3, 8) }, { name: 'Southern', districts: DISTRICTS.slice(8, 16) },
  { name: 'Eastern', districts: DISTRICTS.slice(16, 23) }, { name: 'Western', districts: DISTRICTS.slice(23, 30) },
];

// Categories live in the database (Admin → Categories). See src/lib/catalog.ts.

// The two doors (Trade Me, Airbnb): Market (buy, rent by the month, auctions, stores) and Stays (nightly and daily lets,
// hotels). Each top category belongs to one door (categories.space, set in Admin → Categories → "Shown under").
export const SPACES = [
  { key: 'market', label: 'Market', icon: 'shop', href: '/market', blurb: 'Homes, land, vehicles and products to buy or rent' },
  { key: 'stays', label: 'Stays', icon: 'bed', href: '/stays', blurb: 'Hotels, guesthouses and homes by the night' },
] as const;
export type Space = (typeof SPACES)[number]['key'];
export const DEFAULT_SPACE: Space = 'market';
export const isSpace = (v: unknown): v is Space => SPACES.some((s) => s.key === v);
/** The three tabs before December 2026: Rent & buy and Shop merged into Market. Old links are redirected (middleware). */
export const OLD_SPACES = ['rentbuy', 'shop'];
export const SPACE_COOKIE = 'isoko_space';
// Rentals priced per night or day in these listing categories also show under Stays (a flat let by the night is a stay).
export const NIGHTLY_UNITS = ['night', 'day'];
export const NIGHTLY_LISTING_CATS = ['home'];
export const MAX_GUESTS = 16;
export const STAY_CALENDAR_DAYS = 365; // how far ahead hosts manage and guests see availability
export const MAX_MIN_NIGHTS = 30;
/**
 * Stays destinations (rows on the Stays page, the Stays menu, ?dest= in search). A destination is one or more districts:
 * Akagera National Park lies in Kayonza; Nyungwe's lodges are in Nyamasheke, Nyamagabe, Rusizi and Nyaruguru.
 */
export const DESTINATIONS = [
  { key: 'kigali', label: 'Kigali', blurb: 'The capital: business, food and nightlife', districts: ['Gasabo', 'Kicukiro', 'Nyarugenge'] },
  { key: 'musanze', label: 'Musanze', blurb: 'Volcanoes and gorilla trekking', districts: ['Musanze'] },
  { key: 'rubavu', label: 'Rubavu', blurb: 'Lake Kivu beaches in Gisenyi', districts: ['Rubavu'] },
  { key: 'karongi', label: 'Karongi', blurb: 'Lake Kivu islands in Kibuye', districts: ['Karongi'] },
  { key: 'akagera', label: 'Akagera', blurb: 'Savannah safaris in the east', districts: ['Kayonza'] },
  { key: 'nyungwe', label: 'Nyungwe', blurb: 'Rainforest, chimpanzees and the canopy walk', districts: ['Nyamasheke', 'Nyamagabe', 'Rusizi', 'Nyaruguru'] },
] as const;
export const destBy = (k?: string | null) => DESTINATIONS.find((d) => d.key === k);
/**
 * "How you get it": one per item, the same words on cards and in the search filter. Book online and Buy with IsokoX
 * Protect only while payments are live (PROTECT_MODE); otherwise those items are Contact the seller. See src/lib/how.ts.
 */
export const HOW_GET = [
  { key: 'book', label: 'Book online', icon: 'calendar', space: 'stays' },
  { key: 'protect', label: 'Buy with IsokoX Protect', icon: 'shield', space: 'market' },
  { key: 'auction', label: 'Auction', icon: 'gavel', space: 'market' },
  { key: 'order', label: 'Order', icon: 'bag', space: 'market' },
  { key: 'contact', label: 'Contact the seller', icon: 'chat', space: 'both' },
] as const;
export type HowGet = (typeof HOW_GET)[number]['key'];
export const isHowGet = (v: unknown): v is HowGet => HOW_GET.some((h) => h.key === v);

/**
 * Business tools: what businesses in a top category can do, set per category in Admin → Categories ("Business tools").
 * Every business can list products at a fixed price per item. A business gets the tools of its main category.
 * Auctions also decide whether private ads in that category can be sold by auction.
 */
export const BUSINESS_TOOLS = [
  { key: 'stays', label: 'Rooms and stays', hint: 'Prices per night, a booking calendar, paid bookings and guest reviews', icon: 'bed', units: ['night', 'day'] },
  { key: 'rentals', label: 'Rentals', hint: 'Prices per day or per month: cars, equipment, spaces', icon: 'calendar', units: ['day', 'month'] },
  { key: 'auctions', label: 'Auctions', hint: 'Sell one item to the highest bidder, with a reserve and Buy It Now', icon: 'gavel', units: [] as string[] },
  { key: 'menu', label: 'Food menu and orders', hint: 'A menu page, opening hours, delivery or pickup, and orders sent straight to your WhatsApp', icon: 'chat', units: ['plate'] },
  { key: 'bulk', label: 'Units and minimum orders', hint: 'Prices per kg, bag, m², plate or piece, with a minimum order for trade buyers', icon: 'list', units: ['piece', 'kg', 'bag', 'sqm', 'plate'] },
] as const;
export type BusinessTool = (typeof BUSINESS_TOOLS)[number]['key'];
export const isBusinessTool = (v: unknown): v is BusinessTool => BUSINESS_TOOLS.some((t) => t.key === v);
/** Units a business may price in, from its tools ("once" = per item is always allowed). */
export const unitsFor = (tools: readonly string[]) => ['once', 'service', ...BUSINESS_TOOLS.filter((t) => tools.includes(t.key)).flatMap((t) => t.units)];

// Food orders (businesses with the "menu" tool). Orders go to the restaurant's WhatsApp; the restaurant delivers with its own riders.
export const FOOD = {
  tz: 2,                    // Kigali is UTC+2, no daylight saving
  defaultOpens: '08:00', defaultCloses: '22:00',
  maxItems: 30,             // lines in one order
  maxQty: 50,               // of one dish
  // "Pay now with Mobile Money" (restaurants opt in; needs PROTECT_MODE live). Glovo / Uber Eats pattern: held only
  // until the restaurant accepts, then paid out at once less the fee. Customers pay menu prices, no extra fee.
  payFeePct: 3, payFeeMin: 100,
  acceptMinutes: 15,        // no answer in this time = automatic full refund
  days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

/**
 * Charging strategy (3 Dec 2026, DECISIONS → "Charging strategy"): sellers, hosts and businesses pay when they earn;
 * buyers and guests pay the price they see. Business Pro stores pay PRO_DISCOUNT_PCT less on every success fee.
 */
export const PRO_DISCOUNT_PCT = 20;
const pro = (fee: number, isPro?: boolean) => Math.round(isPro ? fee * (1 - PRO_DISCOUNT_PCT / 100) : fee);
/** Restaurant fee on a Pay now order: a share of the food (not delivery), with a floor. Customers pay no fee. */
export const foodFee = (food: number, isPro?: boolean) => pro(Math.max(FOOD.payFeeMin, Math.round((food * FOOD.payFeePct) / 100)), isPro);
/** The host's fee on a stay (guests pay no fee): nights × price × hostFeePct, less the Pro discount; nothing during the host launch offer. */
export const stayHostFee = (subtotal: number, o: { pro?: boolean; free?: boolean } = {}) => (o.free ? 0 : pro(Math.round((subtotal * STAY_BOOKING.hostFeePct) / 100), o.pro));
/** Stay fees for a subtotal, for the fee calculator: the guest pays the subtotal, the host receives it less the host fee. */
export const stayFees = (subtotal: number, o: { pro?: boolean; free?: boolean } = {}) => { const h = stayHostFee(subtotal, o); return { guestFee: 0, hostFee: h, guestPays: subtotal, hostGets: subtotal - h }; };
export const RENT_UNITS = ['night', 'day', 'month']; // a product priced per night / day / month counts as "Rent"
export const PRODUCT_UNITS = [
  { key: 'once', label: 'Per item' }, { key: 'service', label: 'Service (repair, installation, management…)' }, { key: 'piece', label: 'Per piece' }, { key: 'kg', label: 'Per kg' }, { key: 'bag', label: 'Per bag' },
  { key: 'sqm', label: 'Per m²' }, { key: 'plate', label: 'Per plate' }, { key: 'night', label: 'Per night' }, { key: 'day', label: 'Per day' }, { key: 'month', label: 'Per month' },
];
export const STOCK_LABEL: Record<string, string> = { in_stock: 'In stock', made_to_order: 'Made to order', out_of_stock: 'Out of stock' };
// Proof of business. Rwanda: RDB issues company and sole-trader registration (company code = TIN); RCA registers cooperatives.
export const BUSINESS_TYPES = [
  { key: 'company', label: 'Company (Ltd)', doc: 'RDB certificate of domestic company registration' },
  { key: 'sole', label: 'Sole trader / individual enterprise', doc: 'RDB certificate of registration' },
  { key: 'cooperative', label: 'Cooperative', doc: 'RCA certificate of registration' },
];
export const BUSINESS_STATUS: Record<string, { label: string; tone: 'success'|'warning'|'danger'|'neutral' }> = {
  PENDING: { label: 'Under review', tone: 'warning' }, NEEDS_INFO: { label: 'Needs more information', tone: 'danger' },
  APPROVED: { label: 'Verified', tone: 'success' }, REJECTED: { label: 'Not approved', tone: 'neutral' }, SUSPENDED: { label: 'Suspended', tone: 'danger' },
};
export const BUSINESS_CHECKS = [
  { key: 'certificate', label: 'Registration certificate is genuine and readable' },
  { key: 'match', label: 'Name and TIN on the certificate match the application' },
  { key: 'phone', label: 'Called the business phone and spoke to the applicant' },
  { key: 'authority', label: 'Applicant is the owner or authorised to represent the business' },
];

export const PRICING = {
  currency: 'RWF',
  premium: [ { days: 7, amount: 5000 }, { days: 14, amount: 8000 }, { days: 30, amount: 15000 } ],
  premiumTags: [ { key: 'URGENT', label: 'Urgent' }, { key: 'QUICK', label: 'Quick deal' } ],
  businessYear: 120000,
  methods: [ { key: 'MTN_MOMO', label: 'MTN MoMo' }, { key: 'AIRTEL_MONEY', label: 'Airtel Money' }, { key: 'CARD', label: 'Card' } ],
};

/**
 * Listing plans for estate agents, car dealers and landlords with many properties (3 Dec 2026, DECISIONS → "Listing plans").
 * Priced by live listings, like PropertyPro (Manager 120 / Executive 300 listings a month) and Jiji's Diamond and Enterprise
 * packages; paid for 1, 3 or 12 months (Jiji's periods) with a discount for longer. `visits`: verification visits included
 * each calendar month (homes, land and vehicles); free accounts keep unlimited free visits within their 5 live listings.
 * `businessProTier`: Business Pro stores get this tier's listing allowance while their Pro plan runs.
 */
export const LISTING_PLANS = {
  tiers: [
    { key: 'starter', label: 'Starter', live: 15, visits: 4, monthly: 15000, who: 'Landlords and part-time agents' },
    { key: 'pro', label: 'Professional', live: 40, visits: 10, monthly: 35000, who: 'Full-time agents and small car dealers' },
    { key: 'agency', label: 'Agency', live: 100, visits: 25, monthly: 75000, who: 'Agencies and car yards' },
  ],
  periods: [{ months: 1, offPct: 0 }, { months: 3, offPct: 10 }, { months: 12, offPct: 20 }],
  monthDays: 30,
  businessProTier: 'starter',
} as const;
export type PlanTier = (typeof LISTING_PLANS.tiers)[number];
export const planTier = (k?: string | null) => LISTING_PLANS.tiers.find((t) => t.key === k);
/** What a plan costs for a period, rounded to RWF 100. */
export const planAmount = (tier: PlanTier, months: number) => {
  const p = LISTING_PLANS.periods.find((x) => x.months === months);
  return p ? Math.round((tier.monthly * months * (1 - p.offPct / 100)) / 100) * 100 : null;
};

// Packages an admin can attach an online timer to (Admin → Online timers). Days drive the default end time;
// `for` limits each package to what it is sold for (Premium Express: listings; Business plan: products).
export const ONLINE_PACKAGES = [
  ...PRICING.premium.map((p) => ({ key: `premium-${p.days}`, label: `Premium Express, ${p.days} days`, days: p.days, amount: p.amount as number | null, for: ['listing'] as string[] })),
  { key: 'business-year', label: 'Business plan, 1 year', days: 365, amount: PRICING.businessYear as number | null, for: ['product'] as string[] },
  { key: 'custom', label: 'Custom period (agreed with IsokoX)', days: 0, amount: null as number | null, for: ['listing', 'product'] as string[] },
];

// IsokoX Protect (held payments). PROTECT_MODE env: "live" (working) | "preview" (shown as coming soon) | "off".
export const PROTECT = {
  // Paid by the owner out of the payout (3 Dec 2026): IsokoX requires these payments, so the buyer pays only the agreed
  // amount. Deals made before keep feePayer 'buyer' (fee was on top). See protectFee / dealPaid / dealPayout.
  feePct: 2, feeMin: 1000,
  minAmount: 10000, maxAmount: 20000000, // check the licensed gateway's MoMo transaction limits before launch
  ownerAcceptHours: 24,               // owner must accept, or the buyer is refunded
  releaseHours: 48,                   // after the handover date, money releases to the owner unless the buyer reports a problem
  categories: ['home', 'land', 'vehicle'] as string[],
};
// ---- Stay bookings (IsokoX Protect for stays). Numbers confirmed by Alain on 25 Nov 2026.
export const STAY_BOOKING = {
  // One fee, paid by the host from the payout; guests pay the price they see (3 Dec 2026, replaced guest 10% + host 3%,
  // or host-only 13% for hotels). Bookings made before keep their stored fees.
  hostFeePct: 13,
  hostAcceptHours: 24,    // host must accept a request, or the guest is refunded in full
  checkinHour: 14,        // local time (Kigali, UTC+2) used for policy deadlines and payouts
  payoutHoursAfterCheckin: 24, // host is paid this long after check-in unless the guest reports a problem
  maxNights: 90,
  tz: '+02:00',
};
/**
 * Cancellation policies. A guest who cancels gets `refundPct` of the nights back when they cancel at least `hours`
 * before check-in (first matching rule wins); otherwise `elsePct`. Strict also gives a full refund within
 * `graceHours` of booking when check-in is at least `graceMinDays` away. A guest service fee (bookings before 3 Dec 2026 only) is only refunded
 * with a full refund. Hosts who cancel always refund everything.
 */
export const CANCEL_POLICIES = {
  flexible: { label: 'Flexible', summary: 'Full refund up to 24 hours before check-in. After that, 50% of the nights back.', rules: [{ hours: 24, refundPct: 100 }], elsePct: 50 },
  moderate: { label: 'Moderate', summary: 'Full refund up to 5 days before check-in. After that, 50% of the nights back.', rules: [{ hours: 5 * 24, refundPct: 100 }], elsePct: 50 },
  strict: { label: 'Strict', summary: 'Full refund within 48 hours of booking if check-in is 14+ days away. 50% back up to 7 days before check-in, nothing after.', rules: [{ hours: 7 * 24, refundPct: 50 }], elsePct: 0, graceHours: 48, graceMinDays: 14 },
} as const;
export type CancelPolicy = keyof typeof CANCEL_POLICIES;
export const DEFAULT_CANCEL_POLICY: CancelPolicy = 'moderate';
export const isCancelPolicy = (v: unknown): v is CancelPolicy => typeof v === 'string' && v in CANCEL_POLICIES;

// ---- Two-way reviews after a stay (Airbnb-style).
export const REVIEWS = {
  windowDays: 14,       // both sides can review from check-out for this long; reviews publish together, or when the window closes
  minForAverage: 3,     // below this many reviews a stay shows "New" instead of an average
  minComment: 20, maxComment: 1000,
};
export const REVIEW_CATEGORIES = {
  guest: [['cleanliness', 'Cleanliness'], ['accuracy', 'Accuracy'], ['checkin', 'Check-in'], ['communication', 'Communication'], ['location', 'Location'], ['value', 'Value']],
  host: [['cleanliness', 'Left it tidy'], ['communication', 'Communication'], ['rules', 'Respected the house rules']],
} as const;

// ---- Auctions (eBay-style). Timings follow eBay where they fit Mobile Money. Fees decided 26 Nov 2026 at Alain's request (see DECISIONS.md).
export const AUCTION = {
  durations: [1, 3, 5, 7, 10],  // days, as on eBay
  defaultDays: 7,
  minStart: 1000,               // lowest starting bid (RWF)
  buyNowMinPct: 30,             // Buy It Now must be at least 30% above the starting bid (eBay rule)
  payHours: 48,                 // the winner pays within this (eBay asks for 4 days; Mobile Money is instant)
  offerHours: 24,               // a second-chance offer to the next bidder stays open this long
  secondChanceMax: 2,           // how many times the item moves down the bid list when a winner doesn't pay
  endingSoonHours: 3,           // watchers get one "ending soon" SMS this long before the end
  handoverHours: 7 * 24,        // IsokoX Protect auctions: handover date this long after payment
  depositPct: 10,               // Protect auctions above PROTECT.maxAmount: the winner pays this deposit through IsokoX, the balance at handover
  // Final value fee on auctions paid directly through IsokoX, taken from the seller's payout, only when the item sells and is
  // paid. Sliding scale: each rate applies to the part of the price inside its band, like income tax, so there is no jump at
  // a threshold. Decided 26 Nov 2026 with Alain (DECISIONS.md, "Auction fees").
  feeBands: [[500_000, 5], [5_000_000, 3], [Infinity, 1.5]] as [number, number][], // [up to RWF, %]
  sellerFeeMin: 1000,           // covers the Mobile Money cost on small sales
  sellerFeeMax: 250_000,        // a cap so big-ticket sellers have no reason to close the deal off IsokoX
  proDiscountPct: PRO_DISCOUNT_PCT, // Business Pro stores pay this much less (same for every success fee)
  listingFee: 0,                // free to start an auction
};
/** eBay-style bid increments, in RWF: [up to (exclusive), increment]. The next bid must be the current price plus the increment. */
export const BID_INCREMENTS: [number, number][] = [
  [5_000, 100], [25_000, 500], [100_000, 1_000], [250_000, 2_500], [500_000, 5_000], [1_000_000, 10_000],
  [2_500_000, 25_000], [5_000_000, 50_000], [10_000_000, 100_000], [25_000_000, 250_000], [50_000_000, 500_000], [Infinity, 1_000_000],
];
export const bidIncrement = (price: number) => BID_INCREMENTS.find(([upTo]) => price < upTo)![1];
/**
 * One-tap auction setup from what the seller thinks the item is worth. Starts stay close to the worth because a young
 * marketplace has few bidders per item (eBay's "start low" relies on dozens), so no preset can sell below 70% of it;
 * Buy It Now stays near the worth, a price buyers will actually pay. Every preset passes the auction rules
 * (Buy It Now at least `buyNowMinPct` above the start); the seller can still edit.
 */
export const AUCTION_PRESETS = [
  { key: 'quick', label: 'Quick sale', hint: 'Starts at 70%, Buy It Now at the full price. Sells fast.', start: 0.7, reserve: null, buyNow: 1 },
  { key: 'balanced', label: 'Balanced', hint: 'Starts at 80%; bidding can go above the price.', start: 0.8, reserve: null, buyNow: 1.1 },
  { key: 'protect', label: 'Protect my price', hint: 'A hidden reserve: it won’t sell below 95% of the price.', start: 0.7, reserve: 0.95, buyNow: 1.1 },
] as const;
const nice = (n: number) => { const step = n >= 1_000_000 ? 50_000 : n >= 100_000 ? 5_000 : 1_000; return Math.max(AUCTION.minStart, Math.round(n / step) * step); };
export function suggestTerms(worth: number, key: (typeof AUCTION_PRESETS)[number]['key']) {
  const p = AUCTION_PRESETS.find((x) => x.key === key)!;
  const start = nice(worth * p.start);
  const reserve = p.reserve ? Math.max(nice(worth * p.reserve), start + 1000) : null;
  const buyNow = p.buyNow ? Math.max(nice(worth * p.buyNow), Math.ceil((start * (1 + AUCTION.buyNowMinPct / 100)) / 1000) * 1000, reserve ?? 0) : null;
  return { start, reserve, buyNow, days: AUCTION.defaultDays };
}
/** Launch offer: no auction fee on auctions started before this date (YYYY-MM-DD, Kigali). Set AUCTION_FREE_UNTIL to launch day + 90. */
export const auctionFreeUntil = () => (/^\d{4}-\d{2}-\d{2}$/.test(process.env.AUCTION_FREE_UNTIL ?? '') ? process.env.AUCTION_FREE_UNTIL! : null);
export const inAuctionLaunchOffer = (at: Date = new Date(), until = auctionFreeUntil()) => !!until && at < new Date(until + 'T00:00:00+02:00');
/** Launch offer for hosts: no host fee on stays booked before this date (YYYY-MM-DD, Kigali). Set HOST_FREE_UNTIL to launch day + 90. */
export const hostFreeUntil = () => (/^\d{4}-\d{2}-\d{2}$/.test(process.env.HOST_FREE_UNTIL ?? '') ? process.env.HOST_FREE_UNTIL! : null);
export const inHostLaunchOffer = (at: Date = new Date(), until = hostFreeUntil()) => !!until && at < new Date(until + 'T00:00:00+02:00');
/** The seller's fee for a sale at `price`. `free`: started during the launch offer; `pro`: a Business Pro store. */
export function auctionFee(price: number, o: { pro?: boolean; free?: boolean } = {}) {
  if (o.free || price <= 0) return 0;
  let fee = 0, from = 0;
  for (const [upTo, pct] of AUCTION.feeBands) { if (price > from) fee += ((Math.min(price, upTo) - from) * pct) / 100; from = upTo; }
  fee = Math.min(AUCTION.sellerFeeMax, Math.max(AUCTION.sellerFeeMin, fee));
  return Math.round(o.pro ? fee * (1 - AUCTION.proDiscountPct / 100) : fee);
}
const short = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M` : n.toLocaleString('en-US'));
/** "5% of the first RWF 500,000, 3% up to RWF 5M, 1.5% above (min RWF 1,000, max RWF 250,000)". */
export const auctionFeeText = () => {
  const b = AUCTION.feeBands;
  return `${b.map(([upTo, pct], i) => (i === 0 ? `${pct}% of the first RWF ${short(upTo)}` : upTo === Infinity ? `${pct}% above` : `${pct}% up to RWF ${short(upTo)}`)).join(', ')} (min RWF ${AUCTION.sellerFeeMin.toLocaleString('en-US')}, max RWF ${AUCTION.sellerFeeMax.toLocaleString('en-US')})`;
};

export const protectMode = (): 'live' | 'preview' | 'off' => { const m = process.env.PROTECT_MODE; return m === 'live' || m === 'off' ? m : 'preview'; };
export const protectFee = (amount: number) => Math.max(PROTECT.feeMin, Math.round((amount * PROTECT.feePct) / 100));

export const POLICY = {
  listingLiveDays: 60,          // standard listing stays live this long, free renew from the dashboard
  maxLivePerUser: 5,            // free accounts; listing plans (LISTING_PLANS) raise it
  maxPhotos: 12,
  businessFreeProducts: 25,     // live products on the free business plan; Pro = unlimited
  productMaxPhotos: 8,
  businessReviewHours: 48,      // target to review a business application
  photoMaxBytes: 25 * 1024 * 1024, // raw upload cap; every photo is re-encoded smaller on the server
  photoMaxEdge: 2048,               // longest side of the stored photo (px)
  photoThumbEdge: 720,              // longest side of the card thumbnail (px)
  photoQuality: 82,                 // WebP quality for stored photos
  visitSlaHours: 72,            // verification visit target
  requestCallbackHours: 24,     // staff must call requests back within this
  agentRewardPerMatch: 2000,    // RWF per request that reaches MATCHED, paid monthly by Mobile Money
  refundWindowHours: 24,        // premium refundable within 24h, or if staff remove/reject the listing
  loginMaxAttempts: 5, loginLockMinutes: 15,
  visitSlots: ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00'],
};

export const LISTING_STATUS: Record<string, { label: string; tone: 'success'|'warning'|'danger'|'neutral'|'primary' }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  PENDING_VISIT: { label: 'Pending verification', tone: 'warning' },
  NEEDS_INFO: { label: 'Needs info', tone: 'danger' },
  LIVE: { label: 'Live', tone: 'success' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
  CLOSED: { label: 'Sold / rented', tone: 'neutral' },
  REMOVED: { label: 'Removed', tone: 'danger' },
};
export const REQUEST_STATUS = ['NEW','SEARCHING','MATCHED','CALLED_BACK','CLOSED'] as const;
export const REQUEST_LABEL: Record<string,string> = { NEW:'New', SEARCHING:'Searching', MATCHED:'Matched', CALLED_BACK:'Called back', CLOSED:'Closed' };
export const STAFF_ROLES = ['ADMIN','VERIFIER','CALLCENTRE','FINANCE'] as const;
