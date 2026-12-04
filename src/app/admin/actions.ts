'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, asc, count, eq, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireStaff } from '@/lib/session';
import { BUSINESS_CHECKS, BUSINESS_TOOLS, DEFAULT_SPACE, ONLINE_PACKAGES, POLICY, REQUEST_STATUS, STAFF_ROLES, STAY_BOOKING, isSpace } from '@/lib/config';
import { markPaid } from '@/lib/payments';
import { applyEdit, type EditData } from '@/lib/listingEdits';
import { invalidateCatalog, slugifyCat } from '@/lib/catalog';
import { confirmTransfer, getDeal, refundDeal, resolveDispute } from '@/lib/protect';
import { confirmBookingTransfer, getBooking, resolveBooking, staffRefundBooking } from '@/lib/bookings';
import { rolesFor } from '@/lib/adminNav';
import { hashPassword, normUsername, PASSWORD_MIN } from '@/lib/password';

const id = (fd: FormData, k = 'id') => String(fd.get(k) || '');
const done = (path: string) => { revalidatePath(path); revalidatePath('/admin'); };
// Return to the page the action came from (keeps filters/search), with a success message.
const back = (fd: FormData, fallback: string, key: string): never => {
  const b = String(fd.get('back') || '');
  const base = b.startsWith('/admin') && !b.startsWith('//') ? b : fallback;
  redirect(base + (base.includes('?') ? '&' : '?') + 'done=' + key);
};
const CHECK_KEYS = ['ownership', 'address', 'photos', 'price', 'description'];

// ---- verification
// Saves the checklist from the form. Creates a check record for listings that had no visit booked.
async function writeChecklist(fd: FormData, listingId: string, staffId: string) {
  const checklist = JSON.stringify(Object.fromEntries(CHECK_KEYS.map((k) => [k, fd.get(k) === 'on'])));
  const notes = String(fd.get('notes') || '').slice(0, 1000);
  const [v] = await db.select().from(schema.visits).where(eq(schema.visits.listingId, listingId)).limit(1);
  if (v) { await db.update(schema.visits).set({ checklist, notes }).where(eq(schema.visits.id, v.id)); return { ...v, checklist }; }
  const [nv] = await db.insert(schema.visits).values({ listingId, slot: 'Checked by phone or at the office', staffId, checklist, notes }).returning();
  return nv;
}
export async function saveChecklist(fd: FormData) {
  const u = await requireStaff(['VERIFIER']);
  await writeChecklist(fd, id(fd), u.id);
  done('/admin/verification'); redirect(`/admin/verification?ref=${id(fd, 'ref')}&done=saved`);
}
export async function assignVisit(fd: FormData) {
  const u = await requireStaff(['VERIFIER']);
  await db.update(schema.visits).set({ staffId: u.id }).where(eq(schema.visits.id, id(fd)));
  done('/admin/verification'); redirect(`/admin/verification?ref=${id(fd, 'ref')}&done=assigned`);
}
export async function approveListing(fd: FormData) {
  const u = await requireStaff(['VERIFIER']);
  const [l] = await db.select().from(schema.listings).where(eq(schema.listings.id, id(fd))).limit(1);
  if (!l) redirect('/admin/verification');
  const v = await writeChecklist(fd, l.id, u.id); // save what is ticked, then check it
  const c = JSON.parse(v.checklist || '{}') as Record<string, boolean>;
  if (!CHECK_KEYS.every((k) => c[k])) redirect(`/admin/verification?ref=${l.ref}&error=checklist`);
  await db.update(schema.visits).set({ status: 'DONE', staffId: v.staffId ?? u.id }).where(eq(schema.visits.id, v.id));
  const now = new Date();
  await db.update(schema.listings).set({ status: 'LIVE', verified: true, verifiedAt: now, publishedAt: now, expiresAt: l.onlineUntil ?? new Date(now.getTime() + POLICY.listingLiveDays * 86400000), needsInfoNote: null, updatedAt: now }).where(eq(schema.listings.id, l.id));
  done('/admin/verification'); redirect('/admin/verification?done=approved');
}
export async function requestChanges(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const note = String(fd.get('note') || '').trim().slice(0, 500);
  if (!note) redirect(`/admin/verification?ref=${id(fd, 'ref')}&error=note`);
  await db.update(schema.listings).set({ status: 'NEEDS_INFO', needsInfoNote: note, updatedAt: new Date() }).where(eq(schema.listings.id, id(fd)));
  done('/admin/verification'); redirect('/admin/verification?done=changes');
}
export async function rejectListing(fd: FormData) {
  await requireStaff(['VERIFIER']);
  await setRemoved(id(fd)); done('/admin/verification'); redirect('/admin/verification?done=rejected');
}
async function setRemoved(listingId: string) {
  await db.update(schema.listings).set({ status: 'REMOVED', promotedUntil: null, plan: 'standard', tag: null, updatedAt: new Date() }).where(eq(schema.listings.id, listingId));
  // policy: refund PAID promotions when we reject or remove a listing
  await db.update(schema.payments).set({ status: 'REFUNDED', updatedAt: new Date() }).where(and(eq(schema.payments.listingId, listingId), eq(schema.payments.status, 'PAID')));
}

