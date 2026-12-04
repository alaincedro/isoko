import { sqliteTable, text, integer, blob, primaryKey, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

const pk = () => text('id').primaryKey().$defaultFn(() => crypto.randomUUID());
const ts = (name: string) => integer(name, { mode: 'timestamp_ms' });
const created = () => ts('created_at').notNull().$defaultFn(() => new Date());

export const users = sqliteTable('users', {
  id: pk(), username: text('username').notNull().unique(), passwordHash: text('password_hash').notNull(),
  phone: text('phone').unique(), name: text('name'), email: text('email'),
  failedLogins: integer('failed_logins').notNull().default(0), lockedUntil: ts('locked_until'),
  lang: text('lang').notNull().default('en'),
  role: text('role').notNull().default('USER'), // USER | AGENT | STAFF
  staffRole: text('staff_role'), // ADMIN | VERIFIER | CALLCENTRE | FINANCE
  suspended: integer('suspended', { mode: 'boolean' }).notNull().default(false), createdAt: created(),
  listPlan: text('list_plan'), listPlanUntil: ts('list_plan_until'), // listing plan for agents, dealers, landlords (LISTING_PLANS key) and when it ends
});

// Site-wide category tree, managed by admins (Admin → Categories). Top level: parentId null. Sub-categories: parentId set.
/** One-time data updates already applied (prisma/boot.ts), so each runs exactly once per database. */
export const appMigrations = sqliteTable('app_migrations', { name: text('name').primaryKey(), appliedAt: created() });
export const categories = sqliteTable('categories', {
  id: pk(), slug: text('slug').notNull().unique(), name: text('name').notNull(), parentId: text('parent_id'),
  icon: text('icon').notNull().default('grid'), blurb: text('blurb').notNull().default(''), position: integer('position').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  builtIn: integer('built_in', { mode: 'boolean' }).notNull().default(false), // has special fields/rules in code: can be hidden, not deleted
  allowListings: integer('allow_listings', { mode: 'boolean' }).notNull().default(false), // private people can post ads here
  modes: text('modes').notNull().default('sale'), // "sale" | "rent" | "sale,rent"
  needsVisit: integer('needs_visit', { mode: 'boolean' }).notNull().default(false),
  condition: integer('condition', { mode: 'boolean' }).notNull().default(false), // new / used / refurbished applies
  prefix: text('prefix').notNull().default('X'), // listing reference prefix
  tools: text('tools').notNull().default('auctions'), // business tools: comma list of BUSINESS_TOOLS keys (config)
  space: text('space').notNull().default('shop'), // door it belongs to: market | stays (SPACES in config). The column default is the pre-2026-12 'shop'; loadCatalog reads any unknown value as market
  createdAt: created(),
}, (t) => [index('cat_parent').on(t.parentId, t.position)]);

export const listings = sqliteTable('listings', {
  id: pk(), ref: text('ref').notNull().unique(), ownerId: text('owner_id').notNull().references(() => users.id),
  category: text('category').notNull(), // home | land | vehicle | electronics | furniture
  mode: text('mode').notNull(), // sale | rent
  title: text('title').notNull(), description: text('description').notNull().default(''),
  district: text('district').notNull(), sector: text('sector'), address: text('address'),
  price: integer('price'), priceUnit: text('price_unit').notNull().default('once'), // once | month | day
  bedrooms: integer('bedrooms'), bathrooms: integer('bathrooms'), sizeSqm: integer('size_sqm'),
  attrs: text('attrs').notNull().default('{}'), // JSON: category-specific fields
  maxGuests: integer('max_guests'), minNights: integer('min_nights'), // stays only (homes let by the night)
  cancelPolicy: text('cancel_policy'), // stays: flexible | moderate | strict (CANCEL_POLICIES in config)
  // Admin-set online window for a paid package (Admin → Online timers). Public only between these; owners can't change it.
  onlineFrom: ts('online_from'), onlineUntil: ts('online_until'), onlinePackage: text('online_package'), onlineSetBy: text('online_set_by'), onlineSetAt: ts('online_set_at'),
  contactName: text('contact_name').notNull(), contactPhone: text('contact_phone').notNull(),
  status: text('status').notNull().default('DRAFT'), // DRAFT | PENDING_VISIT | NEEDS_INFO | LIVE | EXPIRED | CLOSED | REMOVED
  needsInfoNote: text('needs_info_note'),
  plan: text('plan').notNull().default('standard'), tag: text('tag'), promotedUntil: ts('promoted_until'),
  verified: integer('verified', { mode: 'boolean' }).notNull().default(false), verifiedAt: ts('verified_at'),
  publishedAt: ts('published_at'), expiresAt: ts('expires_at'),
  views: integer('views').notNull().default(0), calls: integer('calls').notNull().default(0), whatsapps: integer('whatsapps').notNull().default(0),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('listing_status').on(t.status, t.category, t.district)]);

// An owner's change to a public listing. The listing stays as approved until staff approve the edit.
export const listingEdits = sqliteTable('listing_edits', {
  id: pk(), listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
  data: text('data').notNull(), // JSON: proposed fields (EditData in src/lib/listingEdits.ts)
  status: text('status').notNull().default('PENDING'), // PENDING | APPROVED | REJECTED
  note: text('note'), reviewedBy: text('reviewed_by'), reviewedAt: ts('reviewed_at'), createdAt: created(),
}, (t) => [index('edit_status').on(t.status, t.listingId)]);

export const photos = sqliteTable('photos', {
  id: pk(), listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
  url: text('url').notNull(), position: integer('position').notNull().default(0),
});
export const favorites = sqliteTable('favorites', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }), createdAt: created(),
}, (t) => [primaryKey({ columns: [t.userId, t.listingId] })]);
/** Who viewed which listing (signed-in user id or an anonymous visitor cookie), for "People who viewed this also viewed". */
export const listingViews = sqliteTable('listing_views', {
  listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
  viewer: text('viewer').notNull(), createdAt: created(),
}, (t) => [primaryKey({ columns: [t.listingId, t.viewer] }), index('listing_views_viewer').on(t.viewer)]);
/** Saved searches (Zillow, eBay): the query string of a results page, to reopen in one tap. */
export const savedSearches = sqliteTable('saved_searches', {
  id: pk(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  query: text('query').notNull(), label: text('label').notNull(), createdAt: created(),
}, (t) => [uniqueIndex('saved_search_user_query').on(t.userId, t.query)]);
/** Saved business products (Favourites holds listings and products side by side). */
export const productFavorites = sqliteTable('product_favorites', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }), createdAt: created(),
}, (t) => [primaryKey({ columns: [t.userId, t.productId] })]);

