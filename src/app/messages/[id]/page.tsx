import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { getUser } from '@/lib/session';
import { getConversation, guardOf, isParty, markRead, staffMayRead, thread, unlocked } from '@/lib/messages';
import { respondOfferAction, sendMessageAction } from '../actions';
import { offersIn } from '@/lib/offers';
import { rwf } from '@/lib/util';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Conversation · IsokoX' };

const when = (d: Date) => d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' });

/** Who the other person is, and their phone once contact is unlocked (never shown before). */
async function otherSide(c: { itemKind: string; itemId: string; buyerId: string; sellerId: string }, viewerIsSeller: boolean, open: boolean) {
  const otherId = viewerIsSeller ? c.buyerId : c.sellerId;
  const [u] = await db.select({ name: schema.users.name, username: schema.users.username, phone: schema.users.phone }).from(schema.users).where(eq(schema.users.id, otherId)).limit(1);
  let phone: string | null = null;
  if (open) {
    if (viewerIsSeller) phone = u?.phone ?? null;
    else if (c.itemKind === 'listing') phone = (await db.select({ p: schema.listings.contactPhone }).from(schema.listings).where(eq(schema.listings.id, c.itemId)).limit(1))[0]?.p ?? null;
    else phone = (await db.select({ p: schema.businesses.phone }).from(schema.products).innerJoin(schema.businesses, eq(schema.businesses.id, schema.products.businessId)).where(eq(schema.products.id, c.itemId)).limit(1))[0]?.p ?? null;
  }
  return { name: u?.name || (u ? '@' + u.username : 'IsokoX member'), phone };
}

