import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { requireCustomer } from '@/lib/session';
import { inbox } from '@/lib/messages';
import { timeAgo } from '@/lib/util';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Messages · IsokoX' };

/** Inbox: every conversation you are in, buying or selling, newest first. */
export default async function Messages({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await requireCustomer('/messages');
  const sp = await searchParams;
  const rows = await inbox(u.id);
  return (
    <Shell><main className="max-w-[860px] mx-auto px-4 md:px-6 pt-6 pb-16">
      <h1 className="text-[32px] font-bold tracking-tight">Messages</h1>
      <p className="text-[15px] text-mute mt-1 mb-6">Questions about stays and auctions happen here, so your booking or purchase stays protected. Contact details unlock once it&apos;s paid.</p>
      {sp.error && <div role="alert" className="mb-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{sp.error}</div>}
      {rows.length === 0 ? <div className="card p-10 text-center"><Icon name="chat" size={36} sw={1.4} className="mx-auto" /><p className="text-mute mt-3">No messages yet. Use &ldquo;Message the host&rdquo; on a stay or &ldquo;Ask a question&rdquo; on an auction.</p></div> : (
        <ul className="card divide-y divide-line overflow-hidden">{rows.map((c) => { const selling = c.sellerId === u.id; const unread = selling ? c.sellerUnread : c.buyerUnread; return (
          <li key={c.id}><Link href={`/messages/${c.id}`} className="flex items-center gap-4 px-4 md:px-5 py-4 no-underline hover:bg-wash min-h-[72px]">
            <span className="w-11 h-11 rounded-full bg-wash grid place-items-center shrink-0"><Icon name="chat" size={20} /></span>
            <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className={'truncate ' + (unread ? 'font-bold' : 'font-semibold')}>{c.title}</span><span className={'chip shrink-0 ' + (selling ? 'chip-blue' : 'chip-off')}>{selling ? 'Selling' : 'Buying'}</span></span>
              <span className={'block text-sm truncate ' + (unread ? 'text-ink' : 'text-mute')}>{c.lastText || 'No messages yet'}</span></span>
            <span className="text-right shrink-0"><span className="block text-xs text-mute">{timeAgo(c.lastAt)}</span>{unread > 0 && <span className="inline-block mt-1 bg-brand text-white rounded-full text-xs font-semibold px-2 py-0.5">{unread}</span>}</span>
          </Link></li>); })}</ul>)}
    </main></Shell>
  );
}
