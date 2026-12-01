import { count } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { Box, Chip, PageHead } from '@/components/AdminUi';
import { ConfirmButton } from '@/components/AdminClient';
import { Icon } from '@/components/Icon';
import { requireStaff } from '@/lib/session';
import { rolesFor } from '@/lib/adminNav';
import { allCats, loadCatalog, type Cat } from '@/lib/catalog';
import { BUSINESS_TOOLS, SPACES } from '@/lib/config';
import { addCategory, addSubcategory, deleteCategory, moveCategory, renameSubcategory, toggleCategory, updateCategory } from '../actions';

export const dynamic = 'force-dynamic';
const btn = 'border border-line rounded-[10px] px-3 py-1.5 text-[13px] font-semibold min-h-[34px] bg-white hover:bg-wash';
const ICONS = ['home', 'bed', 'land', 'car', 'tech', 'sofa', 'building', 'shop', 'grid', 'heart', 'user', 'users', 'wallet', 'zap', 'camera', 'phone', 'chat', 'shield', 'list', 'flag', 'mail', 'eye', 'clock', 'pin'];
const ERR: Record<string, string> = {
  name: 'Give it a name of at least 2 characters.', dupe: 'That sub-category already exists here.', missing: 'That category no longer exists.',
  builtin: 'Homes, Land, Vehicles, Electronics and Furniture have special fields in the posting form and can be hidden, not deleted.',
};

/** Which top tab (Stays / Rent & buy / Shop) shows the category. Allowed on built-in types too. */
function SpacePick({ c }: { c?: Cat }) {
  return (
    <fieldset><legend className="lbl">Shown under</legend>
      <div className="flex flex-wrap gap-2">{SPACES.map((s) => (
        <label key={s.key} className="cursor-pointer rounded-full border border-line px-4 min-h-[40px] inline-flex items-center gap-2 text-sm font-semibold has-[:checked]:bg-ink has-[:checked]:text-white has-[:checked]:border-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
          <input type="radio" name="space" value={s.key} defaultChecked={(c?.space ?? 'shop') === s.key} className="sr-only" /><Icon name={s.icon} size={16} />{s.label}</label>))}</div>
      <p className="text-xs text-mute mt-1.5">The tab whose category bar, home page and menu list it. Search across all tabs still finds it.</p>
    </fieldset>);
}

/** Rules a category follows; shared by the add and edit forms. Built-in types keep their rules. */
function Rules({ c }: { c?: Cat }) {
  const lock = !!c?.builtIn;
  const box = (name: string, label: string, on: boolean, hint: string) => (
    <label className={'flex items-start gap-2.5 text-sm ' + (lock ? 'opacity-60' : 'cursor-pointer')}><input type="checkbox" name={name} defaultChecked={on} disabled={lock} className="mt-0.5 w-[18px] h-[18px] accent-[#222]" /><span><span className="font-medium">{label}</span><span className="block text-xs text-mute">{hint}</span></span></label>);
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {box('allowListings', 'Private ads allowed', c?.allowListings ?? false, 'People can list here from "Sell or Rent on IsokoX". Businesses can always list products.')}
      <div className="flex gap-4 items-start">{box('mode_sale', 'For sale', c ? c.modes.includes('sale') : true, '')}{box('mode_rent', 'For rent', c ? c.modes.includes('rent') : false, '')}</div>
      {box('needsVisit', 'Verification visit', c?.needsVisit ?? false, 'Private ads need a visit before going live.')}
      {box('condition', 'Condition applies', c?.condition ?? false, 'Shows New / Used / Refurbished.')}
      {lock && <p className="text-xs text-mute sm:col-span-2">Built-in type: its rules are fixed because the posting form and verification depend on them. You can rename it, change its icon and description, reorder or hide it.</p>}
    </div>);
}

