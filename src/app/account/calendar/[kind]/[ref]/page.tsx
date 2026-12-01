import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { StayCalendar } from '@/components/StayCalendar';
import { requireUser } from '@/lib/session';
import { STAY_CALENDAR_DAYS } from '@/lib/config';
import { addDays, ownStay, todayISO, unavailableNights } from '@/lib/stays';
import { saveNights } from '../../actions';

export const dynamic = 'force-dynamic';
/** Host calendar: block the nights a stay can't take guests, or open them again. */
export default async function StayCalendarPage({ params, searchParams }: { params: Promise<{ kind: string; ref: string }>; searchParams: Promise<{ done?: string; error?: string }> }) {
  const { kind, ref } = await params; const sp = await searchParams;
  const u = await requireUser(`/account/calendar/${kind}/${ref}`);
  const item = await ownStay(kind, ref, u.id);
  if (!item) notFound();
  const today = todayISO(), horizon = addDays(today, STAY_CALENDAR_DAYS);
  const { nights, booked } = await unavailableNights(item, today, horizon);
  const blocked = nights.filter((n) => !booked.includes(n)).length;
  const msg = sp.done === 'blocked' ? 'Nights blocked. Guests searching those dates no longer see this stay.' : sp.done === 'opened' ? 'Nights opened again.' : '';
  const back = kind === 'product' ? '/account?mode=hosting&tab=products' : '/account?mode=hosting&tab=listings';
  return (
    <Shell space="stays"><main className="max-w-[860px] mx-auto px-4 md:px-6 pt-6 pb-16">
      <Link href={back} className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />{kind === 'product' ? 'Products' : 'My listings'}</Link>
      <h1 className="text-[28px] md:text-[32px] font-bold tracking-tight mt-1">Calendar</h1>
      <div className="text-[15px] text-[#484848] mt-1">{item.title} · Ref {item.ref} · <Link href={item.publicHref} className="underline">View page</Link></div>
      {msg && <div role="status" className="mt-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">{msg}</div>}
      {sp.error && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Choose a first and a last night.</div>}
      <div className="flex flex-wrap gap-x-6 gap-y-2 mt-5 text-sm">
        <span><b>{item.maxGuests ?? '–'}</b> <span className="text-mute">guests max</span></span>
        <span><b>{item.minNights ?? 1}</b> <span className="text-mute">night minimum</span></span>
        <span><b>{blocked}</b> <span className="text-mute">nights blocked in the next 12 months</span></span>
        <Link href={item.editHref} className="font-semibold underline">Change guests or price</Link>
      </div>
      <section className="card p-5 md:p-8 mt-6">
        <StayCalendar mode="host" today={today} horizon={horizon} unavailable={nights} booked={booked} action={saveNights} hidden={{ kind, ref }} />
      </section>
      <p className="text-sm text-mute mt-4 leading-relaxed">Block nights when the place is taken (booked elsewhere, used by family, being repaired). Guests who search those dates won&apos;t see it, and its page shows them as unavailable. Bookings made on IsokoX will block nights automatically once online booking opens.</p>
    </main></Shell>
  );
}
