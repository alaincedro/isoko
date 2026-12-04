import { confirmCollection } from '@/lib/urubutopay';

/**
 * The card checkout's redirection_url: UrubutoPay sends the payer back here when the card payment succeeds, fails or is
 * cancelled. Settle it if UrubutoPay already knows the result (the webhook does it otherwise), then show the right page.
 */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('p') ?? '';
  const pay = id ? await confirmCollection(id) : undefined;
  const to = !pay ? '/account'
    : pay.dealId ? `/protect/${pay.dealId}`
    : pay.bookingId ? `/bookings/${pay.bookingId}`
    : pay.auctionId ? `/auctions/${pay.auctionId}`
    : pay.foodOrderId ? `/orders/${pay.foodOrderId}`
    : pay.kind === 'BUSINESS' ? '/account?tab=business'
    : pay.kind === 'PLAN' ? '/account?tab=listings&plan=' + (pay.status === 'PAID' ? 'paid' : 'pending')
    : '/account?payment=pending';
  return new Response(null, { status: 303, headers: { Location: to } });
}
