import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { ConfirmButton } from '@/components/AdminClient';
import { requireUser } from '@/lib/session';
import { FOOD } from '@/lib/config';
import { FOOD_STATUS, foodFee, getFoodOrder, sweepFoodOrders, type Line } from '@/lib/foodOrders';
import { parseJson, rwf } from '@/lib/util';
import { foodOrderAction } from '../actions';
import { ClearBasket } from '@/components/ClearBasket';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Food order · IsokoX' };
const DONE: Record<string, string> = { accept: 'Accepted. The money is on its way to your Mobile Money.', decline: 'Declined. The customer is being refunded in full.', complete: 'Marked as completed.' };

/** One food order paid on IsokoX, for the customer, the restaurant and staff. */
export default async function FoodOrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const u = await requireUser(`/orders/${id}`);
  await sweepFoodOrders();
  const o = await getFoodOrder(id);
  if (!o) notFound();
  const [b] = await db.select().from(schema.businesses).where(eq(schema.businesses.id, o.businessId)).limit(1);
  const role = o.userId === u.id ? 'customer' : b?.ownerId === u.id ? 'restaurant' : u.role === 'STAFF' ? 'staff' : null;
  if (!role || !b) notFound();
  const lines = parseJson<Line[]>(o.items, []);
  const st = FOOD_STATUS[o.status] ?? { label: o.status, tone: 'off' as const };
  const left = o.acceptBy ? Math.max(0, Math.ceil((o.acceptBy.getTime() - Date.now()) / 60_000)) : 0;
  const waiting = o.status === 'PAID' || o.status === 'AWAITING_PAYMENT';
  return (
    <Shell staffView><main className="max-w-[760px] mx-auto px-4 md:px-6 pt-6 pb-16">
      {/* While the restaurant decides, refresh every 20 s so the customer sees the answer without tapping. */}
      {waiting && role === 'customer' && <meta httpEquiv="refresh" content="20" />}
      {role === 'customer' && o.status !== 'FAILED' && <ClearBasket store={b.slug} />}
      <Link href={role === 'restaurant' ? '/account?mode=hosting&tab=orders' : `/b/${b.slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium min-h-[44px] no-underline"><Icon name="chevL" size={14} sw={2.4} />{role === 'restaurant' ? 'Orders' : b.name}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-1">
        <h1 className="text-[28px] font-bold tracking-tight">Order {o.ref}</h1><span className={`chip chip-${st.tone} !text-sm`}>{st.label}</span></div>
      {sp.done && DONE[sp.done] && <div role="status" className="mt-4 rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">{DONE[sp.done]}</div>}
      {sp.error && <div role="alert" className="mt-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{sp.error}</div>}

      {role === 'customer' && <div className="mt-5 card p-5 text-[15px] leading-relaxed">
        {o.status === 'AWAITING_PAYMENT' && <>Approve the payment on your phone. This page updates by itself.</>}
        {o.status === 'PAID' && <><b>Paid. Waiting for {b.name} to accept</b> ({left} min left). IsokoX holds your money until then; if they don&apos;t answer, you get it all back automatically.</>}
        {['ACCEPTED', 'DONE'].includes(o.status) && <><b>{b.name} accepted your order.</b> {o.mode === 'delivery' ? `It is on its way to ${o.district}${b ? '' : ''}.` : 'Collect it at the restaurant.'} Questions about your food go to the restaurant:
          <span className="flex flex-wrap gap-2 mt-3"><a href={`/api/contact/business/${b.slug}?type=call`} className="btn btn-outline !min-h-[44px]"><Icon name="phone" size={16} sw={2} />Call {b.name}</a><a href={`/api/contact/business/${b.slug}?type=whatsapp`} className="btn btn-outline !min-h-[44px]"><Icon name="chat" size={16} sw={2} />WhatsApp</a></span></>}
        {['DECLINED', 'EXPIRED'].includes(o.status) && <>{o.status === 'DECLINED' ? `${b.name} couldn't take this order.` : `${b.name} didn't answer in time.`} Your {rwf(o.total)} is being refunded in full to {o.payerPhone}.</>}
        {o.status === 'FAILED' && <>The payment didn&apos;t go through. <Link href={`/b/${b.slug}#menu`} className="underline font-semibold">Try again</Link>.</>}
      </div>}

      {role === 'restaurant' && o.status === 'PAID' && <div className="mt-5 card p-5 flex flex-col gap-3">
        <p className="text-[15px]"><b>New paid order.</b> Accept within <b>{left} min</b> or the customer is refunded. When you accept, {rwf(o.total - foodFee(o.food))} goes to your Mobile Money straight away.</p>
        <div className="flex flex-wrap gap-2">
          <form action={foodOrderAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="what" value="accept" /><button className="btn btn-primary">Accept order</button></form>
          <form action={foodOrderAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="what" value="decline" /><ConfirmButton message="Decline this order? The customer gets a full refund." className="btn btn-soft">Can&apos;t take it</ConfirmButton></form></div></div>}
      {role === 'restaurant' && o.status === 'ACCEPTED' && <form action={foodOrderAction} className="mt-5"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="what" value="complete" /><button className="btn btn-dark">{o.mode === 'delivery' ? 'Mark as delivered' : 'Mark as collected'}</button></form>}

      <section className="mt-6 card p-5">
        <h2 className="text-lg font-semibold mb-3">{lines.reduce((a, l) => a + l.qty, 0)} item{lines.length === 1 && lines[0]?.qty === 1 ? '' : 's'} from {b.name}</h2>
        <ul className="divide-y divide-line">{lines.map((l) => <li key={l.ref} className="py-2 flex justify-between gap-3 text-[15px]"><span>{l.qty} × {l.title}</span><span>{rwf(l.price * l.qty)}</span></li>)}</ul>
        <dl className="mt-3 border-t border-line pt-3 flex flex-col gap-1.5 text-[15px]">
          <div className="flex justify-between"><dt className="text-mute">Food</dt><dd>{rwf(o.food)}</dd></div>
          {o.mode === 'delivery' && <div className="flex justify-between"><dt className="text-mute">Delivery</dt><dd>{rwf(o.deliveryFee)}</dd></div>}
          <div className="flex justify-between font-semibold"><dt>Paid</dt><dd>{rwf(o.total)}</dd></div>
          {role !== 'customer' && o.fee != null && <><div className="flex justify-between text-mute"><dt>IsokoX fee ({FOOD.payFeePct}%)</dt><dd>− {rwf(o.fee)}</dd></div><div className="flex justify-between font-semibold"><dt>{role === 'restaurant' ? 'You receive' : 'Paid out'}</dt><dd>{rwf(o.payout ?? 0)}</dd></div></>}
        </dl>
      </section>
      <section className="mt-4 card p-5 text-[15px] flex flex-col gap-1">
        <div><span className="text-mute">{o.mode === 'delivery' ? 'Deliver to' : 'Pickup'}:</span> {o.mode === 'delivery' ? `${o.district}${o.address ? `, ${o.address}` : ''}` : 'at the restaurant'}</div>
        {o.name && <div><span className="text-mute">Name:</span> {o.name}</div>}
        {o.note && <div><span className="text-mute">Note:</span> {o.note}</div>}
        {role !== 'customer' && ['ACCEPTED', 'DONE'].includes(o.status) && <div><span className="text-mute">Customer phone:</span> <a href={`tel:${o.payerPhone}`} className="underline">{o.payerPhone}</a></div>}
      </section>
    </main></Shell>
  );
}
