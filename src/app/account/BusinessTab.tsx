import Link from 'next/link';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Icon } from '@/components/Icon';
import { ProductThumb } from '@/components/ProductCard';
import { ConfirmButton } from '@/components/AdminClient';
import { myBusiness, productAllowance } from '@/lib/business';
import { catLabel, toolsOf } from '@/lib/catalog';
import { isNightlyStay } from "@/lib/stays";
import { Countdown } from '@/components/Countdown';
import { BUSINESS_STATUS, BUSINESS_TOOLS, POLICY, PRICING } from '@/lib/config';
import { rwf, unitLabel } from '@/lib/util';
import type { User } from '@/db/schema';
import { buyBusinessPlan } from '../promote/actions';
import { setProductStatus } from './business/actions';

const sbtn = 'border border-line rounded-[10px] px-3 py-2 text-[13px] font-semibold no-underline min-h-[36px] inline-flex items-center bg-white';

/** Hosting & selling → "Store" (status, stats, plan) or "Products" (the product table). */
export async function BusinessTab({ u, sp, view = 'store' }: { u: User; sp: { error?: string }; view?: 'store' | 'products' }) {
  const b = await myBusiness(u.id);
  const H = ({ children }: { children?: React.ReactNode }) => <div className="flex flex-wrap justify-between items-center gap-3 mt-1 mb-6"><h1 className="text-[32px] font-bold tracking-tight">{view === 'products' ? 'Products' : 'My business'}</h1>{children}</div>;

  if (!b) return (<><H />
    <div className="card p-8 md:p-10 max-w-[760px]">
      <Icon name="shop" size={36} sw={1.4} />
      <h2 className="text-2xl font-semibold tracking-tight mt-4">Sell as a registered business</h2>
      <p className="text-[#484848] mt-2 leading-relaxed">Get your own store page, list your products in your sector&apos;s categories and receive calls and WhatsApp messages from buyers. Have your RDB or RCA registration certificate ready.</p>
      <Link href="/businesses/new" className="btn btn-primary mt-6">Open a business account</Link>
    </div></>);

  const st = BUSINESS_STATUS[b.status] ?? { label: b.status, tone: 'off' };
  if (b.status !== 'APPROVED') {
    const steps = ['Application sent', 'Documents checked', 'Store goes live'];
    const at = b.status === 'PENDING' ? 1 : b.status === 'NEEDS_INFO' ? 1 : 0;
    return (<><H />
      <div className="card p-6 md:p-8 max-w-[760px] flex flex-col gap-5">
        <div className="flex justify-between gap-3"><div><div className="text-xl font-semibold">{b.name}</div><div className="text-sm text-mute">{catLabel(b.sector)} · {b.district} · TIN {b.tin ?? '–'}</div></div><span className={`chip chip-${st.tone} h-fit`}>{st.label}</span></div>
        {b.status !== 'SUSPENDED' && <ol className="flex flex-wrap gap-x-6 gap-y-2">{steps.map((s, i) => <li key={s} className={'flex items-center gap-2 text-sm ' + (i < at || (i === at && b.status === 'PENDING') ? 'font-semibold' : 'text-mute')}><span className={'w-3.5 h-3.5 rounded-full border-2 ' + (i < at ? 'bg-ink border-ink' : i === at && b.status === 'PENDING' ? 'border-ink' : 'border-[#B0B0B0]')} />{s}</li>)}</ol>}
        {b.status === 'PENDING' && <p className="text-[15px] text-[#484848] leading-relaxed">We are checking your registration documents and may call {b.phone.replace(/(\+250)(\d{3})\d{3}(\d{3})/, '$1 $2 ••• $3')}. Reviews usually take up to {POLICY.businessReviewHours} hours. You can preview your page in the meantime.</p>}
        {b.reviewNote && b.status !== 'PENDING' && <div className={'rounded-xl px-4 py-3 text-sm ' + (b.status === 'NEEDS_INFO' ? 'bg-[#FFF1D6] text-[#5C3A00]' : 'bg-[#FDE7E9] text-[#8C1D18]')}><b>From our team:</b> {b.reviewNote}</div>}
        {b.status === 'SUSPENDED' && <p className="text-[15px] text-[#484848]">Your store and products are hidden. Contact IsokoX support to resolve this.</p>}
        <div className="flex flex-wrap gap-3">
          {['NEEDS_INFO', 'REJECTED'].includes(b.status) && <Link href="/businesses/new" className="btn btn-primary">{b.status === 'NEEDS_INFO' ? 'Update application' : 'Apply again'}</Link>}
          <Link href={`/b/${b.slug}`} className="btn btn-soft">Preview store page</Link>
        </div>
      </div></>);
  }

  const products = await db.select().from(schema.products).where(eq(schema.products.businessId, b.id)).orderBy(desc(schema.products.createdAt));
  // "Auction it": only where the store's tools include auctions, on items priced per item with no auction under way.
  const canAuction = toolsOf(b.sector).includes('auctions');
  const busy = canAuction && products.length ? new Set((await db.select({ id: schema.auctions.itemId }).from(schema.auctions).where(and(eq(schema.auctions.itemKind, 'product'), inArray(schema.auctions.itemId, products.map((p) => p.id)), inArray(schema.auctions.status, ['SCHEDULED', 'LIVE', 'AWAITING_PAYMENT', 'OFFERED'])))).map((r) => r.id)) : new Set<string>();
  const auctionable = new Set(canAuction ? products.filter((p) => p.status === 'LIVE' && ['once', 'piece'].includes(p.priceUnit) && !busy.has(p.id)).map((p) => p.id) : []);
  const allow = await productAllowance(b);
  const enquiries = products.reduce((a, p) => a + p.enquiries, 0);
  const tiles: [string, number | string, string][] = [['Store views', b.views, 'eye'], ['Calls', b.calls, 'phone'], ['WhatsApp chats', b.whatsapps, 'chat'], ['Live products', allow.limit === Infinity ? allow.live : `${allow.live} / ${allow.limit}`, 'list']];
  const addBtn = allow.canAdd ? <Link href="/account/business/products/new" className="btn btn-dark"><Icon name="plus" size={18} stroke="#fff" sw={2} />Add product</Link> : <span className="btn btn-soft opacity-60 cursor-not-allowed" title="Product limit reached">Add product</span>;
  if (view === 'products') return (<>
    <H>{addBtn}</H>
    {sp.error === 'limit' && <div role="alert" className="mb-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">You have reached {POLICY.businessFreeProducts} live products on the free plan. Hide one or upgrade to Pro.</div>}
    <p className="text-sm text-mute -mt-3 mb-5">{allow.limit === Infinity ? `${allow.live} live` : `${allow.live} of ${allow.limit} live on the free plan`} · {enquiries} enquiries</p>
    <ProductTable products={products} slug={b.slug} auctionable={auctionable} />
  </>);
  return (<>
    <H><div className="flex flex-wrap gap-2"><Link href={`/b/${b.slug}`} className="btn btn-soft">View store</Link><Link href="/account/business/edit" className="btn btn-soft">Edit store page</Link>{addBtn}</div></H>
    {sp.error === 'limit' && <div role="alert" className="mb-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">You have reached {POLICY.businessFreeProducts} live products on the free plan. Hide one or upgrade to Pro.</div>}
    <div className="flex flex-wrap items-center gap-2 mb-5 text-[15px]"><span className="font-semibold">{b.name}</span><span className="chip chip-live inline-flex items-center gap-1"><Icon name="shield" size={12} sw={2.4} />Verified business</span><span className={'chip ' + (b.plan === 'pro' ? 'chip-brand' : 'chip-off')}>{b.plan === 'pro' ? 'Pro plan' : 'Free plan'}</span><span className="text-mute text-sm">{enquiries} product enquiries</span></div>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4 mb-6">{tiles.map(([a, v, i]) => (
      <div key={a} className="card p-5"><div className="flex justify-between items-center text-sm text-mute font-medium">{a}<Icon name={i} size={20} /></div><div className="text-[28px] font-bold tracking-tight mt-2">{typeof v === 'number' ? v.toLocaleString('en-US') : v}</div></div>))}</div>

    <ToolsCard sector={b.sector} />

    <div className="flex items-center justify-between gap-3 mb-3"><h2 className="text-xl font-semibold">Products</h2><Link href="/account?tab=products" className="text-sm font-semibold underline">Manage products</Link></div>
    <ProductTable products={products.slice(0, 5)} slug={b.slug} auctionable={auctionable} />

    {b.plan !== 'pro' && <form action={buyBusinessPlan} className="card p-6 mt-6 max-w-[760px] flex flex-col gap-4"><div><div className="text-lg font-semibold">Upgrade to Pro</div><div className="text-[15px] leading-relaxed text-[#484848] mt-1">Unlimited products, up to 6 featured products, and top placement on the Businesses page and in product search. <b className="text-ink">{rwf(PRICING.businessYear)} per year.</b></div></div>
      <div className="grid sm:grid-cols-2 gap-3"><select name="method" className="field" aria-label="Payment method">{PRICING.methods.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select><input name="phone" defaultValue={u.phone ?? ''} className="field" aria-label="Mobile Money number" placeholder="Mobile Money number" /></div>
      <button className="btn btn-primary self-start">Pay {rwf(PRICING.businessYear)}</button></form>}
  </>);
}

