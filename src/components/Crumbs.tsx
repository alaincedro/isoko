import Link from 'next/link';
import { Icon } from './Icon';
import { SPACES, type Space } from '@/lib/config';

/** "Rent & buy › Homes › …": where an item sits on IsokoX, each step a link back to browsing. Replaces a bare "Back". */
export function Crumbs({ space, items }: { space?: Space; items: [string, string | null][] }) {
  const tab = SPACES.find((s) => s.key === space);
  const all: [string, string | null][] = [...(tab ? [[tab.label, `/search?space=${tab.key}`] as [string, string]] : []), ...items];
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-mute min-h-[44px]">
      {all.map(([label, href], i) => (
        <span key={label + i} className="flex items-center gap-1.5">
          {i > 0 && <Icon name="chevR" size={12} sw={2.4} />}
          {href ? <Link href={href} className={'no-underline hover:underline ' + (i === all.length - 1 ? 'text-ink font-medium' : '')}>{label}</Link> : <span className="text-ink font-medium">{label}</span>}
        </span>))}
    </nav>
  );
}

/** Phones only: price and the two ways to reach the seller, always in reach (Jiji / Airbnb pattern). */
export function ContactBar({ price, unit, call, whatsapp, callLabel = 'Call' }: { price: string; unit?: string; call: string; whatsapp: string; callLabel?: string }) {
  return (<>
    <div className="h-20 md:hidden" />
    <div className="md:hidden action-bar fixed inset-x-0 bottom-0 z-30 bg-white border-t border-line px-4 py-3 flex items-center justify-between gap-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="min-w-0"><div className="font-semibold truncate">{price}</div>{unit && <div className="text-sm text-mute">{unit}</div>}</div>
      <div className="flex gap-2 shrink-0">
        <a href={whatsapp} aria-label="Message on WhatsApp" className="btn btn-outline !min-h-[48px] !w-12 !px-0"><Icon name="chat" size={20} sw={2} /></a>
        <a href={call} className="btn btn-primary !min-h-[48px] !px-5"><Icon name="phone" size={18} stroke="#fff" sw={2} />{callLabel}</a>
      </div>
    </div>
  </>);
}
