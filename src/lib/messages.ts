import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db, schema } from './db';
import { sendSms } from './sms';
import { protectMode } from './config';
import { isNightlyStay } from './stays';
import { auctionFor, isRunning } from './auctions';
import type { Conversation } from '@/db/schema';

/**
 * IsokoX Messages. Where IsokoX takes the money (stays booked through IsokoX, auctions), buyer and seller talk here until
 * the deal is paid: phone numbers, emails and links typed before that are hidden, as on Airbnb. Once the booking is
 * confirmed or the auction is paid, contact details unlock on both sides. Classifieds keep Call and WhatsApp.
 */
const C = schema.conversations, M = schema.messages;
const SITE = () => process.env.SITE_URL || 'http://localhost:3000';

export type ItemRef = { kind: 'listing' | 'product'; id: string };
export type Guarded = 'stay' | 'auction' | null;

/** Is this item one where IsokoX holds the money (so contact goes through Messages until paid)? */
export async function guardOf(item: ItemRef): Promise<Guarded> {
  if (protectMode() !== 'live') return null; // payments not switched on: people deal directly, as before
  const a = await auctionFor(item.kind, item.id);
  if (a && (isRunning(a) || ['SCHEDULED', 'AWAITING_PAYMENT', 'OFFERED'].includes(a.status))) return 'auction';
  if (item.kind === 'listing') {
    const [l] = await db.select({ c: schema.listings.category, u: schema.listings.priceUnit, m: schema.listings.mode }).from(schema.listings).where(eq(schema.listings.id, item.id)).limit(1);
    return l && l.m === 'rent' && isNightlyStay(l.c, l.u) ? 'stay' : null;
  }
  const [p] = await db.select({ s: schema.products.sector, u: schema.products.priceUnit }).from(schema.products).where(eq(schema.products.id, item.id)).limit(1);
  return p && isNightlyStay(p.s, p.u) ? 'stay' : null;
}

/** Contact unlocks once money moved through IsokoX between these two people for this item. */
export async function unlocked(item: ItemRef, buyerId: string, sellerId: string): Promise<boolean> {
  const B = schema.bookings;
  const [bk] = await db.select({ id: B.id }).from(B).where(and(eq(B.itemKind, item.kind), eq(B.itemId, item.id), eq(B.guestId, buyerId), eq(B.hostId, sellerId), inArray(B.status, ['CONFIRMED', 'DISPUTED', 'COMPLETED']))).limit(1);
  if (bk) return true;
  const A = schema.auctions;
  const [a] = await db.select({ id: A.id }).from(A).where(and(eq(A.itemKind, item.kind), eq(A.itemId, item.id), eq(A.winnerId, buyerId), eq(A.sellerId, sellerId), eq(A.status, 'PAID'))).limit(1);
  return !!a;
}

// Phone numbers (07x xxx xxxx, +250…, 9+ digits with spaces or dots), emails, links and WhatsApp / social handles.
const PHONE = /(?:\+?\s?250|\b0)?[\s.-]?7[\s.-]?[2389](?:[\s.-]?\d){7}\b|(?:\d[\s.-]?){9,}\d/g;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/g;
const LINK = /\b(?:https?:\/\/|www\.)\S+|\b(?:wa\.me|chat\.whatsapp\.com|t\.me|instagram\.com|facebook\.com|fb\.com)\/\S*/gi;
const HANDLE = /(?:^|\s)@[a-z0-9_.]{3,}/gi;
// Numbers spelled out to dodge the filter ("zero seven eight…", "zeru karindwi umunani…", "zéro sept huit…"), mixed
// with digits too: 7 or more number words / digits in a row count as a phone number.
const DIGIT_WORDS = ['zero', 'oh', 'o', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'double', 'triple',
  'zeru', 'zero', 'rimwe', 'kabiri', 'gatatu', 'kane', 'gatanu', 'gatandatu', 'karindwi', 'umunani', 'icyenda',
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'sept', 'huit', 'neuf'];
const SPELLED = new RegExp(`(?:\\b(?:${DIGIT_WORDS.join('|')}|\\d)\\b[\\s,.\\-]*){7,}`, 'gi');
/** Hide contact details. Returns the cleaned text and whether anything was hidden. */
export function maskContacts(text: string) {
  let masked = false;
  const out = text.replace(LINK, () => { masked = true; return '[link hidden]'; }).replace(EMAIL, () => { masked = true; return '[email hidden]'; })
    .replace(PHONE, (m) => (m.replace(/\D/g, '').length >= 9 ? ((masked = true), '[number hidden]') : m)).replace(HANDLE, (m) => { masked = true; return m.replace(/@\S+/, '[handle hidden]'); })
    .replace(SPELLED, () => { masked = true; return '[number hidden] '; });
  return { text: out, masked };
}

