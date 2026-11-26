import { redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { loadCatalog } from '@/lib/catalog';
import { myBusiness } from '@/lib/business';
import { ProductForm } from '../../ProductForm';
import { auctionFor } from '@/lib/auctions';

export default async function EditProduct({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ error?: string; format?: string }> }) {
  await loadCatalog();
  const { ref } = await params;
  const u = await requireUser(`/account/business/products/${ref}`);
  const b = await myBusiness(u.id);
  if (!b || b.status !== 'APPROVED') redirect('/account?tab=business');
  const [p] = await db.select().from(schema.products).where(and(eq(schema.products.ref, ref), eq(schema.products.businessId, b.id))).limit(1);
  if (!p) redirect('/account?tab=business');
  const sp = await searchParams;
  const auction = await auctionFor('product', p.id);
  return <ProductForm b={b} format={sp.format} p={p} auction={auction} error={sp.error ?? (p.status === 'REMOVED' ? 'removed' : undefined)} />;
}
