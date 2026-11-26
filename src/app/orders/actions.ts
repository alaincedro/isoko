'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireCustomer } from '@/lib/session';
import { acceptFoodOrder, completeFoodOrder, declineFoodOrder, getFoodOrder } from '@/lib/foodOrders';

/** Restaurant actions on a paid order: accept (paid out at once), decline (customer refunded), mark completed. */
export async function foodOrderAction(fd: FormData) {
  const id = String(fd.get('id') ?? '').slice(0, 60), what = String(fd.get('what') ?? '');
  const u = await requireCustomer(`/orders/${id}`);
  const o = await getFoodOrder(id);
  if (!o) redirect('/account');
  const r = what === 'accept' ? await acceptFoodOrder(o, u.id) : what === 'decline' ? await declineFoodOrder(o, u.id) : await completeFoodOrder(o, u.id);
  revalidatePath(`/orders/${id}`);
  redirect(`/orders/${id}${r.error ? '?error=' + encodeURIComponent(r.error) : `?done=${what}`}`);
}
