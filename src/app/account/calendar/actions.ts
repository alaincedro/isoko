'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireCustomer } from '@/lib/session';
import { STAY_CALENDAR_DAYS } from '@/lib/config';
import { addDays, ownStay, setNights, todayISO } from '@/lib/stays';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export async function saveNights(fd: FormData) {
  const kind = String(fd.get('kind') || ''), ref = String(fd.get('ref') || '');
  const u = await requireCustomer(`/account/calendar/${kind}/${ref}`);
  const item = await ownStay(kind, ref, u.id);
  if (!item) redirect('/account?mode=hosting');
  const today = todayISO();
  let start = String(fd.get('start') || ''), end = String(fd.get('end') || '');
  const back = `/account/calendar/${kind}/${ref}`;
  if (!ISO.test(start) || !ISO.test(end) || end <= start) redirect(back + '?error=range');
  if (start < today) start = today;
  const max = addDays(today, STAY_CALENDAR_DAYS + 1);
  if (end > max) end = max;
  const open = fd.get('op') === 'open';
  await setNights(item, start, end, open);
  revalidatePath(back); revalidatePath(item.publicHref);
  redirect(`${back}?done=${open ? 'opened' : 'blocked'}`);
}