/** What this business can do, from its main category's business tools (set by IsokoX in Admin → Categories). */
function ToolsCard({ sector }: { sector: string }) {
  const tools = toolsOf(sector);
  const links: Record<string, [string, string]> = { stays: ['/account?mode=hosting&tab=reservations', 'Reservations'], auctions: ['/account?mode=hosting&tab=auctions', 'My auctions'], rentals: ['/account/business/products/new', 'Add a rental'], bulk: ['/account/business/products/new', 'Add a product'] };
  return (
    <section id="tools" className="card p-6 mb-6 scroll-mt-4">
      <h2 className="text-xl font-semibold">Your tools</h2>
      <p className="text-sm text-mute mt-1 mb-4">Set for {catLabel(sector).toLowerCase()} businesses on IsokoX. Every store can list products at a fixed price per item. Need something else? <Link href="/help" className="underline">Ask our team</Link>.</p>
      <ul className="grid sm:grid-cols-2 gap-3">{[...BUSINESS_TOOLS].sort((x, y) => Number(tools.includes(y.key)) - Number(tools.includes(x.key))).map((t) => { const on = tools.includes(t.key); return (
        <li key={t.key} className={'rounded-xl border p-4 flex gap-3 ' + (on ? 'border-line' : 'border-dashed border-line opacity-60')}>
          <Icon name={t.icon} size={22} className="mt-0.5" />
          <div className="min-w-0 flex-1"><div className="font-semibold flex items-center gap-2 flex-wrap">{t.label}<span className={'chip ' + (on ? 'chip-live' : 'chip-off')}>{on ? 'Included' : 'Not for your sector'}</span></div>
            <div className="text-sm text-mute mt-0.5">{t.hint}</div>
            {on && links[t.key] && <Link href={links[t.key][0]} className="text-sm font-semibold underline mt-1.5 inline-flex min-h-[32px] items-center">{links[t.key][1]}</Link>}</div>
        </li>); })}</ul>
    </section>);
}