// ---- requests
export async function updateRequest(fd: FormData) {
  const u = await requireStaff(['CALLCENTRE']);
  const status = String(fd.get('status'));
  if (!(REQUEST_STATUS as readonly string[]).includes(status)) redirect('/admin/requests');
  const [r] = await db.select().from(schema.requests).where(eq(schema.requests.id, id(fd))).limit(1);
  if (!r) redirect('/admin/requests');
  const note = String(fd.get('note') || '').trim().slice(0, 500);
  await db.update(schema.requests).set({ status, assigneeId: u.id, updatedAt: new Date() }).where(eq(schema.requests.id, r.id));
  if (status !== r.status || note) await db.insert(schema.requestEvents).values({ requestId: r.id, status, note });
  done('/admin/requests'); redirect('/admin/requests?done=request');
}

// ---- listings & reports
export async function adminRemoveListing(fd: FormData) { await requireStaff(['VERIFIER']); await setRemoved(id(fd)); done('/admin/listings'); back(fd, '/admin/listings', 'unpublished'); }
export async function adminRestoreListing(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const [l] = await db.select().from(schema.listings).where(eq(schema.listings.id, id(fd))).limit(1);
  if (l) await db.update(schema.listings).set({ status: l.verified ? 'LIVE' : 'PENDING_VISIT', updatedAt: new Date() }).where(eq(schema.listings.id, l.id));
  done('/admin/listings'); back(fd, '/admin/listings', 'restored');
}
export async function resolveReport(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const action = String(fd.get('action'));
  const [r] = await db.select().from(schema.reports).where(eq(schema.reports.id, id(fd))).limit(1);
  if (r) {
    await db.update(schema.reports).set({ status: action === 'dismiss' ? 'DISMISSED' : 'RESOLVED' }).where(eq(schema.reports.id, r.id));
    if (action === 'remove') await setRemoved(r.listingId);
  }
  done('/admin/listings'); back(fd, '/admin/listings', action === 'remove' ? 'unpublished' : 'report');
}

// ---- people
export async function toggleSuspend(fd: FormData) {
  await requireStaff([]);
  const [t] = await db.select().from(schema.users).where(eq(schema.users.id, id(fd))).limit(1);
  if (t && t.role !== 'STAFF') await db.update(schema.users).set({ suspended: !t.suspended }).where(eq(schema.users.id, t.id));
  done('/admin/people'); revalidatePath('/', 'layout'); back(fd, '/admin/people', t?.suspended ? 'reinstated' : 'suspended');
}
export async function setAgentStatus(fd: FormData) {
  await requireStaff([]);
  const status = String(fd.get('status')) === 'APPROVED' ? 'APPROVED' : 'SUSPENDED';
  const [a] = await db.select().from(schema.agents).where(eq(schema.agents.id, id(fd))).limit(1);
  if (a) { await db.update(schema.agents).set({ status }).where(eq(schema.agents.id, a.id)); await db.update(schema.users).set({ role: status === 'APPROVED' ? 'AGENT' : 'USER' }).where(and(eq(schema.users.id, a.userId), eq(schema.users.role, status === 'APPROVED' ? 'USER' : 'AGENT'))); }
  done('/admin/people'); back(fd, '/admin/people', 'agent');
}
// ---- owner edits to public listings
export async function approveEdit(fd: FormData) { await reviewEdit(fd, true); }
export async function rejectEdit(fd: FormData) { await reviewEdit(fd, false); }
async function reviewEdit(fd: FormData, ok: boolean) {
  const u = await requireStaff(['VERIFIER']);
  const E = schema.listingEdits;
  const [e] = await db.select().from(E).where(and(eq(E.id, id(fd)), eq(E.status, 'PENDING'))).limit(1);
  if (!e) redirect('/admin/edits');
  const note = String(fd.get('note') || '').trim().slice(0, 500);
  if (!ok && !note) redirect(`/admin/edits?id=${e.id}&error=note`);
  if (ok) await applyEdit(e.listingId, JSON.parse(e.data) as EditData);
  await db.update(E).set({ status: ok ? 'APPROVED' : 'REJECTED', note: note || null, reviewedBy: u.id, reviewedAt: new Date() }).where(eq(E.id, e.id));
  done('/admin/edits'); revalidatePath('/search'); revalidatePath('/');
  redirect('/admin/edits?done=' + (ok ? 'edit-approved' : 'edit-rejected'));
}

