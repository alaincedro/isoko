import { sqliteTable, text, integer, primaryKey, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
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
});

// Site-wide category tree, managed by admins (Admin → Categories). Top level: parentId null. Sub-categories: parentId set.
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
  space: text('space').notNull().default('shop'), // top-level tab it belongs to: stays | rentbuy | shop (see SPACES in config)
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
  kind: text('kind').notNull(), // PREMIUM | BUSINESS | PROTECT (money held for a deal; only the fee is revenue)
  dealId: text('deal_id'), bookingId: text('booking_id'),
  days: integer('days'), tag: text('tag'), amount: integer('amount').notNull(), currency: text('currency').notNull().default('RWF'),
  method: text('method').notNull(), payerPhone: text('payer_phone'),
  status: text('status').notNull().default('PENDING'), // PENDING | PAID | FAILED | REFUNDED
  providerRef: text('provider_ref'), createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
});
// Isoko Protect: the buyer's money is held by Isoko until they confirm the handover, then paid out to the owner.
export const deals = sqliteTable('protect_deals', {
  id: pk(), ref: text('ref').notNull().unique(), listingId: text('listing_id').notNull().references(() => listings.id),
  buyerId: text('buyer_id').notNull().references(() => users.id), ownerId: text('owner_id').notNull().references(() => users.id),
  amount: integer('amount').notNull(), // paid to the owner on release
  fee: integer('fee').notNull(), // Isoko's service fee, paid by the buyer on top
  currency: text('currency').notNull().default('RWF'), purpose: text('purpose').notNull(), // rent | sale_deposit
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

// Stay bookings: the guest pays Isoko, the host accepts, Isoko pays the host after check-in (Isoko Protect for stays).
export const bookings = sqliteTable('bookings', {
  id: pk(), ref: text('ref').notNull().unique(),
  itemKind: text('item_kind').notNull(), itemId: text('item_id').notNull(), // listing | product
  guestId: text('guest_id').notNull().references(() => users.id), hostId: text('host_id').notNull().references(() => users.id),
  checkin: text('checkin').notNull(), checkout: text('checkout').notNull(), nights: integer('nights').notNull(), guests: integer('guests').notNull(),
  nightly: integer('nightly').notNull(), subtotal: integer('subtotal').notNull(), // nightly x nights
  guestFee: integer('guest_fee').notNull(), hostFee: integer('host_fee').notNull(), feeModel: text('fee_model').notNull(), // split | host_only
  total: integer('total').notNull(), // what the guest pays = subtotal + guestFee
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
