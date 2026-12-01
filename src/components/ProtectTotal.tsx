'use client';
import { useState } from 'react';

/** Amount field with a live price breakdown (amount + service fee = total), like a booking summary. */
export function ProtectTotal({ initial, feePct, feeMin, min, max, label, hint }: { initial: number | null; feePct: number; feeMin: number; min: number; max: number; label: string; hint: string }) {
  const [raw, setRaw] = useState(initial ? initial.toLocaleString('en-US') : '');
  const amount = parseInt(raw.replace(/\D/g, ''), 10) || 0;
  const fee = amount ? Math.max(feeMin, Math.round((amount * feePct) / 100)) : 0;
  const f = (n: number) => 'RWF ' + n.toLocaleString('en-US');
  return (
    <div className="flex flex-col gap-4">
      <div><label className="lbl" htmlFor="amt">{label}</label>
        <input id="amt" name="amount" inputMode="numeric" required value={raw} onChange={(e) => { const n = e.target.value.replace(/\D/g, ''); setRaw(n ? Number(n).toLocaleString('en-US') : ''); }} placeholder="0" className="field text-lg font-semibold" />
        <div className="text-xs text-mute mt-1.5">{hint} Between {f(min)} and {f(max)}.</div></div>
      <dl className="rounded-xl border border-line divide-y divide-line text-[15px]" aria-live="polite">
        <div className="flex justify-between px-4 py-3"><dt>Paid to the owner after handover</dt><dd>{f(amount)}</dd></div>
        <div className="flex justify-between px-4 py-3"><dt className="text-mute">IsokoX Protect fee ({feePct}%, min {f(feeMin)})</dt><dd className="text-mute">{f(fee)}</dd></div>
        <div className="flex justify-between px-4 py-3 font-semibold"><dt>You pay now</dt><dd>{f(amount + fee)}</dd></div>
      </dl>
    </div>
  );
}
