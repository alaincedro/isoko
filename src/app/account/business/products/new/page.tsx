import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { loadCatalog } from '@/lib/catalog';
import { myBusiness, productAllowance } from '@/lib/business';
import { ProductForm } from '../../ProductForm';

export default async function NewProduct({ searchParams }: { searchParams: Promise<{ error?: string; format?: string }> }) {
  await loadCatalog();
  const u = await requireUser('/account/business/products/new');
  const b = await myBusiness(u.id);
  if (!b || b.status !== 'APPROVED') redirect('/account?tab=business');
  const sp = await searchParams;
  const { canAdd } = await productAllowance(b);
  return <ProductForm b={b} format={sp.format} error={sp.error ?? (canAdd ? undefined : 'limit')} />;
}