// ---- categories (ADMIN). Every change invalidates the catalog so the whole site updates at once.
const C = schema.categories;
const catDone = (key: string, extra = ''): never => { invalidateCatalog(); revalidatePath('/', 'layout'); redirect('/admin/categories?done=' + key + extra); };
const catErr = (e: string): never => redirect('/admin/categories?error=' + e);
const ICONS = ['home', 'bed', 'land', 'car', 'tech', 'sofa', 'building', 'shop', 'grid', 'heart', 'user', 'users', 'wallet', 'zap', 'camera', 'phone', 'chat', 'shield', 'list', 'flag', 'mail', 'eye', 'clock', 'pin'];
const catRules = (fd: FormData) => {
  const modes = ['sale', 'rent'].filter((m) => fd.get('mode_' + m) === 'on');
  const icon = String(fd.get('icon') || 'grid'), space = String(fd.get('space') || '');
  return { icon: ICONS.includes(icon) ? icon : 'grid', space: isSpace(space) ? space : DEFAULT_SPACE, blurb: String(fd.get('blurb') || '').trim().slice(0, 140), allowListings: fd.get('allowListings') === 'on', modes: (modes.length ? modes : ['sale']).join(','), needsVisit: fd.get('needsVisit') === 'on', condition: fd.get('condition') === 'on', tools: catTools(fd) };
};
const catTools = (fd: FormData) => BUSINESS_TOOLS.filter((t) => fd.get('tool_' + t.key) === 'on').map((t) => t.key).join(',');
export async function addCategory(fd: FormData) {
  await requireStaff([]);
  const name = String(fd.get('name') || '').trim().slice(0, 40);
  if (name.length < 2) catErr('name');
  let slug = slugifyCat(name);
  while ((await db.select({ id: C.id }).from(C).where(eq(C.slug, slug)).limit(1)).length) slug += '-2';
  const [{ n }] = await db.select({ n: count() }).from(C).where(isNull(C.parentId));
  await db.insert(C).values({ slug, name, position: n, prefix: name[0].toUpperCase(), ...catRules(fd) });
  catDone('cat-added');
}
export async function updateCategory(fd: FormData) {
  await requireStaff([]);
  const [c] = await db.select().from(C).where(eq(C.id, id(fd))).limit(1);
  if (!c || c.parentId) catErr('missing');
  const name = String(fd.get('name') || '').trim().slice(0, 40);
  if (name.length < 2) catErr('name');
  const rules = catRules(fd);
  // Built-in types keep the rules the code depends on (posting fields, visits); only their look and tab can change.
  await db.update(C).set(c.builtIn ? { name, icon: rules.icon, blurb: rules.blurb, space: rules.space, tools: rules.tools } : { name, ...rules }).where(eq(C.id, c.id)); // business tools can change on built-in types too
  catDone('cat-saved');
}
export async function addSubcategory(fd: FormData) {
  await requireStaff([]);
  const [parent] = await db.select().from(C).where(and(eq(C.id, id(fd, 'parentId')), isNull(C.parentId))).limit(1);
  const name = String(fd.get('name') || '').trim().slice(0, 40);
  if (!parent || name.length < 2) catErr('name');
  const siblings = await db.select().from(C).where(eq(C.parentId, parent.id));
  if (siblings.some((x) => x.name.toLowerCase() === name.toLowerCase())) catErr('dupe');
  await db.insert(C).values({ slug: `${parent.slug}--${slugifyCat(name)}-${siblings.length}`, name, parentId: parent.id, icon: parent.icon, position: siblings.length });
  catDone('sub-added');
}
export async function renameSubcategory(fd: FormData) {
  await requireStaff([]);
  const [sub] = await db.select().from(C).where(eq(C.id, id(fd))).limit(1);
  const name = String(fd.get('name') || '').trim().slice(0, 40);
  if (!sub?.parentId || name.length < 2) catErr('name');
  const [parent] = await db.select().from(C).where(eq(C.id, sub.parentId!)).limit(1);
  await db.update(C).set({ name }).where(eq(C.id, sub.id));
  // products store the sub-category name: keep them in it
  if (parent) await db.update(schema.products).set({ category: name }).where(and(eq(schema.products.sector, parent.slug), eq(schema.products.category, sub.name)));
  catDone('cat-saved');
}
export async function toggleCategory(fd: FormData) {
  await requireStaff([]);
  const [c] = await db.select().from(C).where(eq(C.id, id(fd))).limit(1);
  if (c) await db.update(C).set({ active: !c.active }).where(eq(C.id, c.id));
  catDone(c?.active ? 'cat-hidden' : 'cat-shown');
}
/** Usage that blocks a hard delete (nothing is ever orphaned: such categories can only be hidden). */
async function categoryUsage(c: { slug: string; parentId: string | null; name: string }, parentSlug?: string) {
  if (c.parentId) return (await db.select({ n: count() }).from(schema.products).where(and(eq(schema.products.sector, parentSlug ?? ''), eq(schema.products.category, c.name))))[0].n;
  const [[l], [p], [b], [r]] = await Promise.all([
    db.select({ n: count() }).from(schema.listings).where(eq(schema.listings.category, c.slug)),
    db.select({ n: count() }).from(schema.products).where(eq(schema.products.sector, c.slug)),
    db.select({ n: count() }).from(schema.businesses).where(eq(schema.businesses.sector, c.slug)),
    db.select({ n: count() }).from(schema.requests).where(eq(schema.requests.category, c.slug)),
  ]);
  return l.n + p.n + b.n + r.n;
}
export async function deleteCategory(fd: FormData) {
  await requireStaff([]);
  const [c] = await db.select().from(C).where(eq(C.id, id(fd))).limit(1);
  if (!c) catErr('missing');
  if (c.builtIn) catErr('builtin');
  const [parent] = c.parentId ? await db.select().from(C).where(eq(C.id, c.parentId)).limit(1) : [];
  const used = await categoryUsage(c, parent?.slug);
  if (used > 0) redirect(`/admin/categories?error=used&n=${used}`);
  if (!c.parentId) {
    const subs = await db.select().from(C).where(eq(C.parentId, c.id));
    for (const s of subs) if (await categoryUsage(s, c.slug)) redirect(`/admin/categories?error=used&n=${await categoryUsage(s, c.slug)}`);
    await db.delete(C).where(eq(C.parentId, c.id));
  }
  await db.delete(C).where(eq(C.id, c.id));
  catDone('cat-deleted');
}
export async function moveCategory(fd: FormData) {
  await requireStaff([]);
  const [c] = await db.select().from(C).where(eq(C.id, id(fd))).limit(1);
  if (!c) catErr('missing');
  const siblings = await db.select().from(C).where(c.parentId ? eq(C.parentId, c.parentId) : isNull(C.parentId)).orderBy(asc(C.position), asc(C.name));
  const i = siblings.findIndex((x) => x.id === c.id), j = i + (fd.get('dir') === 'up' ? -1 : 1);
  if (j >= 0 && j < siblings.length) {
    [siblings[i], siblings[j]] = [siblings[j], siblings[i]];
    for (const [k, x] of siblings.entries()) await db.update(C).set({ position: k }).where(eq(C.id, x.id));
  }
  catDone('cat-moved', c.parentId ? '' : '');
}

