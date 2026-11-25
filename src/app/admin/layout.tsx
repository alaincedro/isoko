import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireStaff } from '@/lib/session';
import { Logo } from '@/components/Chrome';
import { Icon } from '@/components/Icon';

export const dynamic = 'force-dynamic';
const NAV = [['/admin', 'Overview', 'grid'], ['/admin/verification', 'Verification queue', 'shield'], ['/admin/requests', 'Requests', 'chat'], ['/admin/listings', 'Listings & reports', 'list'], ['/admin/people', 'Users, agents & businesses', 'users'], ['/admin/revenue', 'Revenue & payments', 'wallet'], ['/admin/settings', 'Settings', 'sliders']];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireStaff();
  const pending = (await db.select().from(schema.listings).where(eq(schema.listings.status, 'PENDING_VISIT'))).length;
  return (
    <div className="flex flex-wrap bg-wash min-h-screen">
      <aside className="flex-[0_0_264px] bg-white border-r border-[#EBEBEB] px-4 py-5 flex flex-col gap-6">
        <div className="px-1.5 flex items-center justify-between"><Logo size={22} /><span className="text-[11px] font-semibold bg-ink text-white rounded-md px-1.5 py-0.5">STAFF</span></div>
        <nav className="flex flex-col gap-1">{NAV.map(([h, l, i]) => (<Link key={h} href={h} className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-[15px] font-medium min-h-[44px] no-underline hover:bg-wash"><Icon name={i} size={20} sw={1.8} className="text-mute" />{l}{l === 'Verification queue' && pending > 0 && <span className="ml-auto bg-brand text-white rounded-full text-xs font-semibold px-2 py-0.5">{pending}</span>}</Link>))}</nav>
        <div className="mt-auto border-t border-[#EBEBEB] pt-4 flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-[#717171]" /><div><div className="text-sm font-semibold">{u.name || 'Staff'}</div><div className="text-xs text-mute">{u.staffRole}</div></div></div>
      </aside>
      <section className="flex-[999_1_640px] min-w-0 px-5 md:px-10 py-7 pb-14">{children}</section>
    </div>
  );
}