type ProductRow = typeof schema.products.$inferSelect;
function ProductTable({ products, slug, auctionable }: { products: ProductRow[]; slug: string; auctionable: Set<string> }) {
  const b = { slug };
  return (<>
    {products.length === 0 ? <div className="card p-12 text-center"><div className="text-lg font-semibold">Add your first product</div><p className="text-mute mt-2 mb-5">Stores with at least 5 products with photos get far more enquiries.</p><Link href="/account/business/products/new" className="btn btn-primary">Add product</Link></div> : (
      <div className="card overflow-x-auto"><table className="w-full min-w-[780px] border-collapse"><thead><tr>{['Product', 'Price', 'Status', 'Views', 'Enquiries', 'Actions'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{products.map((p) => (
        <tr key={p.id}><td className="td"><div className="flex gap-3 items-center"><div className="w-12 h-12 rounded-[10px] overflow-hidden shrink-0"><ProductThumb p={p} size={20} /></div>
          <div className="min-w-0"><Link href={`/b/${b.slug}/p/${p.ref}`} className="font-semibold no-underline hover:underline">{p.title}</Link><div className="text-xs text-mute">{p.ref} · {p.category}{p.featured ? ' · Featured' : ''}</div>{(p.onlineFrom || p.onlineUntil) && <div className="mt-1"><Countdown from={p.onlineFrom?.toISOString()} until={p.onlineUntil?.toISOString()} /></div>}{p.status === 'REMOVED' && <div className="text-xs text-[#8C1D18] mt-0.5">Removed by IsokoX: {p.removedReason}</div>}</div></div></td>
          <td className="td whitespace-nowrap">{rwf(p.price)} <span className="text-mute">{unitLabel(p.priceUnit)}</span></td>
          <td className="td"><span className={'chip ' + (p.status === 'LIVE' ? 'chip-live' : p.status === 'REMOVED' ? 'chip-info' : 'chip-off')}>{p.status === 'LIVE' ? 'Live' : p.status === 'REMOVED' ? 'Removed' : 'Hidden'}</span></td>
          <td className="td">{p.views}</td><td className="td">{p.enquiries}</td>
          <td className="td">{p.status !== 'REMOVED' && <div className="flex gap-2 flex-wrap"><Link href={`/account/business/products/${p.ref}`} className={sbtn}>Edit</Link>{auctionable.has(p.id) && <Link href={`/account/business/products/${p.ref}?format=auction#format`} className={sbtn + ' gap-1.5'}><Icon name="gavel" size={14} sw={2} />Auction it</Link>}{isNightlyStay(p.sector, p.priceUnit) && <Link href={`/account/calendar/product/${p.ref}`} className={sbtn}>Calendar</Link>}
            <form action={setProductStatus}><input type="hidden" name="ref" value={p.ref} /><input type="hidden" name="action" value={p.status === 'LIVE' ? 'hide' : 'show'} /><button className={sbtn}>{p.status === 'LIVE' ? 'Hide' : 'Show'}</button></form>
            <form action={setProductStatus}><input type="hidden" name="ref" value={p.ref} /><input type="hidden" name="action" value="delete" /><ConfirmButton message={`Delete ${p.title}? This cannot be undone.`} className={sbtn}>Delete</ConfirmButton></form></div>}</td></tr>))}</tbody></table></div>)}
  </>);
}
