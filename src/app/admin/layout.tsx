import { Suspense } from 'react';
import Link from 'next/link';
import { count, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireStaff } from '@/lib/session';
import { Logo } from '@/components/Chrome';
import { AdminNav, Flash } from '@/components/AdminClient';
import { ADMIN_NAV, canOpen } from '@/lib/adminNav';
import { logoutAction } from '@/app/login/actions';

export const dynamic = 'force-dynamic';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireStaff();
  const [{ n: pending }] = await db.select({ n: count() }).from(schema.listings).where(eq(schema.listings.status, 'PENDING_VISIT'));
  const [{ n: bizPending }] = await db.select({ n: count() }).from(schema.businesses).where(eq(schema.businesses.status, 'PENDING'));
  const [{ n: editsPending }] = await db.select({ n: count() }).from(schema.listingEdits).where(eq(schema.listingEdits.status, 'PENDING'));
  const [{ n: dealDisputes }] = await db.select({ n: count() }).from(schema.deals).where(eq(schema.deals.status, 'DISPUTED'));
  const [{ n: stayDisputes }] = await db.select({ n: count() }).from(schema.bookings).where(eq(schema.bookings.status, 'DISPUTED'));
  const disputes = dealDisputes + stayDisputes;
  const items = ADMIN_NAV.filter((n) => canOpen(u.staffRole, n.roles)).map((n) => ({ href: n.href, label: n.label, icon: n.icon, group: n.group, badge: n.href === '/admin/verification' ? pending : n.href === '/admin/businesses' ? bizPending : n.href === '/admin/edits' ? editsPending : n.href === '/admin/protect' ? disputes : undefined }));
  const initials = (u.name || u.username).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="md:flex bg-wash min-h-screen">
      <aside className="md:w-[264px] md:shrink-0 md:sticky md:top-0 md:h-screen bg-white border-b md:border-b-0 md:border-r border-[#EBEBEB] px-4 py-4 md:py-5 flex flex-col gap-4 md:gap-6">
        <div className="px-1.5 flex items-center justify-between gap-3"><Logo size={22} /><span className="mr-auto md:mr-0 text-[11px] font-semibold bg-ink text-white rounded-md px-1.5 py-0.5">STAFF</span>
          <form action={logoutAction} className="md:hidden"><button className="text-sm font-semibold underline min-h-[44px] px-1">Log out</button></form></div>
        <AdminNav items={items} />
        <div className="hidden md:flex mt-auto border-t border-[#EBEBEB] pt-4 flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-ink text-white grid place-items-center text-sm font-semibold" aria-hidden>{initials}</div>
            <div className="min-w-0"><div className="text-sm font-semibold truncate">{u.name || 'Staff'}</div><div className="text-xs text-mute truncate">@{u.username} · {u.staffRole}</div></div>
          </div>
          <div className="flex gap-2 text-sm">
            <Link href="/" className="flex-1 text-center border border-line rounded-[10px] py-2 font-semibold no-underline hover:bg-wash">View site</Link>
            <form action={logoutAction} className="flex-1"><button className="w-full border border-line rounded-[10px] py-2 font-semibold hover:bg-wash">Log out</button></form>
          </div>
        </div>
      </aside>
      <section className="flex-1 min-w-0 px-4 md:px-10 py-6 md:py-7 pb-14">{children}</section>
      <Suspense><Flash /></Suspense>
    </div>
  );
}
