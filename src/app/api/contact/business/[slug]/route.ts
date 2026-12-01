import { windowCond } from '@/lib/onlineWindow';
import { stayAsk } from '@/lib/stays';
import { and, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { publicBizCond } from '@/lib/business';
import { getUser } from '@/lib/session';
import { guardOf, unlocked } from '@/lib/messages';
import { protectMode } from '@/lib/config';
import { hasTool, loadCatalog } from '@/lib/catalog';

// Tracked contact for a business (and optionally one of its products). The phone never appears in page HTML.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = new URL(req.url);
  const type = url.searchParams.get('type') === 'whatsapp' ? 'whatsapp' : 'call';
  const B = schema.businesses, P = schema.products;
  const [b] = await db.select().from(B).where(and(eq(B.slug, slug), publicBizCond())).limit(1);
  if (!b) return new Response('Business not available', { status: 404 });
  // Hotels while bookings are paid on IsokoX: no store-wide phone; the room pages lead to booking and Messages.
  await loadCatalog();
  if (!url.searchParams.get('p') && hasTool(b.sector, 'stays') && protectMode() === 'live') return new Response(null, { status: 302, headers: { Location: `/b/${b.slug}#products` } });
  await db.update(B).set(type === 'call' ? { calls: sql`${B.calls} + 1` } : { whatsapps: sql`${B.whatsapps} + 1` }).where(eq(B.id, b.id));
  const pref = url.searchParams.get('p');
  const [p] = pref ? await db.select().from(P).where(and(eq(P.ref, pref), eq(P.businessId, b.id), eq(P.status, 'LIVE'), windowCond(P.onlineFrom, P.onlineUntil))).limit(1) : [];
  // A hotel room booked through IsokoX or a product on auction: IsokoX Messages until the deal is paid.
  if (p && b.ownerId && (await guardOf({ kind: 'product', id: p.id }))) {
    const u = await getUser();
    if (!u || !(await unlocked({ kind: 'product', id: p.id }, u.id, b.ownerId))) {
      const keep = ['checkin', 'checkout', 'guests'].filter((k) => url.searchParams.get(k)).map((k) => `&${k}=${encodeURIComponent(url.searchParams.get(k)!)}`).join('');
      return new Response(null, { status: 302, headers: { Location: `/messages/new?kind=product&id=${p.id}${keep}` } });
    }
  }
  if (p) await db.update(P).set({ enquiries: sql`${P.enquiries} + 1` }).where(eq(P.id, p.id));
  const ask = stayAsk(url.searchParams);
  const text = p ? `Hello ${b.name}, I saw "${p.title}" (${p.ref}) on IsokoX.${ask || ' Is it available?'}` : `Hello ${b.name}, I found you on IsokoX.`;
  const dest = type === 'call' ? `tel:${b.phone}` : `https://wa.me/${b.phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  return new Response(null, { status: 302, headers: { Location: dest } });
}
