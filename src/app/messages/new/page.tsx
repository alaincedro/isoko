import { redirect } from 'next/navigation';
import { requireCustomer } from '@/lib/session';
import { openConversation } from '@/lib/messages';
import { stayAsk } from '@/lib/stays';

export const dynamic = 'force-dynamic';

/**
 * /messages/new?kind=listing|product&id=…[&checkin&checkout&guests]: open (or reuse) your conversation about an item and
 * go to it, with the stay dates written into the first message. A link, so it works from any button or bottom bar.
 */
export default async function NewConversation({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
  const u = await requireCustomer('/messages/new?' + q.toString());
  const kind = sp.kind === 'product' ? 'product' : 'listing';
  const c = await openConversation({ kind, id: sp.id ?? '' }, u.id);
  if ('error' in c) redirect('/messages?error=' + encodeURIComponent(c.error));
  const ask = stayAsk(q).trim();
  redirect(`/messages/${c.id}${ask ? '?draft=' + encodeURIComponent('Hello! ' + ask) : ''}`);
}
