import { CANCEL_POLICIES, DEFAULT_CANCEL_POLICY } from '@/lib/config';

/** Cancellation policy choice for a stay (Flexible / Moderate / Strict), as radio cards. */
export function PolicyPick({ value, name = 'cancelPolicy' }: { value?: string | null; name?: string }) {
  const cur = value && value in CANCEL_POLICIES ? value : DEFAULT_CANCEL_POLICY;
  return (
    <fieldset><legend className="lbl">Cancellation policy</legend>
      <div className="grid gap-2">{Object.entries(CANCEL_POLICIES).map(([k, p]) => (
        <label key={k} className="flex items-start gap-3 rounded-xl border border-line p-3.5 cursor-pointer has-[:checked]:border-ink has-[:checked]:border-2">
          <input type="radio" name={name} value={k} defaultChecked={cur === k} className="mt-1 w-5 h-5 accent-[#222] shrink-0" />
          <span><span className="block font-semibold text-[15px]">{p.label}</span><span className="block text-sm text-mute">{p.summary}</span></span></label>))}</div>
    </fieldset>);
}
