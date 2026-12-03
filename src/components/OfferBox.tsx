import { Icon } from './Icon';
import { makeOfferAction } from '@/app/messages/actions';
import { rwf } from '@/lib/util';

/** eBay "Make an offer" / Alibaba "Get a quote": an amount (and quantity for bulk items) sent into the conversation with the seller. */
export function OfferBox({ kind, id, back, price, bulk }: { kind: 'listing' | 'product'; id: string; back: string; price: number | null; bulk?: boolean }) {
  return (
    <details className="rounded-xl border border-line group">
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center justify-between gap-3 px-4 min-h-[52px] font-semibold"><span className="flex items-center gap-2"><Icon name="wallet" size={18} sw={2} />{bulk ? 'Make an offer or get a quote' : 'Make an offer'}</span><span className="text-mute group-open:rotate-45 transition-transform text-xl leading-none">+</span></summary>
      <form action={makeOfferAction} className="px-4 pb-4 flex flex-col gap-3">
        <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} /><input type="hidden" name="back" value={back} />
        <div className={bulk ? 'grid grid-cols-2 gap-2' : ''}>
          <label className="block"><span className="lbl">{bulk ? 'Your price each (RWF)' : 'Your offer (RWF)'}</span><input name="amount" required inputMode="numeric" pattern="[0-9 ,]*" placeholder={price ? String(Math.round(price * 0.9)) : 'Amount'} className="field" /></label>
          {bulk && <label className="block"><span className="lbl">Quantity</span><input name="qty" inputMode="numeric" pattern="[0-9]*" placeholder="e.g. 100" className="field" /></label>}
        </div>
        <button className="btn btn-dark w-full">Send offer</button>
        <p className="text-[13px] text-mute leading-relaxed">{price ? `Asking ${rwf(price)}. ` : ''}The seller can accept, decline or counter in your messages. An accepted offer is the agreed price.</p>
      </form>
    </details>
  );
}
