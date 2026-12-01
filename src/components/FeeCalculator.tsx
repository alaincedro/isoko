'use client';
import { useState } from 'react';
import { AUCTION, FOOD, PROTECT, auctionFee, foodFee, protectFee, stayFees } from '@/lib/config';

const num = (v: string) => Number(v.replace(/\D/g, '')) || 0;
const rwf = (n: number) => 'RWF ' + Math.round(n).toLocaleString('en-US');
type Kind = 'auction' | 'stay' | 'food' | 'protect';
const TABS: [Kind, string, string][] = [['auction', 'Auction', 'Final price'], ['stay', 'Stay', 'Nights × price per night'], ['food', 'Food order', 'Food (without delivery)'], ['protect', 'IsokoX Protect', 'Rent, deposit or reservation']];

/** Type a price, see what each side pays and receives. Same formulas as checkout (config.ts). */
export function FeeCalculator() {
  const [kind, setKind] = useState<Kind>('auction');
  const [v, setV] = useState('500,000');
  const [pro, setPro] = useState(false);
  const [hostOnly, setHostOnly] = useState(false);
  const n = num(v);
  const rows: [string, string, boolean?][] = (() => {
    if (!n) return [];
    if (kind === 'auction') { const fee = auctionFee(n, { pro }); return [['Buyer pays', rwf(n)], ['IsokoX fee (seller)', rwf(fee)], ['Seller receives', rwf(n - fee), true], ['Fee as a share', `${((fee / n) * 100).toFixed(1)}%`]]; }
    if (kind === 'stay') { const f = stayFees(n, hostOnly); return [['Guest pays', rwf(f.guestPays)], ['Guest service fee', rwf(f.guestFee)], ['Host fee', rwf(f.hostFee)], ['Host receives', rwf(f.hostGets), true]]; }
    if (kind === 'food') { const fee = foodFee(n); return [['Customer pays', rwf(n) + ' + delivery'], ['IsokoX fee (restaurant)', rwf(fee)], ['Restaurant receives', rwf(n - fee) + ' + delivery', true]]; }
    const fee = protectFee(n); return [['Buyer pays', rwf(n + fee)], ['IsokoX Protect fee (buyer)', rwf(fee)], ['Owner receives at handover', rwf(n), true]];
  })();
  const tab = TABS.find((t) => t[0] === kind)!;
  return (
    <div className="card p-5 md:p-7">
      <div role="tablist" aria-label="What are you pricing?" className="flex flex-wrap gap-2">{TABS.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={kind === k} onClick={() => setKind(k)} className={'rounded-full px-4 min-h-[44px] text-sm font-semibold ' + (kind === k ? 'bg-ink text-white' : 'border border-line hover:border-ink')}>{l}</button>))}</div>
      <div className="grid md:grid-cols-2 gap-6 mt-6 items-start">
        <div className="flex flex-col gap-3">
          <label className="lbl !mb-0" htmlFor="fc-amt">{tab[2]} (RWF)</label>
          <input id="fc-amt" inputMode="numeric" value={v} onChange={(e) => setV(num(e.target.value) ? num(e.target.value).toLocaleString('en-US') : '')} className="field text-lg font-semibold" />
          {kind === 'auction' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={pro} onChange={(e) => setPro(e.target.checked)} className="w-5 h-5 accent-[#222]" />Business Pro store ({AUCTION.proDiscountPct}% off)</label>}
          {kind === 'stay' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hostOnly} onChange={(e) => setHostOnly(e.target.checked)} className="w-5 h-5 accent-[#222]" />Hotel chose host-only fees (guests pay no fee)</label>}
          {kind === 'protect' && n > PROTECT.maxAmount && <p className="text-sm text-[#8C1D18]">Above {rwf(PROTECT.maxAmount)}, IsokoX Protect holds a deposit; the balance is paid at handover.</p>}
          {kind === 'food' && <p className="text-sm text-mute">Only for restaurants that switched on Pay now. WhatsApp orders are free.</p>}
        </div>
        <dl className="rounded-2xl bg-wash p-5 flex flex-col gap-2 text-[15px]" aria-live="polite">
          {rows.length === 0 ? <p className="text-mute">Type an amount.</p> : rows.map(([a, b, strong]) => <div key={a} className={'flex justify-between gap-4 ' + (strong ? 'font-semibold border-t border-line pt-2' : '')}><dt className={strong ? '' : 'text-mute'}>{a}</dt><dd>{b}</dd></div>)}
          {kind === 'food' && n > 0 && <p className="text-xs text-mute">{FOOD.payFeePct}% of the food, at least {rwf(FOOD.payFeeMin)}.</p>}
        </dl>
      </div>
    </div>
  );
}
