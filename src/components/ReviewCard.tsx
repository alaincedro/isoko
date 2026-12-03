import { Star } from './Stars';
import { replyToReview } from '@/app/bookings/actions';
import type { Review } from '@/db/schema';

const firstName = (a: { name: string | null; username: string }) => (a.name ? a.name.split(/\s+/)[0] : '@' + a.username);
const month = (d: Date | null) => (d ? d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Africa/Kigali' }) : '');

/** One published review, Airbnb-style: avatar initial, first name, month, stars, text, and the reply if any. */
export function ReviewCard({ r, author, replyAs, back, replyLabel = 'Response from the host' }: {
  r: Review; author: { name: string | null; username: string }; replyAs?: string; back?: string; replyLabel?: string;
}) {
  const name = firstName(author);
  return (
    <article className="flex flex-col gap-2.5 min-w-0">
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-full bg-ink text-white grid place-items-center font-semibold shrink-0" aria-hidden>{name.replace('@', '')[0]?.toUpperCase()}</span>
        <div><div className="font-semibold">{name}</div><div className="text-sm text-mute">{month(r.publishedAt ?? r.createdAt)}</div></div>
      </div>
      <div role="img" className="flex items-center gap-0.5" aria-label={`Rated ${r.rating} out of 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={11} className={i < r.rating ? 'text-ink' : 'text-line-strong'} />)}</div>
      <p className="text-body leading-relaxed whitespace-pre-line">{r.comment}</p>
      {r.response && <div className="ml-4 pl-4 border-l-2 border-line text-body"><div className="text-sm font-semibold">{replyLabel}</div><p className="text-ink-soft leading-relaxed mt-0.5 whitespace-pre-line">{r.response}</p></div>}
      {replyAs === r.subjectId && !r.response && r.status === 'PUBLISHED' && (
        <details className="ml-4"><summary className="text-sm font-semibold underline cursor-pointer list-none min-h-[44px] flex items-center">Reply publicly</summary>
          <form action={replyToReview} className="flex flex-col gap-2 mt-1"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back ?? ''} />
            <textarea name="response" rows={3} maxLength={500} required minLength={2} className="field !text-sm" placeholder="Thank the guest, or explain calmly. You can reply once." />
            <button className="btn btn-soft self-start !min-h-[40px]">Post reply</button></form></details>)}
    </article>
  );
}
