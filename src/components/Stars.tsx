import { Fragment } from 'react';
const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';

/** Star rating input: five radio buttons styled as stars. */
export function StarInput({ name, label, size = 32, required = false, defaultValue }: { name: string; label: string; size?: number; required?: boolean; defaultValue?: number }) {
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="stars">{[5, 4, 3, 2, 1].map((n) => (
        <Fragment key={n}>
          <input type="radio" id={`${name}-${n}`} name={name} value={n} required={required} defaultChecked={defaultValue === n} />
          <label htmlFor={`${name}-${n}`} title={`${n} star${n === 1 ? '' : 's'}`}><svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={STAR} /></svg><span className="sr-only">{n} star{n === 1 ? '' : 's'}</span></label>
        </Fragment>))}</div>
    </fieldset>);
}

/** Small filled star for ratings shown as text ("★ 4.86"). */
export function Star({ size = 12, className = '' }: { size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden className={'inline-block shrink-0 ' + className}><path d={STAR} /></svg>;
}
