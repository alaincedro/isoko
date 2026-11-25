import { gateway, markFailed, markPaid } from '@/lib/payments';
import { confirmTransfer } from '@/lib/protect';
import { confirmBookingTransfer } from '@/lib/bookings';

/**
 * The payment gateway calls this when a payment, payout or refund settles.
 * References: a payment id (collections), "payout:<dealId>", "refund:<dealId>", "bpayout:<bookingId>", "brefund:<bookingId>".
 * The gateway adapter's parseWebhook checks the signature; unsigned or unknown calls get 401.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const evt = await gateway().parseWebhook(req, raw);
  if (!evt) return Response.json({ error: 'invalid signature or payload' }, { status: 401 });
  const ok = evt.status === 'PAID';
  if (evt.reference.startsWith('bpayout:')) await confirmBookingTransfer(evt.reference.slice(8), 'payout', ok);
  else if (evt.reference.startsWith('brefund:')) await confirmBookingTransfer(evt.reference.slice(8), 'refund', ok);
  else if (evt.reference.startsWith('payout:')) await confirmTransfer(evt.reference.slice(7), 'payout', ok);
  else if (evt.reference.startsWith('refund:')) await confirmTransfer(evt.reference.slice(7), 'refund', ok);
  else if (ok) await markPaid(evt.reference);
  else await markFailed(evt.reference);
  return Response.json({ received: true });
}