/** What businesses whose main category is this can do. Every business can list products at a fixed price per item. */
function Tools({ c }: { c?: Cat }) {
  return (
    <fieldset><legend className="lbl">Business tools</legend>
      <p className="text-xs text-mute -mt-1 mb-2.5">What businesses in this category can do, besides fixed prices per item. Auctions also lets private ads here be sold by auction. Products already listed keep their prices and units.</p>
      <div className="grid sm:grid-cols-2 gap-3">{BUSINESS_TOOLS.map((t) => (
        <label key={t.key} className="flex items-start gap-2.5 text-sm cursor-pointer"><input type="checkbox" name={'tool_' + t.key} defaultChecked={c ? c.tools.includes(t.key) : t.key === 'auctions'} className="mt-0.5 w-[18px] h-[18px] accent-[#222]" />
          <span><span className="font-medium flex items-center gap-1.5"><Icon name={t.icon} size={15} />{t.label}</span><span className="block text-xs text-mute">{t.hint}</span></span></label>))}</div>
    </fieldset>);
}

export default async function Categories({ searchParams }: { searchParams: Promise<{ error?: string; n?: string }> }) {
  await requireStaff(rolesFor('/admin/categories'));
  const sp = await searchParams;
  const cats = (await loadCatalog(), allCats());
  // How many items sit in each category / sub-category (decides delete vs hide)
  const [ls, ps] = await Promise.all([
    db.select({ k: schema.listings.category, n: count() }).from(schema.listings).groupBy(schema.listings.category),
    db.select({ k: schema.products.sector, c: schema.products.category, n: count() }).from(schema.products).groupBy(schema.products.sector, schema.products.category),
  ]);
  const topCount = (slug: string) => (ls.find((x) => x.k === slug)?.n ?? 0) + ps.filter((x) => x.k === slug).reduce((a, x) => a + x.n, 0);
  const subCount = (slug: string, name: string) => ps.find((x) => x.k === slug && x.c === name)?.n ?? 0;
  const err = sp.error === 'used' ? `It still has ${sp.n} item${sp.n === '1' ? '' : 's'} (listings, products, businesses or requests). Hide it instead: hidden categories disappear from the site but nothing is lost.` : sp.error ? ERR[sp.error] : '';
  const Move = ({ id, first, last }: { id: string; first: boolean; last: boolean }) => (
    <form action={moveCategory} className="flex"><input type="hidden" name="id" value={id} />
      <button name="dir" value="up" disabled={first} aria-label="Move up" className={btn + ' !px-2 rounded-r-none disabled:opacity-30'}><Icon name="chevL" size={12} sw={2.6} className="rotate-90" /></button>
      <button name="dir" value="down" disabled={last} aria-label="Move down" className={btn + ' !px-2 rounded-l-none -ml-px disabled:opacity-30'}><Icon name="chevR" size={12} sw={2.6} className="rotate-90" /></button></form>);

  return (<>
    <PageHead title="Categories" sub="The site's category tree. Changes show at once in the mega menu, category bar, home page, search, posting and business forms." />
    {err && <div role="alert" className="mb-5 rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{err}</div>}

    <div className="mb-6"><Box title="Add a category"><form action={addCategory} className="p-6 flex flex-col gap-4">
      <div className="grid sm:grid-cols-[1fr_180px] gap-3">
        <div><label className="lbl" htmlFor="nn">Name</label><input id="nn" name="name" required minLength={2} maxLength={40} placeholder="e.g. Fashion" className="field" /></div>
        <div><label className="lbl" htmlFor="ni">Icon</label><select id="ni" name="icon" className="field">{ICONS.map((i) => <option key={i}>{i}</option>)}</select></div>
      </div>
      <div><label className="lbl" htmlFor="nb">Short description <span className="text-mute font-normal">(shown under its home-page section and in the menu)</span></label><input id="nb" name="blurb" maxLength={140} placeholder="e.g. Clothes, shoes and bags from local shops" className="field" /></div>
      <SpacePick />
      <Rules />
      <Tools />
      <button className="btn btn-dark self-start !min-h-[44px]">Add category</button>
      <p className="text-xs text-mute -mt-1">Add sub-categories below once it is created. A category shows on the site once it has items (the menu and category bar show it straight away).</p>
    </form></Box></div>

    <div className="flex flex-col gap-4">{cats.map((c, i) => (
      <Box key={c.id} title={undefined}>
        <div className={'p-5 flex flex-col gap-4 ' + (c.active ? '' : 'bg-wash')}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-wash border border-line grid place-items-center shrink-0"><Icon name={c.icon} size={20} /></span>
            <div className="min-w-0 flex-1"><div className="font-semibold text-[17px] flex items-center gap-2 flex-wrap">{c.name}
              <Chip t={SPACES.find((s) => s.key === c.space)?.label ?? c.space} k="blue" />{!c.active && <Chip t="Hidden" k="off" />}{c.builtIn && <Chip t="Built-in" k="blue" />}{c.allowListings && <Chip t="Private ads" k="live" />}{c.needsVisit && <Chip t="Visit" k="pending" />}</div>
              <div className="text-xs text-mute mt-0.5">Business tools: {c.tools.length ? BUSINESS_TOOLS.filter((t) => c.tools.includes(t.key)).map((t) => t.label).join(', ') : 'fixed prices only'}</div>
              <div className="text-xs text-mute">/{c.slug} · {topCount(c.slug)} items · {c.subs.length} sub-categories{c.blurb ? ` · ${c.blurb}` : ''}</div></div>
            <div className="flex gap-2 items-center flex-wrap">
              <Move id={c.id} first={i === 0} last={i === cats.length - 1} />
              <form action={toggleCategory}><input type="hidden" name="id" value={c.id} /><button className={btn}>{c.active ? 'Hide' : 'Show'}</button></form>
              {!c.builtIn && <form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`Delete ${c.name} and its sub-categories? Only possible when nothing is listed in it.`} className={btn + ' !text-[#8C1D18]'}>Delete</ConfirmButton></form>}
            </div>
          </div>
          <details><summary className="text-sm font-semibold underline cursor-pointer list-none w-fit">Edit name, icon, tab, rules and business tools</summary>
            <form action={updateCategory} className="mt-4 flex flex-col gap-4 border-t border-line pt-4"><input type="hidden" name="id" value={c.id} />
              <div className="grid sm:grid-cols-[1fr_180px] gap-3"><input name="name" defaultValue={c.name} required aria-label="Name" className="field" />
                <select name="icon" defaultValue={c.icon} aria-label="Icon" className="field">{ICONS.map((x) => <option key={x}>{x}</option>)}</select></div>
              <input name="blurb" defaultValue={c.blurb} maxLength={140} aria-label="Short description" placeholder="Short description" className="field" />
              <SpacePick c={c} />
              <Rules c={c} />
              <Tools c={c} />
              <button className="btn btn-dark self-start !min-h-[40px]">Save</button></form></details>

          <div className="border-t border-line pt-4">
            <div className="text-xs font-semibold text-mute mb-2">SUB-CATEGORIES</div>
            <ul className="flex flex-col divide-y divide-line">{c.subs.map((s, j) => (
              <li key={s.id} className="flex flex-wrap items-center gap-2 py-2">
                <form action={renameSubcategory} className="flex gap-2 flex-1 min-w-[220px]"><input type="hidden" name="id" value={s.id} />
                  <input name="name" defaultValue={s.name} aria-label={`Rename ${s.name}`} className={'field !min-h-[36px] !py-1 !text-sm flex-1 ' + (s.active ? '' : 'line-through text-mute')} /><button className={btn}>Rename</button></form>
                <span className="text-xs text-mute w-16 text-right">{subCount(c.slug, s.name)} items</span>
                <Move id={s.id} first={j === 0} last={j === c.subs.length - 1} />
                <form action={toggleCategory}><input type="hidden" name="id" value={s.id} /><button className={btn}>{s.active ? 'Hide' : 'Show'}</button></form>
                <form action={deleteCategory}><input type="hidden" name="id" value={s.id} /><ConfirmButton message={`Delete ${s.name}?`} className={btn + ' !text-[#8C1D18]'}>Delete</ConfirmButton></form>
              </li>))}</ul>
            <form action={addSubcategory} className="flex gap-2 mt-3"><input type="hidden" name="parentId" value={c.id} />
              <input name="name" required minLength={2} maxLength={40} placeholder={`New sub-category in ${c.name}`} aria-label={`New sub-category in ${c.name}`} className="field !min-h-[40px] !py-1.5 !text-sm flex-1" /><button className={btn + ' !min-h-[40px]'}>Add</button></form>
          </div>
        </div>
      </Box>))}</div>
  </>);
}
