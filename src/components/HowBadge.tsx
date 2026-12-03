import { Icon } from './Icon';
import { howInfo, howLabel } from '@/lib/how';
import type { HowGet } from '@/lib/config';

/** "How you get it" on a card (Book online, Buy with IsokoX Protect, Auction, Order, Contact the seller): the same words as the search filter. */
export function HowBadge({ how, rent, compact }: { how: HowGet; rent?: boolean; compact?: boolean }) {
  const h = howInfo(how);
  return (
    <span className={'inline-flex w-fit max-w-full items-center gap-1 rounded-full bg-surface-muted text-ink-soft font-semibold ' + (compact ? 'mt-1 px-2 py-0.5 text-micro' : 'mt-1.5 px-2.5 py-1 text-xs')}>
      <Icon name={h.icon} size={compact ? 11 : 13} sw={2.2} className="shrink-0 text-primary-deep" /><span className="truncate">{howLabel(how, rent)}</span></span>);
}