// ---- IsokoX Protect (FINANCE)
const dealFor = async (fd: FormData) => { await requireStaff(['FINANCE']); const d = await getDeal(id(fd)); if (!d) redirect('/admin/protect'); return d; };
export async function staffResolveDeal(fd: FormData) {
  const d = await dealFor(fd);
  const note = String(fd.get('note') || '').trim().slice(0, 500);
  const refund = Math.max(0, parseInt(String(fd.get('refund') || '0').replace(/\D/g, ''), 10) || 0);
  if (!note) redirect(`/admin/protect?id=${d.id}&error=note`);
  await resolveDispute(d, refund, note);
  done('/admin/protect'); redirect('/admin/protect?done=deal');
}
export async function staffRefundDeal(fd: FormData) {
  const d = await dealFor(fd);
  await refundDeal(d, String(fd.get('note') || 'Refunded by IsokoX.').slice(0, 300), 'staff');
  done('/admin/protect'); redirect('/admin/protect?done=deal');
}
export async function staffConfirmTransfer(fd: FormData) {
  const d = await dealFor(fd);
  const kind = fd.get('kind') === 'refund' ? 'refund' : 'payout';
  await confirmTransfer(d.id, kind, fd.get('ok') !== '0');
  done('/admin/protect'); redirect('/admin/protect?done=transfer');
}