export const requests = sqliteTable('requests', {
  id: pk(), ref: text('ref').notNull().unique(), userId: text('user_id').references(() => users.id),
  name: text('name').notNull(), phone: text('phone').notNull(),
  mode: text('mode').notNull(), // buy | rent
  category: text('category').notNull(), district: text('district'), budgetMin: integer('budget_min'), budgetMax: integer('budget_max'),
  description: text('description').notNull().default(''),
  status: text('status').notNull().default('NEW'), // NEW | SEARCHING | MATCHED | CALLED_BACK | CLOSED
  source: text('source').notNull().default('website'), // website | agent | walkin
  agentCode: text('agent_code'), assigneeId: text('assignee_id'), notes: text('notes').notNull().default(''),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('req_status').on(t.status)]);
export const requestEvents = sqliteTable('request_events', {
  id: pk(), requestId: text('request_id').notNull().references(() => requests.id, { onDelete: 'cascade' }),
  status: text('status').notNull(), note: text('note').notNull().default(''), createdAt: created(),
});
export const agents = sqliteTable('agents', {
  id: pk(), userId: text('user_id').notNull().unique().references(() => users.id), code: text('code').notNull().unique(),
  district: text('district'), status: text('status').notNull().default('PENDING'), // PENDING | APPROVED | SUSPENDED
  createdAt: created(),
});
export const visits = sqliteTable('verification_visits', {
  id: pk(), listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
  slot: text('slot').notNull(), meetAt: text('meet_at').notNull().default(''), staffId: text('staff_id'),
  status: text('status').notNull().default('SCHEDULED'), // SCHEDULED | DONE | CANCELLED
  checklist: text('checklist').notNull().default('{}'), notes: text('notes').notNull().default(''), createdAt: created(),
});
export const payments = sqliteTable('payments', {
  id: pk(), userId: text('user_id').notNull().references(() => users.id), listingId: text('listing_id').references(() => listings.id),
  kind: text('kind').notNull(), // PREMIUM | BUSINESS | PLAN (listing plan: tag = tier, days = period) | PROTECT (money held for a deal; only the fee is revenue)
  dealId: text('deal_id'), bookingId: text('booking_id'), auctionId: text('auction_id'), // AUCTION: a winner paying directly through IsokoX
  foodOrderId: text('food_order_id'), // FOOD: a restaurant order paid on IsokoX (only the fee is revenue)
  days: integer('days'), tag: text('tag'), amount: integer('amount').notNull(), currency: text('currency').notNull().default('RWF'),
  method: text('method').notNull(), payerPhone: text('payer_phone'),
  status: text('status').notNull().default('PENDING'), // PENDING | PAID | FAILED | REFUNDED
  providerRef: text('provider_ref'), createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
});
// IsokoX Protect: the buyer's money is held by IsokoX until they confirm the handover, then paid out to the owner.
export const deals = sqliteTable('protect_deals', {
  id: pk(), ref: text('ref').notNull().unique(), listingId: text('listing_id').notNull().references(() => listings.id),
  buyerId: text('buyer_id').notNull().references(() => users.id), ownerId: text('owner_id').notNull().references(() => users.id),
  amount: integer('amount').notNull(), // paid to the owner on release
  fee: integer('fee').notNull(), // IsokoX's fee: from the owner's payout (feePayer 'owner', since 3 Dec 2026) or on top of the buyer's payment ('buyer', older deals)
  feePayer: text('fee_payer').notNull().default('buyer'), // owner | buyer
  currency: text('currency').notNull().default('RWF'), purpose: text('purpose').notNull(), // rent | sale_deposit | auction (winning bid) | auction_deposit (deposit on a winning bid above PROTECT.maxAmount)
  handoverDate: text('handover_date').notNull(), message: text('message').notNull().default(''),
  buyerPhone: text('buyer_phone').notNull(), method: text('method').notNull(), payoutPhone: text('payout_phone'), payoutMethod: text('payout_method'),
  status: text('status').notNull().default('AWAITING_PAYMENT'), // AWAITING_PAYMENT | HELD | ACCEPTED | DISPUTED | RELEASED | REFUNDED | CANCELLED
  acceptBy: ts('accept_by'), releaseAfter: ts('release_after'),
  payoutStatus: text('payout_status'), payoutRef: text('payout_ref'), refundAmount: integer('refund_amount'), refundStatus: text('refund_status'), refundRef: text('refund_ref'),
  disputeReason: text('dispute_reason'), resolution: text('resolution'),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('deal_status').on(t.status), index('deal_buyer').on(t.buyerId), index('deal_owner').on(t.ownerId)]);
