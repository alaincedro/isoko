import Link from 'next/link';
import { Icon } from './Icon';
import { ListingCard } from './ListingCard';
import { CATEGORIES, DISTRICTS } from '@/lib/config';
import { searchListings, type SearchParams } from '@/lib/listings';
import { getUser } from '@/lib/session';
import { getFavIds } from '@/lib/queries';

const qs = (sp: SearchParams, patch: Partial<SearchParams>) => {
  const m = { ...sp, ...patch, page: undefined, ...(patch.page ? { page: patch.page } : {}) } as Record<string, string | undefined>;
  const p = new URLSearchParams();
  Object.entries(m).forEach(([k, v]) => { if (v) p.set(k, v); });
  const s = p.toString();
  return s ? '?' + s : '';
};

export function SearchPill({ sp, action }: { sp: SearchParams; action: string }) {
  return (
    <form action={action} className="flex items-center rounded-full border border-line shadow-pill p-2 bg-white max-w-full">
      <label className="px-5 py-1.5 border-r border-line flex-1 min-w-[120px]"><span className="block text-xs font-semibold">Looking for</span><input name="q" defaultValue={sp.q} placeholder="House, car, plot…" className="w-full text-sm outline-none placeholder:text-mute" /></label>
      <label className="px-5 py-1.5 hidden sm:block"><span className="block text-xs font-semibold">Where</span>
        <select name="district" defaultValue={sp.district || ''} className="text-sm outline-none bg-white text-mute"><option value="">Any district</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></label>
      <button aria-label="Search" className="w-11 h-11 rounded-full bg-brand flex items-center justify-center shrink-0"><Icon name="search" size={18} stroke="#fff" sw={2.4} /></button>
    </form>
  );
}

export function CategoryBar({ sp, base }: { sp: SearchParams; base: string }) {
  const cats = [{ key: '', label: 'All', icon: 'grid' }, ...CATEGORIES.map((c) => ({ key: c.key as string, label: c.label.split(' &')[0], icon: c.icon }))];
  const modes: [string, string][] = [['', 'All'], ['sale', 'Buy'], ['rent', 'Rent']];
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-5 md:px-10 pt-3 border-b border-[#EBEBEB]">
      <div className="flex gap-8 overflow-x-auto min-w-0 flex-1 basis-[560px]">
        {cats.map((c) => { const on = (sp.category || '') === c.key; return (
          <Link key={c.key} href={base + qs(sp, { category: c.key || undefined })} className={'flex flex-col items-center gap-2 pt-2 pb-3 min-h-[44px] no-underline border-b-2 ' + (on ? 'text-ink border-ink' : 'text-mute border-transparent')}>
            <Icon name={c.icon} size={26} sw={1.6} /><span className="text-xs font-semibold whitespace-nowrap">{c.label}</span></Link>); })}
      </div>
      <div className="flex border border-line rounded-full p-[3px] mb-3">
        {modes.map(([k, l]) => { const on = (sp.mode || '') === k; return (
          <Link key={k} href={base + qs(sp, { mode: k || undefined })} className={'rounded-full px-4 py-2.5 text-sm font-semibold min-h-[40px] flex items-center no-underline ' + (on ? 'bg-ink text-white' : 'text-ink')}>{l}</Link>); })}
      </div>
    </div>
  );
}

export async function Results({ sp, base }: { sp: SearchParams; base: string }) {
  const [res, user] = await Promise.all([searchListings(sp), getUser()]);
  const favs = await getFavIds(user?.id);
  if (!res.total) return (
    <div className="border border-line rounded-2xl p-12 text-center">
      <div className="text-lg font-semibold">Nothing matches yet</div>
      <p className="mt-2 mb-5 text-mute text-[15px]">Tell us what you need and we will search our network of owners.</p>
      <Link href="/request" className="btn btn-primary">Make a request</Link>
    </div>);
  return (
    <>
      <div className="text-sm text-mute mb-4">{res.total} listing{res.total === 1 ? '' : 's'}</div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-6 gap-y-8">{res.items.map((l) => <ListingCard key={l.id} l={l} fav={favs.has(l.id)} />)}</div>
      {res.pages > 1 && (
        <nav className="flex justify-center items-center gap-2 mt-10" aria-label="Pages">
          {Array.from({ length: res.pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={base + qs(sp, { page: String(n) })} aria-current={n === res.page ? 'page' : undefined}
              className={'w-11 h-11 rounded-full flex items-center justify-center font-semibold no-underline ' + (n === res.page ? 'bg-ink text-white' : 'border border-line')}>{n}</Link>))}
        </nav>)}
    </>
  );
}