/** The item behind a conversation: who sells it, its title and page. */
export async function itemInfo(item: ItemRef) {
  if (item.kind === 'listing') {
    const [l] = await db.select({ owner: schema.listings.ownerId, title: schema.listings.title, ref: schema.listings.ref }).from(schema.listings).where(eq(schema.listings.id, item.id)).limit(1);
    return l ? { sellerId: l.owner, title: l.title, href: `/listings/${l.ref}` } : null;
  }
  const [r] = await db.select({ owner: schema.businesses.ownerId, title: schema.products.title, ref: schema.products.ref, slug: schema.businesses.slug }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(eq(schema.products.id, item.id)).limit(1);
  return r?.owner ? { sellerId: r.owner, title: r.title, href: `/b/${r.slug}/p/${r.ref}` } : null;
}

/** Open (or reuse) the buyer's conversation about an item. */
export async function openConversation(item: ItemRef, buyerId: string): Promise<Conversation | { error: string }> {
  const info = await itemInfo(item);
  if (!info) return { error: 'This item is no longer available.' };
  if (info.sellerId === buyerId) return { error: 'This is your own item.' };
  const [ex] = await db.select().from(C).where(and(eq(C.itemKind, item.kind), eq(C.itemId, item.id), eq(C.buyerId, buyerId))).limit(1);
  if (ex) return ex;
  const [c] = await db.insert(C).values({ itemKind: item.kind, itemId: item.id, buyerId, sellerId: info.sellerId, title: info.title, href: info.href }).returning();
  return c;
}

export const getConversation = async (id: string) => (await db.select().from(C).where(eq(C.id, id)).limit(1))[0];
export const isParty = (c: Conversation, userId: string) => c.buyerId === userId || c.sellerId === userId;

/** Send a message. Before the deal is paid on a guarded item, contact details are hidden. Texts the other side. */
export async function sendMessage(c: Conversation, userId: string, raw: string) {
  const body = raw.trim().slice(0, 2000);
  if (!body) return { error: 'Write a message first.' };
  if (!isParty(c, userId)) return { error: 'Not your conversation.' };
  const item = { kind: c.itemKind as 'listing' | 'product', id: c.itemId };
  const guard = await guardOf(item);
  const open = !guard || (await unlocked(item, c.buyerId, c.sellerId));
  const { text, masked } = open ? { text: body, masked: false } : maskContacts(body);
  await db.insert(M).values({ conversationId: c.id, senderId: userId, body: text, masked });
  const toBuyer = userId === c.sellerId;
  const wasUnread = toBuyer ? c.buyerUnread : c.sellerUnread;
  await db.update(C).set({ lastAt: new Date(), lastText: text.slice(0, 140), ...(toBuyer ? { buyerUnread: sql`${C.buyerUnread} + 1` } : { sellerUnread: sql`${C.sellerUnread} + 1` }) }).where(eq(C.id, c.id));
  // One text per unread streak, so a chatty thread doesn't flood the other person's phone.
  if (!wasUnread) {
    const [to] = await db.select({ phone: schema.users.phone }).from(schema.users).where(eq(schema.users.id, toBuyer ? c.buyerId : c.sellerId)).limit(1);
    if (to?.phone) await sendSms(to.phone, `IsokoX: new message about "${c.title.slice(0, 50)}". Reply here: ${SITE()}/messages/${c.id}`).catch(() => {});
  }
  return { masked };
}

export async function markRead(c: Conversation, userId: string) {
  if (c.buyerId === userId && c.buyerUnread) await db.update(C).set({ buyerUnread: 0 }).where(eq(C.id, c.id));
  if (c.sellerId === userId && c.sellerUnread) await db.update(C).set({ sellerUnread: 0 }).where(eq(C.id, c.id));
}
export async function unreadCount(userId: string) {
  const [r] = await db.select({ n: sql<number>`coalesce(sum(case when ${C.buyerId} = ${userId} then ${C.buyerUnread} else ${C.sellerUnread} end), 0)` }).from(C).where(or(eq(C.buyerId, userId), eq(C.sellerId, userId)));
  return Number(r?.n ?? 0);
}
export const inbox = (userId: string) => db.select().from(C).where(or(eq(C.buyerId, userId), eq(C.sellerId, userId))).orderBy(desc(C.lastAt)).limit(100);
export const thread = (id: string) => db.select().from(M).where(eq(M.conversationId, id)).orderBy(M.createdAt);

/**
 * Staff may read a conversation only when it is evidence: the item has a stay booking in dispute between these two,
 * or the listing has an open report.
 */
export async function staffMayRead(c: Conversation) {
  const B = schema.bookings;
  const [d] = await db.select({ id: B.id }).from(B).where(and(eq(B.itemKind, c.itemKind), eq(B.itemId, c.itemId), eq(B.guestId, c.buyerId), eq(B.status, 'DISPUTED'))).limit(1);
  if (d) return true;
  if (c.itemKind !== 'listing') return false;
  const R = schema.reports;
  const [r] = await db.select({ id: R.id }).from(R).where(and(eq(R.listingId, c.itemId), eq(R.status, 'OPEN'))).limit(1);
  return !!r;
}
