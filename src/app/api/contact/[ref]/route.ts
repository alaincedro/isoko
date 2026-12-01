import { and, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { liveCond } from '@/lib/listings';
import { stayAsk } from '@/lib/stays';
import { getUser } from '@/lib/session';
import { guardOf, unlocked } from '@/lib/messages';
// Tracked contact redirect: the owner's number never appears in page HTML. Counts calls / WhatsApp clicks.
export async function GET(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const type = new URL(req.url).searchParams.get('type') === 'whatsapp' ? 'whatsapp' : 'call';
  const L = schema.listings;
  const [l] = await db.select().from(L).where(and(eq(L.ref, ref), liveCond())).limit(1);
  if (!l) return new Response('Listing not available', { status: 404 });
  // Stays booked through IsokoX and auctions: no phone until the deal is paid; send them to IsokoX Messages instead.
  if (await guardOf({ kind: 'listing', id: l.id })) {
    const u = await getUser();
    if (!u || !(await unlocked({ kind: 'listing', id: l.id }, u.id, l.ownerId))) {
      const q = new URL(req.url).searchParams, keep = ['checkin', 'checkout', 'guests'].filter((k) => q.get(k)).map((k) => `&${k}=${encodeURIComponent(q.get(k)!)}`).join('');
      return new Response(null, { status: 302, headers: { Location: `/messages/new?kind=listing&id=${l.id}${keep}` } });
    }
  }
  await db.update(L).set(type === 'call' ? { calls: sql`${L.calls} + 1` } : { whatsapps: sql`${L.whatsapps} + 1` }).where(eq(L.id, l.id));
  const digits = l.contactPhone.replace(/\D/g, '');
  const dest = type === 'call' ? `tel:${l.contactPhone}` : `https://wa.me/${digits}?text=${encodeURIComponent(`Hello, I am interested in your listing ${l.ref} on IsokoX: ${l.title}${stayAsk(new URL(req.url).searchParams)}`)}`;
  return new Response(null, { status: 302, headers: { Location: dest } });
}
