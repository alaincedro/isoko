'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { placeBidAction, type BidState } from '@/app/auctions/actions';

const fmt = (n: number) => 'RWF ' + n.toLocaleString('en-US');
const num = (s: string) => parseInt(s.replace(/[^\d]/g, ''), 10) || 0;

/**
 * eBay-style bid box: quick bids, "Your max bid", then a review step before the bid counts.
 * IsokoX bids for you one increment at a time, up to your maximum (proxy bidding).
 */
export function BidBox({ auctionId, back, minNext, quick, leaderMax }: { auctionId: string; back: string; minNext: number; quick: number[]; leaderMax: number | null }) {
  const [state, action, pending] = useActionState<BidState, FormData>(placeBidAction, {});
  const [value, setValue] = useState('');
  const [review, setReview] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const floor = leaderMax != null ? leaderMax + 1 : minNext;
  useEffect(() => { if (state.at) { setReview(null); setValue(''); router.refresh(); } }, [state.at, router]);
  const ask = (n: number) => { setErr(''); if (n < floor) { setErr(leaderMax != null ? `To raise your maximum, enter more than ${fmt(leaderMax)}.` : `Enter ${fmt(minNext)} or more.`); input.current?.focus(); return; } setReview(n); };
  // A winning bid is confirmed by the panel's "You're the highest bidder" banner after the refresh; show only problems here.
  const msg = state.message && !(state.ok && state.leading) && <div role="status" aria-live="polite" className={'rounded-xl px-4 py-3 text-sm ' + (state.ok && state.leading ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger')}>{state.message}</div>;

  if (review != null) return (
    <form action={action} className="flex flex-col gap-3 rounded-2xl border-2 border-ink p-4">
      <input type="hidden" name="auctionId" value={auctionId} /><input type="hidden" name="back" value={back} /><input type="hidden" name="max" value={review} />
      <div className="text-sm text-mute">Review your bid</div>
      <div className="text-heading font-semibold">Max bid {fmt(review)}</div>
      <p className="text-sm text-ink-soft leading-relaxed">IsokoX bids for you only as much as needed to keep you in the lead, up to this amount. Other bidders never see your maximum. If you win, you agree to buy and pay within the time shown.</p>
      <button disabled={pending} className="btn btn-primary w-full">{pending ? 'Placing bid…' : 'Confirm bid'}</button>
      <button type="button" onClick={() => setReview(null)} className="text-sm font-semibold underline min-h-[44px]">Change amount</button>
    </form>);

  return (
    <div className="flex flex-col gap-3">
      {msg}
      {leaderMax == null && <div className="grid grid-cols-3 gap-2">{quick.map((q) => (
        <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border border-ink min-h-[44px] px-2 text-small font-semibold hover:bg-surface-muted">Bid {q >= 1e6 ? `${+(q / 1e6).toFixed(2)}M` : q >= 1e4 ? `${+(q / 1e3).toFixed(1)}K` : q.toLocaleString('en-US')}</button>))}</div>}
      <form onSubmit={(e) => { e.preventDefault(); ask(num(value)); }} className="flex flex-col gap-2">
        <label htmlFor={`max-${auctionId}`} className="text-sm font-semibold">{leaderMax != null ? 'Raise your maximum bid' : 'Your max bid'}</label>
        <div className="flex gap-2">
          <div className="flex-1 flex items-center border border-line-strong rounded-xl px-3 focus-within:border-ink focus-within:border-2"><span className="text-mute text-sm mr-1.5">RWF</span>
            <input ref={input} id={`max-${auctionId}`} inputMode="numeric" autoComplete="off" value={value} onChange={(e) => { const n = num(e.target.value); setValue(n ? n.toLocaleString('en-US') : ''); }} className="w-full min-h-[48px] outline-none text-base bg-transparent" placeholder={floor.toLocaleString('en-US')} aria-describedby={`hint-${auctionId}`} /></div>
          <button className="btn btn-dark !px-5 shrink-0">{leaderMax != null ? 'Raise' : 'Place bid'}</button>
        </div>
        <div id={`hint-${auctionId}`} className={'text-xs ' + (err ? 'text-danger' : 'text-mute')}>{err || (leaderMax != null ? `Your current maximum is ${fmt(leaderMax)}.` : `Enter ${fmt(minNext)} or more.`)}</div>
      </form>
    </div>
  );
}