export const dealEvents = sqliteTable('protect_events', {
  id: pk(), dealId: text('deal_id').notNull().references(() => deals.id, { onDelete: 'cascade' }),
  status: text('status').notNull(), note: text('note').notNull().default(''), actor: text('actor').notNull().default('system'), // buyer | owner | staff | system
  createdAt: created(),
});

export const reports = sqliteTable('reports', {
  id: pk(), listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }), reporterId: text('reporter_id'),
  reason: text('reason').notNull(), status: text('status').notNull().default('OPEN'), // OPEN | RESOLVED | DISMISSED
  createdAt: created(),
});
export const businesses = sqliteTable('businesses', {
  id: pk(), ownerId: text('owner_id').references(() => users.id), slug: text('slug').notNull().unique(),
  name: text('name').notNull(), sector: text('sector').notNull(), district: text('district').notNull(), address: text('address').notNull().default(''),
  food: text('food').notNull().default('{}'), // restaurants (menu tool): JSON FoodSettings in src/lib/food.ts
  stayFeeModel: text('stay_fee_model').notNull().default('split'), // stays: split (guest + host fee) | host_only (hotels absorb the whole fee)
  phone: text('phone').notNull(), about: text('about').notNull().default(''), hours: text('hours').notNull().default(''),
  logoUrl: text('logo_url'), coverUrl: text('cover_url'),
  // Proof of business (KYB). Documents are private files, never served publicly.
  legalName: text('legal_name').notNull().default(''), businessType: text('business_type').notNull().default('company'), // company | sole | cooperative
  tin: text('tin'), applicantRole: text('applicant_role').notNull().default(''), documents: text('documents').notNull().default('[]'), // JSON: { name, label }[]
  status: text('status').notNull().default('PENDING'), // PENDING | NEEDS_INFO | APPROVED | REJECTED | SUSPENDED
  reviewNote: text('review_note'), reviewedBy: text('reviewed_by'), reviewedAt: ts('reviewed_at'), checklist: text('checklist').notNull().default('{}'),
  verified: integer('verified', { mode: 'boolean' }).notNull().default(false), // true once APPROVED
  plan: text('plan').notNull().default('free'), // free | pro
  views: integer('views').notNull().default(0), calls: integer('calls').notNull().default(0), whatsapps: integer('whatsapps').notNull().default(0),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('biz_status').on(t.status, t.sector)]);