export default async function ConversationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ masked?: string; error?: string; draft?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await getUser();
  if (!user) redirect(`/login?next=/messages/${id}`);
  const c = await getConversation(id);
  if (!c) notFound();
  const staff = user.role === 'STAFF';
  if (staff ? !(await staffMayRead(c)) : !isParty(c, user.id)) notFound();
  if (!staff) await markRead(c, user.id);
  const item = { kind: c.itemKind as 'listing' | 'product', id: c.itemId };
  const [guard, msgs] = await Promise.all([guardOf(item), thread(c.id)]);
  const open = !guard || (await unlocked(item, c.buyerId, c.sellerId));
  const seller = c.sellerId === user.id;
  const other = await otherSide(c, seller, open && !staff);
  const names = new Map([[c.buyerId, seller || staff ? other.name : 'You'], [c.sellerId, seller ? 'You' : other.name]]);
  if (staff) { const [b] = await db.select({ n: schema.users.name, u: schema.users.username }).from(schema.users).where(eq(schema.users.id, c.buyerId)).limit(1); names.set(c.buyerId, b?.n || '@' + b?.u); }
  const offerList = await offersIn(c.id);
  const live = offerList.find((o) => o.status === 'PENDING'), done = offerList.find((o) => o.status === 'ACCEPTED');
  const lockedNote = guard === 'stay' ? 'Phone numbers and links unlock once the host accepts your booking.' : 'Phone numbers and links unlock once the auction is paid.';
  return (
    <Shell staffView><main className="max-w-[760px] mx-auto px-4 md:px-6 pt-4 pb-10">
      {!staff && <Link href="/messages" className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />Messages</Link>}
      <div className="flex items-start justify-between gap-3 mt-1">
        <div className="min-w-0"><h1 className="text-2xl font-bold tracking-tight truncate">{other.name}</h1>
          <Link href={c.href} className="text-sm text-mute underline truncate block">{c.title}</Link></div>
        <span className={'chip shrink-0 ' + (seller ? 'chip-blue' : 'chip-off')}>{staff ? 'Staff view' : seller ? 'You are selling' : 'You are buying'}</span>
      </div>

      {!staff && (open && other.phone ? (
        <div className="mt-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm flex flex-wrap items-center gap-3 justify-between">
          <span><b>Contact unlocked.</b> {guard ? 'Paid on IsokoX, so you can now call or WhatsApp each other.' : 'You can also call or WhatsApp.'}</span>
          <span className="flex gap-2"><a href={`tel:${other.phone}`} className="btn btn-outline !min-h-[40px] bg-white"><Icon name="phone" size={16} sw={2} />Call</a>
            <a href={`https://wa.me/${other.phone.replace(/\D/g, '')}`} className="btn btn-outline !min-h-[40px] bg-white"><Icon name="chat" size={16} sw={2} />WhatsApp</a></span></div>
      ) : guard ? (
        <div className="mt-4 rounded-xl bg-wash px-4 py-3 text-sm flex gap-3"><Icon name="shield" size={18} sw={2} className="shrink-0 mt-0.5" /><span>{lockedNote} Paying on IsokoX keeps your money protected: refunds, the host&apos;s 24-hour answer and reviews only cover deals made here.</span></div>
      ) : null)}
      {sp.masked && <div role="status" className="mt-3 rounded-xl bg-[#FFF1D6] text-[#5C3A00] px-4 py-3 text-sm">We hid a phone number, email or link in your message. {lockedNote}</div>}
      {sp.error && <div role="alert" className="mt-3 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{sp.error}</div>}

      <ol className="mt-6 flex flex-col gap-3" aria-label="Messages">
        {msgs.length === 0 && <li className="text-center text-sm text-mute py-8">No messages yet. Say hello and ask your question.</li>}
        {msgs.map((m, i) => { const mine = m.senderId === user.id; return (
          <li key={m.id} id={i === msgs.length - 1 ? 'latest' : undefined} className={'flex flex-col max-w-[85%] ' + (mine ? 'self-end items-end' : 'self-start items-start')}>
            <span className={'rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line break-words ' + (mine ? 'bg-ink text-white rounded-br-md' : 'bg-wash rounded-bl-md')}>{m.body}</span>
            <span className="text-xs text-mute mt-1">{mine ? 'You' : names.get(m.senderId) ?? ''} · {when(m.createdAt)}{m.masked ? ' · contact details hidden' : ''}</span>
          </li>); })}
      </ol>

      {(live || done) && (() => { const o = (live ?? done)!; const toMe = live && o.toId === user.id && !staff; return (
        <section aria-label="Offer" className={'mt-6 rounded-2xl border p-5 ' + (done && !live ? 'border-[#0B5D33]/30 bg-[#E6F4EC]' : 'border-line bg-white shadow-card')}>
          <div className="flex items-center justify-between gap-3"><span className="eyebrow">{live ? (o.fromId === user.id ? 'Your offer' : 'Offer to you') : 'Agreed price'}</span><span className={'chip ' + (live ? 'chip-pending' : 'chip-live')}>{live ? 'Waiting for a reply' : 'Accepted'}</span></div>
          <div className="mt-2 text-[28px] font-bold tracking-tight">{rwf(o.amount)}{o.qty && o.qty > 1 ? <span className="text-base font-medium text-mute"> each · {o.qty} units · {rwf(o.amount * o.qty)} total</span> : null}</div>
          {toMe && <div className="mt-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              <form action={respondOfferAction}><input type="hidden" name="offer" value={o.id} /><input type="hidden" name="choice" value="accept" /><button className="btn btn-primary w-full">Accept</button></form>
              <form action={respondOfferAction}><input type="hidden" name="offer" value={o.id} /><input type="hidden" name="choice" value="decline" /><button className="btn btn-outline w-full">Decline</button></form>
            </div>
            <form action={respondOfferAction} className="flex gap-2"><input type="hidden" name="offer" value={o.id} /><input type="hidden" name="choice" value="counter" />
              <label className="sr-only" htmlFor="counter">Counter-offer amount</label><input id="counter" name="amount" required inputMode="numeric" pattern="[0-9 ,]*" placeholder="Counter-offer (RWF)" className="field flex-1" /><button className="btn btn-soft shrink-0">Counter</button></form>
          </div>}
          {done && !live && <p className="text-sm mt-2 text-[#0B5D33]">Arrange payment and handover with each other here.</p>}
        </section>); })()}

      {!staff && <form action={sendMessageAction} className="action-bar sticky bottom-0 bg-white pt-4 pb-[max(12px,env(safe-area-inset-bottom))] mt-6 border-t border-line flex gap-2 items-end">
        <input type="hidden" name="id" value={c.id} />
        <label htmlFor="msg" className="sr-only">Your message</label>
        <textarea id="msg" name="body" required rows={2} maxLength={2000} defaultValue={sp.draft?.slice(0, 500)} placeholder={seller ? 'Reply…' : 'Ask about dates, condition, delivery…'} className="field !min-h-[52px] resize-y flex-1" />
        <button className="btn btn-primary !min-h-[52px] shrink-0" aria-label="Send"><Icon name="send" size={18} stroke="#fff" sw={2} /><span className="hidden sm:inline">Send</span></button>
      </form>}
    </main></Shell>
  );
}
