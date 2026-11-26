'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireCustomer } from '@/lib/session';
import { getConversation, openConversation, sendMessage } from '@/lib/messages';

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
