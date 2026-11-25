import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

const pk = () => text('id').primaryKey().$defaultFn(() => crypto.randomUUID());
const ts = (name: string) => integer(name, { mode: 'timestamp_ms' });
const created = () => ts('created_at').notNull().$defaultFn(() => new Date());

export const users = sqliteTable('users', {
  id: pk(), phone: text('phone').notNull().unique(), name: text('name'), email: text('email'),
  lang: text('lang').notNull().default('en'),
  role: text('role').notNull().default('USER'), // USER | AGENT | STAFF
  staffRole: text('staff_role'), // ADMIN | VERIFIER | CALLCENTRE | FINANCE
  suspended: integer('suspended', { mode: 'boolean' }).notNull().default(false), createdAt: created(),
});
export const otpCodes = sqliteTable('otp_codes', {
  id: pk(), phone: text('phone').notNull(), codeHash: text('code_hash').notNull(), expiresAt: ts('expires_at').notNull(),
  attempts: integer('attempts').notNull().default(0), usedAt: ts('used_at'), createdAt: created(),
}, (t) => [index('otp_phone').on(t.phone)]);

export const listings = sqliteTable('listings', {
  id: pk(), ref: text('ref').notNull().unique(), ownerId: text('owner_id').notNull().references(() => users.id),
  category: text('category').notNull(), // home | land | vehicle | electronics | furniture
  mode: text('mode').notNull(), // sale | rent
  title: text('title').notNull(), description: text('description').notNull().default(''),
  district: text('district').notNull(), sector: text('sector'), address: text('address'),
  price: integer('price'), priceUnit: text('price_unit').notNull().default('once'), // once | month | day
  bedrooms: integer('bedrooms'), bathrooms: integer('bathrooms'), sizeSqm: integer('size_sqm'),
  attrs: text('attrs').notNull().default('{}'), // JSON: category-specific fields
  contactName: text('contact_name').notNull(), contactPhone: text('contact_phone').notNull(),
  status: text('status').notNull().default('DRAFT'), // DRAFT | PENDING_VISIT | NEEDS_INFO | LIVE | EXPIRED | CLOSED | REMOVED
  needsInfoNote: text('needs_info_note'),
  plan: text('plan').notNull().default('standard'), tag: text('tag'), promotedUntil: ts('promoted_until'),
  verified: integer('verified', { mode: 'boolean' }).notNull().default(false), verifiedAt: ts('verified_at'),
  publishedAt: ts('published_at'), expiresAt: ts('expires_at'),
  views: integer('views').notNull().default(0), calls: integer('calls').notNull().default(0), whatsapps: integer('whatsapps').notNull().default(0),
  createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
}, (t) => [index('listing_status').on(t.status, t.category, t.district)]);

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
  kind: text('kind').notNull(), // PREMIUM | BUSINESS
  days: integer('days'), tag: text('tag'), amount: integer('amount').notNull(), currency: text('currency').notNull().default('RWF'),
  method: text('method').notNull(), payerPhone: text('payer_phone'),
  status: text('status').notNull().default('PENDING'), // PENDING | PAID | FAILED | REFUNDED
  providerRef: text('provider_ref'), createdAt: created(), updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
});
export const reports = sqliteTable('reports', {
  id: pk(), listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }), reporterId: text('reporter_id'),
  reason: text('reason').notNull(), status: text('status').notNull().default('OPEN'), // OPEN | RESOLVED | DISMISSED
  createdAt: created(),
});
export const businesses = sqliteTable('businesses', {
  id: pk(), ownerId: text('owner_id').references(() => users.id), name: text('name').notNull(), sector: text('sector').notNull(),
  district: text('district').notNull(), phone: text('phone').notNull(), about: text('about').notNull().default(''),
  verified: integer('verified', { mode: 'boolean' }).notNull().default(false), plan: text('plan').notNull().default('free'), createdAt: created(),
});

export const usersRel = relations(users, ({ one, many }) => ({ agent: one(agents, { fields: [users.id], references: [agents.userId] }), listings: many(listings), requests: many(requests) }));
export const agentsRel = relations(agents, ({ one }) => ({ user: one(users, { fields: [agents.userId], references: [users.id] }) }));
export const listingsRel = relations(listings, ({ one, many }) => ({ owner: one(users, { fields: [listings.ownerId], references: [users.id] }), photos: many(photos), visits: many(visits), reports: many(reports), payments: many(payments) }));
export const photosRel = relations(photos, ({ one }) => ({ listing: one(listings, { fields: [photos.listingId], references: [listings.id] }) }));
export const favRel = relations(favorites, ({ one }) => ({ listing: one(listings, { fields: [favorites.listingId], references: [listings.id] }) }));
export const visitsRel = relations(visits, ({ one }) => ({ listing: one(listings, { fields: [visits.listingId], references: [listings.id] }) }));
export const paymentsRel = relations(payments, ({ one }) => ({ user: one(users, { fields: [payments.userId], references: [users.id] }), listing: one(listings, { fields: [payments.listingId], references: [listings.id] }) }));
export const reportsRel = relations(reports, ({ one }) => ({ listing: one(listings, { fields: [reports.listingId], references: [listings.id] }) }));
export const requestsRel = relations(requests, ({ one, many }) => ({ user: one(users, { fields: [requests.userId], references: [users.id] }), events: many(requestEvents) }));
export const eventsRel = relations(requestEvents, ({ one }) => ({ request: one(requests, { fields: [requestEvents.requestId], references: [requests.id] }) }));

export type User = typeof users.$inferSelect;
export type Listing = typeof listings.$inferSelect;
export type Photo = typeof photos.$inferSelect;
export type Request = typeof requests.$inferSelect;
