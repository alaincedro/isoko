import Link from 'next/link';
import { desc, eq, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Icon } from '@/components/Icon';
import { protectMode } from '@/lib/config';
import { rwf } from '@/lib/util';
import { DEAL_STATUS, dealPaid, dealPayout, sweepDeals } from '@/lib/protect';

/** Deals where I am the buyer or the owner, with what needs my action first. */
export async function PaymentsTab({ userId }: { userId: string }) {
  await sweepDeals();
  const D = schema.deals;
  const deals = await db.query.deals.findMany({ where: or(eq(D.buyerId, userId), eq(D.ownerId, userId)), with: { listing: { columns: { ref: true, title: true } } }, orderBy: desc(D.updatedAt) });
  const needsMe = (d: (typeof deals)[number]) => (d.ownerId === userId && d.status === 'HELD') || (d.buyerId === userId && d.status === 'ACCEPTED');
  const sorted = [...deals.filter(needsMe), ...deals.filter((d) => !needsMe(d))];
  return (<>
    <h1 className="text-title font-bold tracking-tight mt-1 mb-2">Protected payments</h1>
    <p className="text-ink-soft mb-6 max-w-[640px]">Money paid through IsokoX Protect is held until the handover is confirmed. {protectMode() !== 'live' && <span className="chip chip-info ml-1">Coming soon</span>}</p>
    {sorted.length === 0 ? <div className="card p-12 text-center text-mute">No protected payments yet. Look for &ldquo;Pay rent safely&rdquo; on homes, land and vehicles.</div> : (
      <div className="card overflow-x-auto"><table className="w-full min-w-[720px] border-collapse"><thead><tr>{['Payment', 'You are', 'Amount', 'Handover', 'Status', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{sorted.map((d) => { const st = DEAL_STATUS[d.status]; const mine = d.ownerId === userId ? 'Owner' : 'Buyer'; return (
        <tr key={d.id}><td className="td"><Link href={`/protect/${d.id}`} className="font-semibold no-underline hover:underline">{d.ref}</Link><div className="text-xs text-mute">{d.listing.ref} · {d.listing.title}</div></td>
          <td className="td">{mine}</td><td className="td whitespace-nowrap">{rwf(mine === 'Owner' ? dealPayout(d) : dealPaid(d))}</td><td className="td">{d.handoverDate}</td>
          <td className="td"><span className={`chip chip-${st.tone}`}>{st.label}</span></td>
          <td className="td">{needsMe(d) && <Link href={`/protect/${d.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-ink text-white px-3 py-2 text-small font-semibold no-underline"><Icon name="zap" size={13} sw={2.4} />{mine === 'Owner' ? 'Accept' : 'Confirm handover'}</Link>}</td></tr>); })}</tbody></table></div>)}
  </>);
}
