// Single source of truth for business rules. Prices and policies are decisions, change them here.
export const SITE = { name: 'Isoko', tagline: 'Buy, sell and rent across Rwanda' };

export const DISTRICTS = [
  'Gasabo','Kicukiro','Nyarugenge',
  'Burera','Gakenke','Gicumbi','Musanze','Rulindo',
  'Gisagara','Huye','Kamonyi','Muhanga','Nyamagabe','Nyanza','Nyaruguru','Ruhango',
  'Bugesera','Gatsibo','Kayonza','Kirehe','Ngoma','Nyagatare','Rwamagana',
  'Karongi','Ngororero','Nyabihu','Nyamasheke','Rubavu','Rusizi','Rutsiro',
] as const;

export type CategoryKey = 'home' | 'land' | 'vehicle' | 'electronics' | 'furniture';
export const CATEGORIES: { key: CategoryKey; label: string; prefix: string; icon: string; modes: ('sale'|'rent')[]; needsVisit: boolean }[] = [
  { key: 'home', label: 'Homes & apartments', prefix: 'H', icon: 'home', modes: ['sale','rent'], needsVisit: true },
  { key: 'land', label: 'Plots & land', prefix: 'L', icon: 'land', modes: ['sale'], needsVisit: true },
  { key: 'vehicle', label: 'Vehicles', prefix: 'V', icon: 'car', modes: ['sale','rent'], needsVisit: true },
  { key: 'electronics', label: 'Electronics', prefix: 'E', icon: 'tech', modes: ['sale'], needsVisit: false },
  { key: 'furniture', label: 'Furniture', prefix: 'F', icon: 'sofa', modes: ['sale'], needsVisit: false },
];
export const catLabel = (k: string) => CATEGORIES.find((c) => c.key === k)?.label ?? k;

export const BUSINESS_SECTORS = ['Electronics','Car dealers','Real estate','Hotels','Furniture','Construction','Restaurants','Other'];

export const PRICING = {
  currency: 'RWF',
  premium: [ { days: 7, amount: 5000 }, { days: 14, amount: 8000 }, { days: 30, amount: 15000 } ],
  premiumTags: [ { key: 'URGENT', label: 'Urgent' }, { key: 'QUICK', label: 'Quick deal' } ],
  businessYear: 120000,
  methods: [ { key: 'MTN_MOMO', label: 'MTN MoMo' }, { key: 'AIRTEL_MONEY', label: 'Airtel Money' }, { key: 'CARD', label: 'Card' } ],
};

export const POLICY = {
  listingLiveDays: 60,          // standard listing stays live this long, free renew from the dashboard
  maxLivePerUser: 5,            // standard users; business plan = unlimited
  maxPhotos: 12,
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

export const LISTING_STATUS: Record<string, { label: string; tone: 'live'|'pending'|'info'|'off'|'brand' }> = {
  DRAFT: { label: 'Draft', tone: 'off' },
  PENDING_VISIT: { label: 'Pending verification', tone: 'pending' },
  NEEDS_INFO: { label: 'Needs info', tone: 'info' },
  LIVE: { label: 'Live', tone: 'live' },
  EXPIRED: { label: 'Expired', tone: 'off' },
  CLOSED: { label: 'Sold / rented', tone: 'off' },
  REMOVED: { label: 'Removed', tone: 'info' },
};
export const REQUEST_STATUS = ['NEW','SEARCHING','MATCHED','CALLED_BACK','CLOSED'] as const;
export const REQUEST_LABEL: Record<string,string> = { NEW:'New', SEARCHING:'Searching', MATCHED:'Matched', CALLED_BACK:'Called back', CLOSED:'Closed' };
export const STAFF_ROLES = ['ADMIN','VERIFIER','CALLCENTRE','FINANCE'] as const;
