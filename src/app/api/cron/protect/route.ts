import { timingSafeEqual } from 'crypto';
import { sweepDeals } from '@/lib/protect';
import { sweepBookings } from '@/lib/bookings';
import { sweepAuctions } from '@/lib/auctions';
import { sweepFoodOrders } from '@/lib/foodOrders';

/** Refunds deals and stay requests not accepted in time, releases deals past their handover window and pays hosts after check-in, and closes auctions (winners, unpaid items, second-chance offers). Call every 15 minutes with `Authorization: Bearer $CRON_SECRET`. */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET || '';
  const got = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!secret || got.length !== secret.length || !timingSafeEqual(Buffer.from(got), Buffer.from(secret))) return new Response('Unauthorized', { status: 401 });
  await sweepDeals();
  await sweepBookings();
  await sweepAuctions(true);
  await sweepFoodOrders(); // paid food orders the restaurant didn't accept in time: full refund
  return Response.json({ ok: true });
}