// ---- stay bookings (same IsokoX Protect desk, FINANCE)
async function bookingFor(fd: FormData) {
  await requireStaff(['FINANCE']);
  const b = await getBooking(String(fd.get('id') || ''));
  if (!b) redirect('/admin/protect');
  return b;
}
export async function staffResolveBooking(fd: FormData) {
  const b = await bookingFor(fd);
  const note = String(fd.get('note') || '').trim().slice(0, 500);
  const refund = Math.max(0, parseInt(String(fd.get('refund') || '0').replace(/\D/g, ''), 10) || 0);
  if (!note) redirect(`/admin/protect?bk=${b.id}&error=note`);
  await resolveBooking(b, refund, note);
  done('/admin/protect'); redirect('/admin/protect?done=deal');
}
export async function staffRefundBookingAction(fd: FormData) {
  const b = await bookingFor(fd);
  await staffRefundBooking(b, String(fd.get('note') || 'Refunded by IsokoX.').slice(0, 300));
  done('/admin/protect'); redirect('/admin/protect?done=deal');
}
export async function staffConfirmBookingTransfer(fd: FormData) {
  const b = await bookingFor(fd);
  await confirmBookingTransfer(b.id, fd.get('kind') === 'refund' ? 'refund' : 'payout', fd.get('ok') !== '0');
  done('/admin/protect'); redirect('/admin/protect?done=transfer');
}

// ---- reviews (VERIFIER): hide a review that breaks the rules (abuse, personal data, off-topic, fake), or show it again
export async function staffHideReview(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const reason = String(fd.get('reason') || '').trim().slice(0, 200);
  if (!reason) redirect('/admin/reviews?error=reason');
  await db.update(schema.reviews).set({ status: 'HIDDEN', hiddenReason: reason }).where(eq(schema.reviews.id, id(fd)));
  revalidatePath('/', 'layout'); redirect('/admin/reviews?done=review-hidden');
}
export async function staffShowReview(fd: FormData) {
  await requireStaff(['VERIFIER']);
  await db.update(schema.reviews).set({ status: 'PUBLISHED', hiddenReason: null }).where(and(eq(schema.reviews.id, id(fd)), eq(schema.reviews.status, 'HIDDEN')));
  revalidatePath('/', 'layout'); redirect('/admin/reviews?done=review-shown');
}

