import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { gateway, markFailed, markPaid } from '@/lib/payments';
import { confirmTransfer } from '@/lib/protect';
import { confirmBookingTransfer } from '@/lib/bookings';

/**
 * The payment gateway calls this when a payment, payout or refund settles.
 * References: a payment id (collections), "payout:<dealId>", "refund:<dealId>", "bpayout:<bookingId>", "brefund:<bookingId>",
 * "apayout:<auctionId>", "fpayout:<foodOrderId>", "frefund:<foodOrderId>".
 * The gateway adapter's parseWebhook authenticates the call; unsigned or unknown calls get 401.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const evt = await gateway().parseWebhook(req, raw);
  if (!evt) return Response.json({ error: 'invalid signature or payload' }, { status: 401 });
  const ack = evt.ack ?? { received: true };
  if (evt.status === 'IGNORE') return Response.json(ack);
  const ok = evt.status === 'PAID';
  const r = evt.reference;
  const settled = ok ? 'PAID' : 'FAILED';
  if (r.startsWith('bpayout:')) await confirmBookingTransfer(r.slice(8), 'payout', ok);
  else if (r.startsWith('brefund:')) await confirmBookingTransfer(r.slice(8), 'refund', ok);
  else if (r.startsWith('payout:')) await confirmTransfer(r.slice(7), 'payout', ok);
  else if (r.startsWith('refund:')) await confirmTransfer(r.slice(7), 'refund', ok);
  else if (r.startsWith('apayout:')) {
    const [a] = await db.select().from(schema.auctions).where(eq(schema.auctions.id, r.slice(8))).limit(1);
    if (a?.payoutStatus === 'PENDING') await db.update(schema.auctions).set({ payoutStatus: settled, updatedAt: new Date() }).where(eq(schema.auctions.id, a.id));
  } else if (r.startsWith('fpayout:') || r.startsWith('frefund:')) {
    const field = r.startsWith('fpayout:') ? 'payoutStatus' : 'refundStatus';
    const [o] = await db.select().from(schema.foodOrders).where(eq(schema.foodOrders.id, r.slice(8))).limit(1);
    if (o?.[field] === 'PENDING') await db.update(schema.foodOrders).set({ [field]: settled, updatedAt: new Date() }).where(eq(schema.foodOrders.id, o.id));
  }
  else if (ok) await markPaid(r);
  else await markFailed(r);
  return Response.json(ack);
}