export const products = sqliteTable('products', {
  id: pk(), ref: text('ref').notNull().unique(), businessId: text('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  sector: text('sector').notNull(), category: text('category').notNull(), // category is a sub-category of the sector (config PRODUCT_CATEGORIES)
  title: text('title').notNull(), description: text('description').notNull().default(''), brand: text('brand'),
  price: integer('price'), priceUnit: text('price_unit').notNull().default('once'), minOrder: integer('min_order'), // minimum order quantity, B2B
  tiers: text('tiers').notNull().default('[]'), // JSON [[from qty, unit price]], Alibaba-style bulk pricing
  stock: text('stock').notNull().default('in_stock'), // in_stock | made_to_order | out_of_stock
  condition: text('condition'), // new | used | refurbished, only for sectors where it applies
  specs: text('specs').notNull().default('[]'), // JSON: [label, value][]
  photos: text('photos').notNull().default('[]'), // JSON: url[]
  maxGuests: integer('max_guests'), minNights: integer('min_nights'), // stays only (rooms, stays in a Stays category)
  cancelPolicy: text('cancel_policy'), // stays: flexible | moderate | strict
  // Admin-set online window for a paid package (Admin → Online timers). Public only between these; owners can't change it.
  onlineFrom: ts('online_from'), onlineUntil: ts('online_until'), onlinePackage: text('online_package'), onlineSetBy: text('online_set_by'), onlineSetAt: ts('online_set_at'),
  status: text('status').notNull().default('LIVE'), // LIVE | HIDDEN (by the business) | REMOVED (by staff)
  removedReason: text('removed_reason'), featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
  views: integer('views').notNull().default(0), enquiries: integer('enquiries').notNull().default(0),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('product_browse').on(t.status, t.sector, t.category), index('product_biz').on(t.businessId)]);

export const usersRel = relations(users, ({ one, many }) => ({ agent: one(agents, { fields: [users.id], references: [agents.userId] }), listings: many(listings), requests: many(requests) }));
export const agentsRel = relations(agents, ({ one }) => ({ user: one(users, { fields: [agents.userId], references: [users.id] }) }));
export const listingsRel = relations(listings, ({ one, many }) => ({ owner: one(users, { fields: [listings.ownerId], references: [users.id] }), photos: many(photos), edits: many(listingEdits), visits: many(visits), reports: many(reports), payments: many(payments) }));
export const listingEditsRel = relations(listingEdits, ({ one }) => ({ listing: one(listings, { fields: [listingEdits.listingId], references: [listings.id] }) }));
export const photosRel = relations(photos, ({ one }) => ({ listing: one(listings, { fields: [photos.listingId], references: [listings.id] }) }));
export const favRel = relations(favorites, ({ one }) => ({ listing: one(listings, { fields: [favorites.listingId], references: [listings.id] }) }));
export const visitsRel = relations(visits, ({ one }) => ({ listing: one(listings, { fields: [visits.listingId], references: [listings.id] }) }));
export const paymentsRel = relations(payments, ({ one }) => ({ user: one(users, { fields: [payments.userId], references: [users.id] }), listing: one(listings, { fields: [payments.listingId], references: [listings.id] }) }));
export const reportsRel = relations(reports, ({ one }) => ({ listing: one(listings, { fields: [reports.listingId], references: [listings.id] }) }));
export const businessesRel = relations(businesses, ({ one, many }) => ({ owner: one(users, { fields: [businesses.ownerId], references: [users.id] }), products: many(products) }));
export const productsRel = relations(products, ({ one }) => ({ business: one(businesses, { fields: [products.businessId], references: [businesses.id] }) }));
export const dealsRel = relations(deals, ({ one, many }) => ({ listing: one(listings, { fields: [deals.listingId], references: [listings.id] }), buyer: one(users, { fields: [deals.buyerId], references: [users.id], relationName: 'buyer' }), owner: one(users, { fields: [deals.ownerId], references: [users.id], relationName: 'owner' }), events: many(dealEvents) }));
export const dealEventsRel = relations(dealEvents, ({ one }) => ({ deal: one(deals, { fields: [dealEvents.dealId], references: [deals.id] }) }));
export const requestsRel = relations(requests, ({ one, many }) => ({ user: one(users, { fields: [requests.userId], references: [users.id] }), events: many(requestEvents) }));
export const eventsRel = relations(requestEvents, ({ one }) => ({ request: one(requests, { fields: [requestEvents.requestId], references: [requests.id] }) }));

export type User = typeof users.$inferSelect;
export type Listing = typeof listings.$inferSelect;
export type Photo = typeof photos.$inferSelect;
// Nights a stay can't be booked. [start, end) in YYYY-MM-DD: `end` is the check-out day, which stays free.
// kind 'blocked' = set by the host; step 3 adds 'booked' rows (or a bookings table) and availability checks both.
export const stayBlocks = sqliteTable('stay_blocks', {
  id: pk(), itemKind: text('item_kind').notNull(), // listing | product
  itemId: text('item_id').notNull(), start: text('start').notNull(), end: text('end').notNull(),
  kind: text('kind').notNull().default('blocked'), note: text('note'), bookingId: text('booking_id'), createdAt: created(),
}, (t) => [index('stay_block_item').on(t.itemKind, t.itemId, t.start)]);

// Stay bookings: the guest pays IsokoX, the host accepts, IsokoX pays the host after check-in (IsokoX Protect for stays).
export const bookings = sqliteTable('bookings', {
  id: pk(), ref: text('ref').notNull().unique(),
  itemKind: text('item_kind').notNull(), itemId: text('item_id').notNull(), // listing | product
  guestId: text('guest_id').notNull().references(() => users.id), hostId: text('host_id').notNull().references(() => users.id),
  checkin: text('checkin').notNull(), checkout: text('checkout').notNull(), nights: integer('nights').notNull(), guests: integer('guests').notNull(),
  nightly: integer('nightly').notNull(), subtotal: integer('subtotal').notNull(), // nightly x nights
  guestFee: integer('guest_fee').notNull(), hostFee: integer('host_fee').notNull(), feeModel: text('fee_model').notNull(), // split | host_only
  total: integer('total').notNull(), // what the guest pays = subtotal + guestFee (guestFee is 0 since 3 Dec 2026: hosts pay the only fee)
  payout: integer('payout').notNull(), // what the host gets if the stay goes ahead = subtotal - hostFee
  policy: text('policy').notNull(), currency: text('currency').notNull().default('RWF'), message: text('message').notNull().default(''),
  guestPhone: text('guest_phone').notNull(), method: text('method').notNull(), payoutPhone: text('payout_phone'), payoutMethod: text('payout_method'),
  status: text('status').notNull().default('AWAITING_PAYMENT'), // AWAITING_PAYMENT | REQUESTED | CONFIRMED | DISPUTED | COMPLETED | CANCELLED | DECLINED | EXPIRED | FAILED
  acceptBy: ts('accept_by'), releaseAfter: ts('release_after'), cancelledBy: text('cancelled_by'),
  payoutAmount: integer('payout_amount'), payoutStatus: text('payout_status'), payoutRef: text('payout_ref'),
  refundAmount: integer('refund_amount'), refundStatus: text('refund_status'), refundRef: text('refund_ref'),
  disputeReason: text('dispute_reason'), resolution: text('resolution'),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('booking_guest').on(t.guestId), index('booking_host').on(t.hostId, t.status), index('booking_item').on(t.itemKind, t.itemId)]);
export const bookingEvents = sqliteTable('booking_events', {
  id: pk(), bookingId: text('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  status: text('status').notNull(), note: text('note').notNull().default(''), actor: text('actor').notNull().default('system'), // guest | host | staff | system
  createdAt: created(),
});

// Two-way reviews after a stay (Airbnb-style, double-blind): the guest reviews the stay, the host reviews the guest.
// Hidden until both have written one or the review window closes; then both publish together.
export const reviews = sqliteTable('reviews', {
  id: pk(), bookingId: text('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  by: text('by').notNull(), // guest (reviews the stay and host) | host (reviews the guest)
  authorId: text('author_id').notNull().references(() => users.id), subjectId: text('subject_id').notNull().references(() => users.id),
  itemKind: text('item_kind').notNull(), itemId: text('item_id').notNull(),
  rating: integer('rating').notNull(), // 1-5 overall
  scores: text('scores').notNull().default('{}'), // JSON: category -> 1-5 (REVIEW_CATEGORIES in config)
  comment: text('comment').notNull(), privateNote: text('private_note'), // privateNote: only the other side sees it
  response: text('response'), responseAt: ts('response_at'), // the reviewed side's public reply, once
  status: text('status').notNull().default('WAITING'), // WAITING (for the other side) | PUBLISHED | HIDDEN (by staff)
  hiddenReason: text('hidden_reason'), publishedAt: ts('published_at'), createdAt: created(),
}, (t) => [uniqueIndex('review_once').on(t.bookingId, t.by), index('review_item').on(t.itemKind, t.itemId, t.status), index('review_subject').on(t.subjectId, t.by, t.status)]);

export type Category = typeof categories.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type StayBlock = typeof stayBlocks.$inferSelect;
export type Deal = typeof deals.$inferSelect;
export type ListingEdit = typeof listingEdits.$inferSelect;
export type Request = typeof requests.$inferSelect;
export type Business = typeof businesses.$inferSelect;
export type Product = typeof products.$inferSelect;
export const bookingsRel = relations(bookings, ({ one, many }) => ({ guest: one(users, { fields: [bookings.guestId], references: [users.id], relationName: 'guest' }), host: one(users, { fields: [bookings.hostId], references: [users.id], relationName: 'host' }), events: many(bookingEvents) }));
export const bookingEventsRel = relations(bookingEvents, ({ one }) => ({ booking: one(bookings, { fields: [bookingEvents.bookingId], references: [bookings.id] }) }));

export const reviewsRel = relations(reviews, ({ one }) => ({ booking: one(bookings, { fields: [reviews.bookingId], references: [bookings.id] }), author: one(users, { fields: [reviews.authorId], references: [users.id] }) }));

// ---- Auctions (eBay-style): a listing or business product sold to the highest bidder at a fixed end time.
// Proxy bidding: each bid stores the bidder's hidden maximum; the visible price is derived from all active bids (src/lib/auctions.ts).
export const auctions = sqliteTable('auctions', {
  id: pk(), ref: text('ref').notNull().unique(), // A-123456
  itemKind: text('item_kind').notNull(), itemId: text('item_id').notNull(), // listing | product
  sellerId: text('seller_id').notNull().references(() => users.id), title: text('title').notNull(), // title snapshot for lists and SMS
  startPrice: integer('start_price').notNull(), reserve: integer('reserve'), buyNow: integer('buy_now'), // reserve is never shown to anyone but the seller and staff
  durationDays: integer('duration_days').notNull(), startsAt: ts('starts_at'), endsAt: ts('ends_at'), // set when the item goes live (listings wait for verification)
  status: text('status').notNull().default('SCHEDULED'), // SCHEDULED | LIVE | AWAITING_PAYMENT | OFFERED (second chance) | PAID | ENDED (no sale) | CANCELLED
  outcome: text('outcome'), // sold | buy_now | second_chance | reserve_not_met | no_bids | unpaid | cancelled
  price: integer('price').notNull(), bidCount: integer('bid_count').notNull().default(0), bidders: integer('bidders').notNull().default(0),
  leaderId: text('leader_id'), leaderMax: integer('leader_max'), // the current high bidder and their hidden maximum
  winnerId: text('winner_id'), winningPrice: integer('winning_price'), payBy: ts('pay_by'), // payBy: payment deadline, or the second-chance offer deadline while OFFERED
  offerRound: integer('offer_round').notNull().default(0), passedOver: text('passed_over').notNull().default('[]'), // JSON user ids who didn't pay or declined
  payVia: text('pay_via'), // protect | direct | offline (Protect not live: winner pays the seller, the seller confirms)
  dealId: text('deal_id'), paymentId: text('payment_id'), fee: integer('fee'),
  payoutAmount: integer('payout_amount'), payoutStatus: text('payout_status'), payoutRef: text('payout_ref'),
  endingSoonSent: integer('ending_soon_sent', { mode: 'boolean' }).notNull().default(false),
  cancelReason: text('cancel_reason'), cancelledBy: text('cancelled_by'), endedAt: ts('ended_at'),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('auction_status').on(t.status, t.endsAt), index('auction_item').on(t.itemKind, t.itemId), index('auction_seller').on(t.sellerId)]);
export const bids = sqliteTable('bids', {
  id: pk(), auctionId: text('auction_id').notNull().references(() => auctions.id, { onDelete: 'cascade' }),
  bidderId: text('bidder_id').notNull().references(() => users.id), maxAmount: integer('max_amount').notNull(),
  status: text('status').notNull().default('ACTIVE'), // ACTIVE | CANCELLED (by staff)
  cancelReason: text('cancel_reason'), createdAt: created(),
}, (t) => [index('bid_auction').on(t.auctionId, t.status), index('bid_bidder').on(t.bidderId)]);
export const auctionEvents = sqliteTable('auction_events', {
  id: pk(), auctionId: text('auction_id').notNull().references(() => auctions.id, { onDelete: 'cascade' }),
  status: text('status').notNull(), note: text('note').notNull().default(''), actor: text('actor').notNull().default('system'), // seller | bidder | staff | system
  createdAt: created(),
});
export const watches = sqliteTable('auction_watches', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  auctionId: text('auction_id').notNull().references(() => auctions.id, { onDelete: 'cascade' }), createdAt: created(),
}, (t) => [primaryKey({ columns: [t.userId, t.auctionId] }), index('watch_auction').on(t.auctionId)]);
export type Auction = typeof auctions.$inferSelect;
export type Bid = typeof bids.$inferSelect;

// ---- IsokoX Messages: one conversation per item and buyer. Stays and auctions talk here until the deal is paid
// (contact details typed before that are hidden, src/lib/messages.ts); classifieds may use it too.
export const conversations = sqliteTable('conversations', {
  id: pk(), itemKind: text('item_kind').notNull(), itemId: text('item_id').notNull(), // listing | product
  buyerId: text('buyer_id').notNull().references(() => users.id), sellerId: text('seller_id').notNull().references(() => users.id),
  title: text('title').notNull(), href: text('href').notNull(), // snapshot for the inbox
  lastAt: ts('last_at').notNull().$defaultFn(() => new Date()), lastText: text('last_text').notNull().default(''),
  buyerUnread: integer('buyer_unread').notNull().default(0), sellerUnread: integer('seller_unread').notNull().default(0),
  createdAt: created(),
}, (t) => [index('conv_buyer').on(t.buyerId), index('conv_seller').on(t.sellerId), index('conv_item').on(t.itemKind, t.itemId, t.buyerId)]);
export const messages = sqliteTable('messages', {
  id: pk(), conversationId: text('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  senderId: text('sender_id').notNull().references(() => users.id), body: text('body').notNull(),
  masked: integer('masked', { mode: 'boolean' }).notNull().default(false), // contact details were hidden before the deal was paid
  createdAt: created(),
}, (t) => [index('msg_conv').on(t.conversationId)]);
/** Offers inside a conversation (eBay Best Offer, Alibaba quotes): the buyer offers, the other side accepts, declines or counters. */
export const offers = sqliteTable('offers', {
  id: pk(), conversationId: text('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  fromId: text('from_id').notNull().references(() => users.id), toId: text('to_id').notNull().references(() => users.id),
  amount: integer('amount').notNull(), qty: integer('qty'), // price per unit; qty for bulk quotes
  status: text('status').notNull().default('PENDING'), // PENDING | ACCEPTED | DECLINED | COUNTERED | REPLACED
  createdAt: created(),
}, (t) => [index('offer_conv').on(t.conversationId)]);
export type Offer = typeof offers.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;

// ---- Food orders paid on IsokoX ("Pay now with Mobile Money"). The money is held only until the restaurant accepts
// (FOOD.acceptMinutes); then it is paid out less the fee. No answer or a decline = full refund. src/lib/foodOrders.ts.
export const foodOrders = sqliteTable('food_orders', {
  id: pk(), ref: text('ref').notNull().unique(), // F-123456
  businessId: text('business_id').notNull().references(() => businesses.id), userId: text('user_id').notNull().references(() => users.id),
  items: text('items').notNull(), // JSON [{ ref, title, price, qty }], prices from the database at order time
  food: integer('food').notNull(), deliveryFee: integer('delivery_fee').notNull().default(0), total: integer('total').notNull(),
  mode: text('mode').notNull(), district: text('district'), address: text('address'), name: text('name'), note: text('note'),
  payerPhone: text('payer_phone').notNull(), method: text('method').notNull(), paymentId: text('payment_id'),
  status: text('status').notNull().default('AWAITING_PAYMENT'), // AWAITING_PAYMENT | PAID (waiting for the restaurant) | ACCEPTED | DONE | DECLINED | EXPIRED | FAILED
  acceptBy: ts('accept_by'), fee: integer('fee'), payout: integer('payout'), payoutStatus: text('payout_status'), payoutRef: text('payout_ref'), refundStatus: text('refund_status'),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('food_order_biz').on(t.businessId), index('food_order_user').on(t.userId)]);
export type FoodOrder = typeof foodOrders.$inferSelect;

// Uploaded photos and business documents when FILE_STORE=db (free hosting without a disk). name = "public/<file>" or "private/<file>".
export const files = sqliteTable('files', {
  name: text('name').primaryKey(), type: text('type').notNull(), data: blob('data', { mode: 'buffer' }).notNull(), createdAt: created(),
});

// Password reset by text-message code (/login/reset). The code is stored hashed, expires, and allows a few tries.
export const passwordResets = sqliteTable('password_resets', {
  id: pk(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  codeHash: text('code_hash').notNull(), expiresAt: ts('expires_at').notNull(), attempts: integer('attempts').notNull().default(0),
  usedAt: ts('used_at'), createdAt: created(),
}, (t) => [index('reset_user').on(t.userId)]);