// ---- online timers (ADMIN only): the period a paid package keeps a listing or product online
/** "2026-12-01T09:30" typed in Kigali time → Date. */
const kigali = (v: string) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? new Date(`${v}:00${STAY_BOOKING.tz}`) : null);
async function timerItem(ref: string) {
  const [l] = await db.select().from(schema.listings).where(eq(schema.listings.ref, ref)).limit(1);
  if (l) return { kind: 'listing' as const, l };
  const [p] = await db.select().from(schema.products).where(eq(schema.products.ref, ref)).limit(1);
  return p ? { kind: 'product' as const, p } : null;
}
export async function setOnlineTimer(fd: FormData) {
  const u = await requireStaff([]);
  const ref = String(fd.get('ref') || '').trim().toUpperCase();
  const back = (e: string): never => redirect(`/admin/timers?ref=${encodeURIComponent(ref)}&error=${e}`);
  const item = await timerItem(ref);
  if (!item) back('missing');
  const pkg = ONLINE_PACKAGES.find((x) => x.key === String(fd.get('package')));
  if (!pkg || !pkg.for.includes(item!.kind)) back('package');
  const from = kigali(String(fd.get('from') || '')) ?? new Date();
  let until = kigali(String(fd.get('until') || ''));
  if (!until && pkg!.days) until = new Date(from.getTime() + pkg!.days * 864e5);
  if (!until) back('until');
  if (until! <= from) back('order');
  if (until! <= new Date()) back('past');
  const patch = { onlineFrom: from, onlineUntil: until, onlinePackage: pkg!.key, onlineSetBy: u.id, onlineSetAt: new Date() };
  if (item!.kind === 'listing') {
    const l = item!.l;
    // The timer is the listing's end date; an expired, verified listing comes back for the paid period.
    await db.update(schema.listings).set({ ...patch, expiresAt: until, ...(l.status === 'EXPIRED' && l.verified ? { status: 'LIVE' } : {}), updatedAt: new Date() }).where(eq(schema.listings.id, l.id));
  } else await db.update(schema.products).set({ ...patch, updatedAt: new Date() }).where(eq(schema.products.id, item!.p.id));
  revalidatePath('/', 'layout'); done('/admin/timers'); redirect(`/admin/timers?ref=${encodeURIComponent(ref)}&done=timer`);
}
export async function clearOnlineTimer(fd: FormData) {
  await requireStaff([]);
  const ref = String(fd.get('ref') || '').trim().toUpperCase();
  const item = await timerItem(ref);
  const clear = { onlineFrom: null, onlineUntil: null, onlinePackage: null, onlineSetBy: null, onlineSetAt: null };
  if (item?.kind === 'listing') await db.update(schema.listings).set({ ...clear, expiresAt: new Date(Date.now() + POLICY.listingLiveDays * 864e5), updatedAt: new Date() }).where(eq(schema.listings.id, item.l.id));
  if (item?.kind === 'product') await db.update(schema.products).set({ ...clear, updatedAt: new Date() }).where(eq(schema.products.id, item.p.id));
  revalidatePath('/', 'layout'); done('/admin/timers'); redirect(`/admin/timers?ref=${encodeURIComponent(ref)}&done=timer-cleared`);
}

// ---- businesses (proof-of-business review and product moderation)
// One action per button (formAction): a submit button's own name/value is not reliable in server-action forms.
export async function approveBusiness(fd: FormData) { await reviewBusiness(fd, 'approve'); }
export async function askBusinessInfo(fd: FormData) { await reviewBusiness(fd, 'info'); }
export async function rejectBusiness(fd: FormData) { await reviewBusiness(fd, 'reject'); }
async function reviewBusiness(fd: FormData, decision: 'approve' | 'info' | 'reject') {
  const u = await requireStaff(['VERIFIER']);
  const note = String(fd.get('note') || '').trim().slice(0, 1000);
  const checklist = JSON.stringify(Object.fromEntries(BUSINESS_CHECKS.map((c) => [c.key, fd.get(c.key) === 'on'])));
  const B = schema.businesses;
  const [b] = await db.select().from(B).where(eq(B.id, id(fd))).limit(1);
  if (!b) back(fd, '/admin/businesses', 'business');
  if (decision === 'approve' && !BUSINESS_CHECKS.every((c) => fd.get(c.key) === 'on')) redirect(`/admin/businesses?id=${b.id}&error=checks`);
  if (decision !== 'approve' && !note) redirect(`/admin/businesses?id=${b.id}&error=note`);
  const status = decision === 'approve' ? 'APPROVED' : decision === 'reject' ? 'REJECTED' : 'NEEDS_INFO';
  await db.update(B).set({ status, verified: status === 'APPROVED', reviewNote: note || null, checklist, reviewedBy: u.id, reviewedAt: new Date(), updatedAt: new Date() }).where(eq(B.id, b.id));
  done('/admin/businesses'); revalidatePath('/businesses');
  redirect('/admin/businesses?done=biz-' + status.toLowerCase());
}
export async function setBusinessSuspended(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const B = schema.businesses;
  const [b] = await db.select().from(B).where(eq(B.id, id(fd))).limit(1);
  if (b && ['APPROVED', 'SUSPENDED'].includes(b.status)) {
    const status = b.status === 'APPROVED' ? 'SUSPENDED' : 'APPROVED';
    await db.update(B).set({ status, verified: status === 'APPROVED', updatedAt: new Date() }).where(eq(B.id, b.id));
  }
  done('/admin/businesses'); revalidatePath('/businesses'); back(fd, '/admin/businesses', 'business');
}
export async function moderateProduct(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const P = schema.products;
  const [p] = await db.select().from(P).where(eq(P.id, id(fd))).limit(1);
  if (p) await db.update(P).set(p.status === 'REMOVED' ? { status: 'LIVE', removedReason: null } : { status: 'REMOVED', removedReason: String(fd.get('reason') || 'Removed by IsokoX staff').slice(0, 200) }).where(eq(P.id, p.id));
  done('/admin/businesses'); back(fd, '/admin/businesses', 'product');
}
// Admin sets a temporary password for someone who forgot theirs (also clears any lockout).
export async function resetPassword(fd: FormData) {
  await requireStaff([]);
  const password = String(fd.get('password') || '');
  if (password.length < PASSWORD_MIN) redirect('/admin/people?error=password');
  await db.update(schema.users).set({ passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null }).where(eq(schema.users.id, id(fd)));
  done('/admin/people'); back(fd, '/admin/people', 'password');
}

