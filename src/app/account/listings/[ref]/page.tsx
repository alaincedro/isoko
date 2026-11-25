import { notFound } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Shell } from '@/components/Chrome';
import { requireUser } from '@/lib/session';
import { removeListing, saveListing } from '../../actions';

export default async function EditListing({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ error?: string }> }) {
  const { ref } = await params; const sp = await searchParams;
  const u = await requireUser(`/account/listings/${ref}`);
  const [l] = await db.select().from(schema.listings).where(and(eq(schema.listings.ref, ref), eq(schema.listings.ownerId, u.id))).limit(1);
  if (!l) notFound();
  return (
    <Shell><main className="max-w-[640px] mx-auto px-5 pt-10">
      <h1 className="text-[32px] font-bold tracking-tight mb-1">Edit listing</h1><div className="text-sm text-mute mb-6">Ref {l.ref}</div>
      {l.needsInfoNote && <div className="mb-6 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm"><b>Our team asked:</b> {l.needsInfoNote}</div>}
      {sp.error && <div role="alert" className="mb-4 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">Check the title (5+ characters) and phone number.</div>}
      <form action={saveListing} className="flex flex-col gap-5"><input type="hidden" name="ref" value={l.ref} />
        <div><label className="lbl" htmlFor="t">Title</label><input id="t" name="title" defaultValue={l.title} className="field" /></div>
        <div><label className="lbl" htmlFor="d">Description</label><textarea id="d" name="description" rows={5} defaultValue={l.description} className="field" /></div>
        <div className="grid grid-cols-2 gap-4"><div><label className="lbl" htmlFor="p">Price (RWF)</label><input id="p" name="price" inputMode="numeric" defaultValue={l.price ?? ''} className="field" /></div>
          <label className="flex items-end gap-3 pb-3 text-[15px]"><input type="checkbox" name="onRequest" defaultChecked={l.price == null} className="w-[22px] h-[22px]" />Price on request</label></div>
        <div className="grid grid-cols-2 gap-4"><div><label className="lbl" htmlFor="cn">Name shown</label><input id="cn" name="contactName" defaultValue={l.contactName} className="field" /></div><div><label className="lbl" htmlFor="cp">Phone</label><input id="cp" name="contactPhone" defaultValue={l.contactPhone} className="field" /></div></div>
        <div className="flex gap-3 items-center"><button className="btn btn-dark">Save changes</button><a href="/account" className="btn btn-soft">Cancel</a></div></form>
      <form action={removeListing} className="mt-10 border-t border-line pt-6"><input type="hidden" name="ref" value={l.ref} /><button className="text-sm font-semibold underline text-[#8C1D18]">Delete this listing</button></form>
    </main></Shell>
  );
}
