import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { StarInput } from '@/components/Stars';
import { requireUser } from '@/lib/session';
import { REVIEWS, REVIEW_CATEGORIES } from '@/lib/config';
import { reviewOpen, reviewsFor, windowOf } from '@/lib/reviews';
import { writeReview } from '../../actions';

export const dynamic = 'force-dynamic';
const ERR: Record<string, string> = {
  rating: 'Choose an overall rating.', scores: 'Rate each of the details too.', comment: `Write at least ${REVIEWS.minComment} characters so others learn something useful.`,
  closed: 'Reviews for this stay are closed.', done: 'You already reviewed this stay.',
};

/** Write a review after a stay: the guest rates the stay, the host rates the guest. Double-blind. */
export default async function WriteReview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const u = await requireUser(`/bookings/${id}/review`);
  const [b] = await db.select().from(schema.bookings).where(eq(schema.bookings.id, id)).limit(1);
  const by = b?.guestId === u.id ? 'guest' : b?.hostId === u.id ? 'host' : null;
  if (!b || !by) notFound();
  if ((await reviewsFor(b.id)).some((r) => r.by === by)) redirect(`/bookings/${b.id}`);
  const open = reviewOpen(b);
  const [title] = b.itemKind === 'listing'
    ? await db.select({ t: schema.listings.title }).from(schema.listings).where(eq(schema.listings.id, b.itemId)).limit(1)
    : await db.select({ t: schema.products.title }).from(schema.products).where(eq(schema.products.id, b.itemId)).limit(1);
  const [guest] = await db.select({ name: schema.users.name, username: schema.users.username }).from(schema.users).where(eq(schema.users.id, b.guestId)).limit(1);
  const who = by === 'guest' ? title?.t ?? 'your stay' : guest?.name || '@' + guest?.username;
  const closes = windowOf(b).closes.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Kigali' });
  return (
    <Shell space="stays"><main className="max-w-[680px] mx-auto px-4 md:px-6 pt-6 pb-16">
      <Link href={`/bookings/${b.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />{by === 'guest' ? 'Your stay' : 'Reservation'} {b.ref}</Link>
      <h1 className="text-[28px] md:text-[32px] font-bold tracking-tight mt-1">{by === 'guest' ? `How was your stay at ${who}?` : `How was hosting ${who}?`}</h1>
      <p className="text-[15px] text-[#484848] mt-2 leading-relaxed">{by === 'guest' ? 'Your review helps other guests choose, and helps the host improve.' : 'Your review helps other hosts know what to expect.'} It stays hidden until {by === 'guest' ? 'the host' : 'the guest'} reviews too, or until {closes}, so neither of you can read the other first.</p>
      {sp.error && ERR[sp.error] && <div role="alert" className="mt-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{ERR[sp.error]}</div>}
      {!open ? <div className="card p-8 mt-6 text-center text-mute">{b.status !== 'COMPLETED' ? 'You can review once the stay is completed.' : 'Reviews open on the check-out day and close 14 days later.'}</div> : (
        <form action={writeReview} className="mt-6 flex flex-col gap-8"><input type="hidden" name="id" value={b.id} />
          <section className="pb-8 border-b border-line"><h2 className="text-lg font-semibold mb-2">Overall</h2><StarInput name="rating" label="Overall rating" size={40} required /></section>
          <section className="pb-8 border-b border-line"><h2 className="text-lg font-semibold mb-3">The details</h2>
            <div className="flex flex-col divide-y divide-line">{REVIEW_CATEGORIES[by].map(([k, label]) => (
              <div key={k} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span className="text-[15px]">{label}</span><StarInput name={'s_' + k} label={label} size={26} required /></div>))}</div>
          </section>
          <section><label className="text-lg font-semibold block mb-1" htmlFor="c">Write a public review</label>
            <p className="text-sm text-mute mb-3">{by === 'guest' ? 'What should other guests know? Appears on the listing with your first name.' : 'What should other hosts know about this guest? Appears on their profile with your name.'}</p>
            <textarea id="c" name="comment" rows={6} required minLength={REVIEWS.minComment} maxLength={REVIEWS.maxComment} className="field" placeholder={by === 'guest' ? 'The cottage was spotless, the garden lovely, and Aline answered quickly…' : 'Friendly, communicated clearly and left the place tidy.'} /></section>
          <section><label className="text-lg font-semibold block mb-1" htmlFor="p">Private note <span className="text-mute font-normal text-[15px]">(optional)</span></label>
            <p className="text-sm text-mute mb-3">Only {by === 'guest' ? 'the host' : 'the guest'} sees this. Say thanks or suggest an improvement.</p>
            <textarea id="p" name="privateNote" rows={3} maxLength={500} className="field" /></section>
          <div className="flex flex-wrap items-center gap-4"><button className="btn btn-primary !px-8 !min-h-[52px]">Submit review</button>
            <span className="text-sm text-mute">You can&apos;t edit a review after you submit it.</span></div>
        </form>)}
    </main></Shell>
  );
}
