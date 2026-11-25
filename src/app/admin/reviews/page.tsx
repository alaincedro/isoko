import Link from 'next/link';
import { desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead, Table, Tile, Tiles } from '@/components/AdminUi';
import { ConfirmButton } from '@/components/AdminClient';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';
import { sweepReviews } from '@/lib/reviews';
import { timeAgo } from '@/lib/util';
import { staffHideReview, staffShowReview } from '../actions';

export const dynamic = 'force-dynamic';
const REASONS = ['Abusive or discriminatory', 'Shares personal or contact details', 'Not about this stay', 'Looks fake or paid for', 'Threat or extortion'];

/** Review moderation: every review comes from a completed, paid booking; staff only hide ones that break the rules. */
export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<{ error?: string; show?: string }> }) {
  await requireStaff(rolesFor('/admin/reviews'));
  const sp = await searchParams;
  await sweepReviews();
  const rows = await db.query.reviews.findMany({ with: { author: { columns: { name: true, username: true } }, booking: { columns: { ref: true, id: true } } }, orderBy: desc(schema.reviews.createdAt), limit: 300 });
  const list = sp.show === 'hidden' ? rows.filter((r) => r.status === 'HIDDEN') : sp.show === 'low' ? rows.filter((r) => r.rating <= 2) : rows;
  const pub = rows.filter((r) => r.status === 'PUBLISHED');
  const avg = pub.filter((r) => r.by === 'guest').reduce((a, r, _, all) => a + r.rating / all.length, 0);
  const tab = (k: string, l: string) => <Link href={k ? `/admin/reviews?show=${k}` : '/admin/reviews'} className={'rounded-full px-4 min-h-[40px] inline-flex items-center text-sm font-semibold no-underline ' + ((sp.show ?? '') === k ? 'bg-ink text-white' : 'border border-line')}>{l}</Link>;
  return (<>
    <PageHead title="Reviews" sub="Two-way reviews after completed stays. They publish when both sides have written one or after 14 days. Hide only reviews that break the rules; never because a rating is low." />
    {sp.error === 'reason' && <div role="alert" className="mb-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Choose why the review is hidden.</div>}
    <Tiles>
      <Tile label="Published" value={pub.length} icon="chat" />
      <Tile label="Waiting for the other side" value={rows.filter((r) => r.status === 'WAITING').length} icon="clock" />
      <Tile label="Average guest rating" value={avg ? avg.toFixed(2) : '–'} icon="heart" />
      <Tile label="Hidden by staff" value={rows.filter((r) => r.status === 'HIDDEN').length} icon="flag" />
    </Tiles>
    <div className="flex flex-wrap gap-2 mb-4">{tab('', 'All')}{tab('low', '1–2 stars')}{tab('hidden', 'Hidden')}</div>
    <Box><Table min={980} heads={['Review', 'By', 'Rating', 'Booking', 'Status', 'Action']}>
      {list.length === 0 ? <tr><td className="td text-mute" colSpan={6}>No reviews here.</td></tr> : list.map((r) => (
        <tr key={r.id}><td className="td max-w-[420px]"><div className="text-sm line-clamp-3">{r.comment}</div>{r.response && <div className="text-xs text-mute mt-1">Reply: {r.response}</div>}{r.hiddenReason && <div className="text-xs text-[#8C1D18] mt-1">Hidden: {r.hiddenReason}</div>}</td>
          <td className="td">{r.author.name || '@' + r.author.username}<div className="text-xs text-mute">{r.by === 'guest' ? 'Guest about the stay' : 'Host about the guest'}</div></td>
          <td className="td whitespace-nowrap">{'★'.repeat(r.rating)}<span className="text-[#DDDDDD]">{'★'.repeat(5 - r.rating)}</span></td>
          <td className="td"><Link href={`/bookings/${r.booking.id}`} className="font-semibold underline">{r.booking.ref}</Link><div className="text-xs text-mute">{timeAgo(r.createdAt)}</div></td>
          <td className="td"><Chip t={r.status === 'WAITING' ? 'Waiting' : r.status === 'HIDDEN' ? 'Hidden' : 'Published'} k={r.status === 'PUBLISHED' ? 'live' : r.status === 'HIDDEN' ? 'off' : 'pending'} /></td>
          <td className="td">{r.status === 'HIDDEN'
            ? <form action={staffShowReview}><input type="hidden" name="id" value={r.id} /><button className="border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px]">Show again</button></form>
            : <form action={staffHideReview} className="flex gap-2"><input type="hidden" name="id" value={r.id} />
              <select name="reason" required defaultValue="" aria-label="Reason" className="field !min-h-[36px] !py-1 !text-sm !w-[170px]"><option value="" disabled>Reason…</option>{REASONS.map((x) => <option key={x}>{x}</option>)}</select>
              <ConfirmButton message="Hide this review from the site?" className="border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold min-h-[36px]">Hide</ConfirmButton></form>}</td></tr>))}
    </Table></Box>
  </>);
}
