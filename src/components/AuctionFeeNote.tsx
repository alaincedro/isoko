'use client';
import { useEffect, useState } from 'react';
import { AUCTION, auctionFee, auctionFeeText } from '@/lib/config';

const num = (v?: string | null) => Number((v ?? '').replace(/\D/g, '')) || 0;
const rwf = (n: number) => 'RWF ' + n.toLocaleString('en-US');

/**
 * What the seller keeps, shown while they type (eBay shows the fee before you list). Based on the reserve when set,
 * else the starting bid: the least the item can sell for. Pass `start`/`reserve` from a controlled form, or `ids` of
 * plain inputs to read (server-rendered product form).
 */
export function AuctionFeeNote({ start, reserve, ids, pro = false, freeUntil = null }: { start?: string; reserve?: string; ids?: { start: string; reserve: string }; pro?: boolean; freeUntil?: string | null }) {
  const [v, setV] = useState({ start: start ?? '', reserve: reserve ?? '' });
  useEffect(() => { if (!ids) setV({ start: start ?? '', reserve: reserve ?? '' }); }, [start, reserve, ids]);
  useEffect(() => {
    if (!ids) return;
    const read = () => setV({ start: (document.getElementById(ids.start) as HTMLInputElement | null)?.value ?? '', reserve: (document.getElementById(ids.reserve) as HTMLInputElement | null)?.value ?? '' });
    read(); document.addEventListener('input', read); return () => document.removeEventListener('input', read);
  }, [ids]);
  const free = !!freeUntil;
  const at = Math.max(num(v.start), num(v.reserve));
  const fee = auctionFee(at, { pro, free });
  const until = freeUntil ? new Date(freeUntil + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return (
    <div className="sm:col-span-2 rounded-xl bg-surface-muted px-4 py-3 text-sm leading-relaxed" aria-live="polite">
      {free && <div className="font-semibold text-success">Launch offer: no auction fee on auctions started before {until}.</div>}
      {at > 0 && <div><b>If it sells for {rwf(at)}</b>, {free ? 'you keep all of it.' : <>the IsokoX fee is {rwf(fee)} and you receive <b>{rwf(at - fee)}</b>.</>}</div>}
      <div className="text-mute mt-0.5">Free to list. You pay only when it sells and the buyer pays: {auctionFeeText()}{pro ? `, ${AUCTION.proDiscountPct}% off for Business Pro` : ''}. Buyers pay no fee. <a href="/pricing#sellers" className="underline" target="_blank" rel="noopener">See all fees</a></div>
    </div>
  );
}
