'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireCustomer } from '@/lib/session';
import { getConversation, isParty, openConversation, sendMessage } from '@/lib/messages';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { offerText, placeOffer } from '@/lib/offers';

const str = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? '').trim().slice(0, max);

/** "Message the host" / "Ask the seller a question": open the conversation about an item, with an optional first message. */
export async function startConversationAction(fd: FormData) {
  const kind = str(fd, 'kind', 10) === 'product' ? 'product' : 'listing';
  const id = str(fd, 'id', 60), back = str(fd, 'back', 200);
  const u = await requireCustomer(back.startsWith('/') && !back.startsWith('//') ? back : '/messages');
  const c = await openConversation({ kind, id }, u.id);
  if ('error' in c) redirect('/messages?error=' + encodeURIComponent(c.error));
  const body = str(fd, 'body');
  let masked = false;
  if (body) masked = (await sendMessage(c, u.id, body)).masked ?? false;
  redirect(`/messages/${c.id}${masked ? '?masked=1' : ''}`);
}

export async function sendMessageAction(fd: FormData) {
  const id = str(fd, 'id', 60);
  const u = await requireCustomer(`/messages/${id}`);
  const c = await getConversation(id);
  if (!c) redirect('/messages');
  const r = await sendMessage(c, u.id, str(fd, 'body'));
  revalidatePath(`/messages/${id}`);
  redirect(`/messages/${id}${'error' in r && r.error ? '?error=' + encodeURIComponent(r.error) : r.masked ? '?masked=1' : ''}#latest`);
}

const amountOf = (fd: FormData, k: string) => { const n = parseInt(String(fd.get(k) ?? '').replace(/[^0-9]/g, ''), 10); return Number.isFinite(n) && n > 0 && n < 1e12 ? n : null; };

/** "Make an offer" from an item page: opens the conversation and posts the offer in it. */
export async function makeOfferAction(fd: FormData) {
  const kind = str(fd, 'kind', 10) === 'product' ? 'product' : 'listing';
  const id = str(fd, 'id', 60), back = str(fd, 'back', 200);
  const safeBack = back.startsWith('/') && !back.startsWith('//') ? back : '/messages';
  const u = await requireCustomer(safeBack);
  const amount = amountOf(fd, 'amount'), qty = amountOf(fd, 'qty');
  if (!amount) redirect(safeBack);
  const c = await openConversation({ kind, id }, u.id);
  if ('error' in c) redirect('/messages?error=' + encodeURIComponent(c.error));
  await placeOffer(c, u.id, amount, qty);
  redirect(`/messages/${c.id}#latest`);
}

/** Accept, decline or counter the pending offer made to you. */
export async function respondOfferAction(fd: FormData) {
  const offerId = str(fd, 'offer', 60), choice = str(fd, 'choice', 10);
  const [o] = await db.select().from(schema.offers).where(eq(schema.offers.id, offerId)).limit(1);
  const u = await requireCustomer(o ? `/messages/${o.conversationId}` : '/messages');
  if (!o || o.toId !== u.id || o.status !== 'PENDING') redirect(o ? `/messages/${o.conversationId}` : '/messages');
  const c = await getConversation(o.conversationId);
  if (!c || !isParty(c, u.id)) redirect('/messages');
  if (choice === 'counter') {
    const amount = amountOf(fd, 'amount');
    if (amount) await placeOffer(c, u.id, amount, o.qty, true);
  } else {
    const accepted = choice === 'accept';
    await db.update(schema.offers).set({ status: accepted ? 'ACCEPTED' : 'DECLINED' }).where(and(eq(schema.offers.id, o.id), eq(schema.offers.status, 'PENDING')));
    await sendMessage(c, u.id, offerText(accepted ? 'accepted' : 'declined', o.amount, o.qty));
  }
  revalidatePath(`/messages/${c.id}`);
  redirect(`/messages/${c.id}#latest`);
}
