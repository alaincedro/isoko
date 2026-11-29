'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getUser, requireCustomer } from '@/lib/session';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { catBySlug, loadCatalog } from '@/lib/catalog';
import { acceptOffer, auctionFor, buyNow, createAuction, declineOffer, getAuction, parseTerms, payAuction, placeBid, relist, sellerConfirmPaid, termsProblem, toggleWatch, type Terms } from '@/lib/auctions';
import { PRICING } from '@/lib/config';
import { normPhone, rwf } from '@/lib/util';

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) || '').trim().slice(0, max);
/** Only same-site paths, so a crafted form can't bounce people elsewhere. */
const safeBack = (v: string) => (/^\/[a-zA-Z0-9/_\-.?=&%]*$/.test(v) && !v.startsWith('//') ? v : '/');

export type BidState = { ok?: boolean; leading?: boolean; message?: string; at?: number };
/** Bid box (useActionState): place or raise a maximum bid. */
export async function placeBidAction(_: BidState, fd: FormData): Promise<BidState> {
  const u = await getUser();
  if (!u) return { message: 'Log in to bid.' };
  if (u.role === 'STAFF') return { message: 'Staff accounts can’t bid.' };
  const a = await getAuction(str(fd, 'auctionId', 60));
  if (!a) return { message: 'This auction is no longer available.' };
  const max = parseInt(str(fd, 'max', 20).replace(/[^\d]/g, ''), 10);
  const r = await placeBid(a, u.id, max);
  revalidatePath(safeBack(str(fd, 'back')).split('?')[0]);
  if (!r.ok) return { ok: false, message: r.error, at: Date.now() };
  return r.leading
    ? { ok: true, leading: true, at: Date.now(), message: `You're the highest bidder at ${rwf(r.price)}.${r.reserveMet ? '' : ' The reserve price hasn’t been met yet.'} We'll text you if someone outbids you.` }
    : { ok: true, leading: false, at: Date.now(), message: `You've been outbid: another bidder's maximum is higher. The price is now ${rwf(r.price)}. Try a higher maximum.` };
}

export async function buyNowAction(fd: FormData) {
  const back = safeBack(str(fd, 'back'));
  const u = await requireCustomer(back);
  const a = await getAuction(str(fd, 'auctionId', 60));
  if (!a) redirect(back);
  const r = await buyNow(a, u.id);
  if (r.error) redirect(`${back}${back.includes('?') ? '&' : '?'}auction=bin-gone#auction`);
  redirect(`/auctions/${a.id}?bought=1`);
}

export async function toggleWatchAction(fd: FormData) {
  const back = safeBack(str(fd, 'back'));
  const u = await requireCustomer(back);
  const id = str(fd, 'auctionId', 60);
  if (await getAuction(id)) await toggleWatch(u.id, id);
  revalidatePath(back.split('?')[0]);
  redirect(back + '#auction');
}

export async function payAuctionAction(fd: FormData) {
  const id = str(fd, 'auctionId', 60);
  const u = await requireCustomer(`/auctions/${id}`);
  const a = await getAuction(id);
  if (!a) redirect('/account?mode=using&tab=bids');
  const method = PRICING.methods.some((m) => m.key === str(fd, 'method')) ? str(fd, 'method') : '';
  const phone = normPhone(str(fd, 'phone', 30));
  if (!method || !phone) redirect(`/auctions/${id}?error=phone`);
  const r = await payAuction(a, u.id, { method, phone });
  if (r.error) redirect(`/auctions/${id}?error=pay`);
  redirect(r.checkout ?? (r.dealId ? `/protect/${r.dealId}` : `/auctions/${id}?paid=1`));
}

async function mine(fd: FormData) {
  const id = str(fd, 'auctionId', 60);
  const u = await requireCustomer(`/auctions/${id}`);
  const a = await getAuction(id);
  if (!a) redirect('/account');
  return { u, a };
}
export async function acceptOfferAction(fd: FormData) { const { u, a } = await mine(fd); await acceptOffer(a, u.id); redirect(`/auctions/${a.id}`); }
export async function declineOfferAction(fd: FormData) { const { u, a } = await mine(fd); await declineOffer(a, u.id); redirect('/account?mode=using&tab=bids'); }
export async function confirmPaidAction(fd: FormData) { const { u, a } = await mine(fd); await sellerConfirmPaid(a, u.id); redirect(`/auctions/${a.id}`); }
export async function relistAction(fd: FormData) {
  const { u, a } = await mine(fd);
  const n = await relist(a, u.id);
  redirect(n ? `/auctions/${n.id}?relisted=1` : `/account?mode=hosting&tab=auctions&error=relist`);
}

/** "Auction it" on a listing you already posted (for sale, in a category with the Auctions tool, no auction under way). */
export async function auctionListingAction(fd: FormData) {
  const ref = str(fd, 'ref', 20);
  const u = await requireCustomer(`/account/listings/${ref}/auction`);
  await loadCatalog();
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, u.id))).limit(1);
  if (!l || l.mode !== 'sale' || !catBySlug(l.category)?.tools.includes('auctions') || ['REMOVED', 'CLOSED', 'EXPIRED'].includes(l.status)) redirect('/account?mode=hosting&tab=listings');
  const open = await auctionFor('listing', l.id);
  if (open && ['SCHEDULED', 'LIVE', 'AWAITING_PAYMENT', 'OFFERED'].includes(open.status)) redirect(`/auctions/${open.id}`);
  const t = parseTerms(fd), why = termsProblem(t);
  if (why) redirect(`/account/listings/${ref}/auction?error=${encodeURIComponent(why)}`);
  const live = l.status === 'LIVE' && (!l.expiresAt || l.expiresAt > new Date());
  const a = await createAuction({ kind: 'listing', id: l.id, ref: l.ref, title: l.title, sellerId: u.id, category: l.category, href: `/listings/${l.ref}`, live, sellerPhone: l.contactPhone }, t as Terms);
  revalidatePath('/account');
  redirect(`/auctions/${a.id}`);
}
