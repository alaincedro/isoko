import { Icon } from './Icon';
import { replyLabel, sellerStats } from '@/lib/offers';

/** "On IsokoX since 2025 · Replies within 2 h · 96% response rate" (Alibaba supplier card). */
export async function SellerStats({ userId, className = '' }: { userId: string; className?: string }) {
  const s = await sellerStats(userId);
  const bits = [s.since && `On IsokoX since ${s.since.getFullYear()}`, s.replyMs != null && `Replies ${replyLabel(s.replyMs)}`, s.rate != null && `${s.rate}% response rate`].filter(Boolean);
  if (!bits.length) return null;
  return <div className={'flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-mute ' + className}><Icon name="clock" size={14} />{bits.join(' · ')}</div>;
}
