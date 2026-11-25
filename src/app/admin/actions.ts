'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireStaff } from '@/lib/session';
import { POLICY, REQUEST_STATUS, STAFF_ROLES } from '@/lib/config';
import { markPaid } from '@/lib/payments';
import { hashPassword, normUsername, PASSWORD_MIN } from '@/lib/password';

const id = (fd: FormData, k = 'id') => String(fd.get(k) || '');
const done = (path: string) => { revalidatePath(path); revalidatePath('/admin'); };

// ---- verification
export async function saveChecklist(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const keys = ['ownership', 'address', 'photos', 'price', 'description'];
  const checklist = Object.fromEntries(keys.map((k) => [k, fd.get(k) === 'on']));
  await db.update(schema.visits).set({ checklist: JSON.stringify(checklist), notes: String(fd.get('notes') || '').slice(0, 1000) }).where(eq(schema.visits.id, id(fd)));
  done('/admin/verification'); redirect(`/admin/verification?ref=${id(fd, 'ref')}&saved=1`);
}
export async function assignVisit(fd: FormData) {
  const u = await requireStaff(['VERIFIER']);
  await db.update(schema.visits).set({ staffId: u.id }).where(eq(schema.visits.id, id(fd)));
  done('/admin/verification'); redirect(`/admin/verification?ref=${id(fd, 'ref')}`);
}
export async function approveListing(fd: FormData) {
  const u = await requireStaff(['VERIFIER']);
  const [l] = await db.select().from(schema.listings).where(eq(schema.listings.id, id(fd))).limit(1);
  if (!l) redirect('/admin/verification');
  const [v] = await db.select().from(schema.visits).where(eq(schema.visits.listingId, l.id)).limit(1);
  if (v) {
    const c = JSON.parse(v.checklist || '{}') as Record<string, boolean>;
    if (!['ownership', 'address', 'photos', 'price', 'description'].every((k) => c[k])) redirect(`/admin/verification?ref=${l.ref}&error=checklist`);
    await db.update(schema.visits).set({ status: 'DONE', staffId: v.staffId ?? u.id }).where(eq(schema.visits.id, v.id));
  }
  const now = new Date();
  await db.update(schema.listings).set({ status: 'LIVE', verified: true, verifiedAt: now, publishedAt: now, expiresAt: new Date(now.getTime() + POLICY.listingLiveDays * 86400000), needsInfoNote: null, updatedAt: now }).where(eq(schema.listings.id, l.id));
  done('/admin/verification'); redirect('/admin/verification');
}
export async function requestChanges(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const note = String(fd.get('note') || '').trim().slice(0, 500);
  if (!note) redirect(`/admin/verification?ref=${id(fd, 'ref')}&error=note`);
  await db.update(schema.listings).set({ status: 'NEEDS_INFO', needsInfoNote: note, updatedAt: new Date() }).where(eq(schema.listings.id, id(fd)));
  done('/admin/verification'); redirect('/admin/verification');
}
export async function rejectListing(fd: FormData) {
  await requireStaff(['VERIFIER']);
  await setRemoved(id(fd)); done('/admin/verification'); redirect('/admin/verification');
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
  done('/admin/requests'); redirect('/admin/requests');
}

// ---- listings & reports
export async function adminRemoveListing(fd: FormData) { await requireStaff(['VERIFIER']); await setRemoved(id(fd)); done('/admin/listings'); redirect('/admin/listings'); }
export async function adminRestoreListing(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const [l] = await db.select().from(schema.listings).where(eq(schema.listings.id, id(fd))).limit(1);
  if (l) await db.update(schema.listings).set({ status: l.verified ? 'LIVE' : 'PENDING_VISIT', updatedAt: new Date() }).where(eq(schema.listings.id, l.id));
  done('/admin/listings'); redirect('/admin/listings');
}
export async function resolveReport(fd: FormData) {
  await requireStaff(['VERIFIER']);
  const action = String(fd.get('action'));
  const [r] = await db.select().from(schema.reports).where(eq(schema.reports.id, id(fd))).limit(1);
  if (r) {
    await db.update(schema.reports).set({ status: action === 'dismiss' ? 'DISMISSED' : 'RESOLVED' }).where(eq(schema.reports.id, r.id));
    if (action === 'remove') await setRemoved(r.listingId);
  }
  done('/admin/listings'); redirect('/admin/listings');
}

// ---- people
export async function toggleSuspend(fd: FormData) {
  await requireStaff([]);
  const [t] = await db.select().from(schema.users).where(eq(schema.users.id, id(fd))).limit(1);
  if (t && t.role !== 'STAFF') await db.update(schema.users).set({ suspended: !t.suspended }).where(eq(schema.users.id, t.id));
  done('/admin/people'); redirect('/admin/people');
}
export async function setAgentStatus(fd: FormData) {
  await requireStaff([]);
  const status = String(fd.get('status')) === 'APPROVED' ? 'APPROVED' : 'SUSPENDED';
  const [a] = await db.select().from(schema.agents).where(eq(schema.agents.id, id(fd))).limit(1);
  if (a) { await db.update(schema.agents).set({ status }).where(eq(schema.agents.id, a.id)); await db.update(schema.users).set({ role: status === 'APPROVED' ? 'AGENT' : 'USER' }).where(and(eq(schema.users.id, a.userId), eq(schema.users.role, status === 'APPROVED' ? 'USER' : 'AGENT'))); }
  done('/admin/people'); redirect('/admin/people');
}
export async function toggleBusinessVerified(fd: FormData) {
  await requireStaff([]);
  const [b] = await db.select().from(schema.businesses).where(eq(schema.businesses.id, id(fd))).limit(1);
  if (b) await db.update(schema.businesses).set({ verified: !b.verified }).where(eq(schema.businesses.id, b.id));
  done('/admin/people'); redirect('/admin/people');
}

// ---- revenue
export async function confirmPayment(fd: FormData) { await requireStaff(['FINANCE']); await markPaid(id(fd)); done('/admin/revenue'); redirect('/admin/revenue'); }
export async function refundPayment(fd: FormData) {
  await requireStaff(['FINANCE']);
  const [p] = await db.select().from(schema.payments).where(eq(schema.payments.id, id(fd))).limit(1);
  if (p && p.status === 'PAID') {
    await db.update(schema.payments).set({ status: 'REFUNDED', updatedAt: new Date() }).where(eq(schema.payments.id, p.id));
    if (p.listingId) await db.update(schema.listings).set({ promotedUntil: null, plan: 'standard', tag: null }).where(eq(schema.listings.id, p.listingId));
  }
  done('/admin/revenue'); redirect('/admin/revenue');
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
  done('/admin/settings'); redirect('/admin/settings?added=1');
}
