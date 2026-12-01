import { and, eq, inArray, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { liveProductCond, publicBizCond } from '@/lib/business';
import { hasTool, loadCatalog } from '@/lib/catalog';
import { DISTRICTS, FOOD } from '@/lib/config';
import { deliversTo, foodOf, openState } from '@/lib/food';
import { normPhone, rwf } from '@/lib/util';
import { getUser } from '@/lib/session';
import { payNowOn, placeFoodOrder } from '@/lib/foodOrders';

/**
 * A food order from a restaurant's menu, sent to the restaurant's WhatsApp with the order written out.
 * POST (not a link) so the customer's name and address never end up in URLs or logs. Prices come from the database,
 * not the page. The phone number is only in the redirect, never in page HTML.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const fd = await req.formData();
  const back = (why: string) => new Response(null, { status: 303, headers: { Location: `/b/${slug}?order=${why}#menu` } });
  await loadCatalog();
  const B = schema.businesses, P = schema.products;
  const [b] = await db.select().from(B).where(and(eq(B.slug, slug), publicBizCond())).limit(1);
  if (!b || !hasTool(b.sector, 'menu')) return new Response('Not available', { status: 404 });
  const f = foodOf(b);
  if (!openState(f).open) return back('closed');
  const lines = fd.getAll('item').map(String).slice(0, FOOD.maxItems).map((v) => { const [ref, q] = v.split(':'); return { ref, qty: Math.min(FOOD.maxQty, Math.max(0, parseInt(q, 10) || 0)) }; }).filter((l) => l.ref && l.qty > 0);
  if (!lines.length) return back('empty');
  const rows = await db.select().from(P).where(and(eq(P.businessId, b.id), liveProductCond(), inArray(P.ref, lines.map((l) => l.ref))));
  const items = lines.flatMap((l) => { const p = rows.find((r) => r.ref === l.ref); return p && p.price && p.stock !== 'out_of_stock' ? [{ p, qty: l.qty, total: p.price * l.qty }] : []; });
  if (!items.length) return back('empty');
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  if (f.minOrder && subtotal < f.minOrder) return back('min');
  const str = (k: string, max: number) => String(fd.get(k) || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
  const mode = fd.get('mode') === 'delivery' && f.delivery ? 'delivery' : f.pickup ? 'pickup' : null;
  if (!mode) return back('mode');
  const district = str('district', 40);
  if (mode === 'delivery' && (!(DISTRICTS as readonly string[]).includes(district) || !deliversTo(f, district))) return back('area');
  const fee = mode === 'delivery' ? f.fee ?? 0 : 0;
  // "Pay now with Mobile Money": the same order, paid on IsokoX and held until the restaurant accepts.
  if (fd.get('pay') === '1') {
    if (!payNowOn(b)) return back('nopay');
    const u = await getUser();
    if (!u || u.role === 'STAFF') return new Response(null, { status: 303, headers: { Location: `/login?next=${encodeURIComponent(`/b/${slug}#menu`)}` } });
    const phone = normPhone(str('phone', 20));
    const method = ['MTN_MOMO', 'AIRTEL_MONEY'].includes(String(fd.get('method'))) ? String(fd.get('method')) : null;
    if (!phone || !method) return back('phone');
    const order = await placeFoodOrder(b, u.id, { lines: items.map((i) => ({ ref: i.p.ref, title: i.p.title, price: i.p.price!, qty: i.qty })), food: subtotal, deliveryFee: fee, mode, district: mode === 'delivery' ? district : undefined, address: str('address', 160) || undefined, name: str('name', 60) || undefined, note: str('note', 200) || undefined, phone, method });
    await db.update(P).set({ enquiries: sql`${P.enquiries} + 1` }).where(inArray(P.id, items.map((i) => i.p.id)));
    return new Response(null, { status: 303, headers: { Location: `/orders/${order.id}` } });
  }
  const text = [
    `Hello ${b.name}, I'd like to order from your menu on IsokoX:`, '',
    ...items.map((i) => `${i.qty} × ${i.p.title} (${rwf(i.p.price)}) = ${rwf(i.total)}`), '',
    `Food: ${rwf(subtotal)}`,
    mode === 'delivery' ? `Delivery to ${district}${str('address', 160) ? `, ${str('address', 160)}` : ''}${fee ? `: ${rwf(fee)}` : ''}` : 'Pickup at your place',
    `Total: ${rwf(subtotal + fee)}`,
    ...(str('note', 200) ? [`Note: ${str('note', 200)}`] : []),
    ...(str('name', 60) ? [`Name: ${str('name', 60)}`] : []),
    '', 'Please confirm and tell me how to pay.',
  ].join('\n');
  await db.update(B).set({ whatsapps: sql`${B.whatsapps} + 1` }).where(eq(B.id, b.id));
  await db.update(P).set({ enquiries: sql`${P.enquiries} + 1` }).where(inArray(P.id, items.map((i) => i.p.id)));
  return new Response(null, { status: 303, headers: { Location: `https://wa.me/${b.phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` } });
}