// ---- revenue
export async function confirmPayment(fd: FormData) { await requireStaff(['FINANCE']); await markPaid(id(fd)); done('/admin/revenue'); redirect('/admin/revenue?done=paid'); }
export async function refundPayment(fd: FormData) {
  await requireStaff(['FINANCE']);
  const [p] = await db.select().from(schema.payments).where(eq(schema.payments.id, id(fd))).limit(1);
  if (p && p.status === 'PAID' && p.kind !== 'PROTECT') { // Protect money is refunded from the Protect console
    await db.update(schema.payments).set({ status: 'REFUNDED', updatedAt: new Date() }).where(eq(schema.payments.id, p.id));
    if (p.listingId) await db.update(schema.listings).set({ promotedUntil: null, plan: 'standard', tag: null }).where(eq(schema.listings.id, p.listingId));
    if (p.kind === 'PLAN') { const { onPlanRefunded } = await import('@/lib/listingPlans'); await onPlanRefunded(p); }
  }
  done('/admin/revenue'); redirect('/admin/revenue?done=refunded');
}

// ---- settings
export async function addStaff(fd: FormData) {
  await requireStaff([]);
  const username = normUsername(String(fd.get('username') || '')); const role = String(fd.get('staffRole'));
  if (!username || !(STAFF_ROLES as readonly string[]).includes(role)) redirect('/admin/settings?error=1');
  const [ex] = await db.select().from(schema.users).where(eq(schema.users.username, username)).limit(1);
  if (ex) await db.update(schema.users).set({ role: 'STAFF', staffRole: role, name: ex.name ?? (String(fd.get('name') || '') || null) }).where(eq(schema.users.id, ex.id));
  else {
    const password = String(fd.get('password') || '');
    if (password.length < PASSWORD_MIN) redirect('/admin/settings?error=password');
    await db.insert(schema.users).values({ username, passwordHash: await hashPassword(password), name: String(fd.get('name') || '') || null, role: 'STAFF', staffRole: role });
  }
  done('/admin/settings'); redirect('/admin/settings?done=staff');
}
export async function removeStaff(fd: FormData) {
  const me = await requireStaff([]);
  if (id(fd) !== me.id) await db.update(schema.users).set({ role: 'USER', staffRole: null }).where(and(eq(schema.users.id, id(fd)), eq(schema.users.role, 'STAFF')));
  done('/admin/settings'); redirect('/admin/settings?done=unstaffed');
}

// ---- auctions
export async function staffCancelAuction(fd: FormData) {
  const u = await requireStaff(rolesFor('/admin/auctions'));
  const reason = String(fd.get('reason') || '').trim().slice(0, 200);
  if (!reason) redirect('/admin/auctions?error=reason');
  const { cancelAuction, getAuction } = await import('@/lib/auctions');
  const a = await getAuction(id(fd));
  if (a) await cancelAuction(a, reason, u.id);
  done('/admin/auctions'); back(fd, '/admin/auctions', 'auction-cancelled');
}
export async function staffCancelBid(fd: FormData) {
  await requireStaff(rolesFor('/admin/auctions'));
  const reason = String(fd.get('reason') || '').trim().slice(0, 200);
  if (!reason) redirect('/admin/auctions?error=reason');
  const { cancelBid } = await import('@/lib/auctions');
  await cancelBid(id(fd), reason);
  done('/admin/auctions'); back(fd, '/admin/auctions', 'bid-cancelled');
}
