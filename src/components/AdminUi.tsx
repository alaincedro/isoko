import { Icon } from './Icon';
export const PageHead = ({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 mb-6"><div><h1 className="text-[28px] font-bold tracking-tight">{title}</h1>{sub && <div className="text-body text-mute mt-1">{sub}</div>}</div>{right}</div>);
export const Box = ({ title, right, children }: { title?: string; right?: React.ReactNode; children: React.ReactNode }) => (
  <div className="bg-surface border border-line rounded-2xl overflow-hidden">{title && <div className="flex justify-between items-center gap-3 px-6 py-5 border-b border-line"><div className="text-lg font-semibold">{title}</div>{right}</div>}{children}</div>);
export const Tile = ({ label, value, note, icon }: { label: string; value: string | number; note?: string; icon: string }) => (
  <div className="bg-surface border border-line rounded-2xl p-4 sm:p-5 min-w-0"><div className="flex justify-between items-start gap-2 text-small sm:text-sm text-mute font-medium leading-snug">{label}<Icon name={icon} size={20} className="shrink-0" /></div><div className="text-heading sm:text-[30px] font-bold tracking-tight mt-2.5 break-words">{typeof value === 'number' ? value.toLocaleString('en-US') : value}</div>{note && <div className="text-small text-mute mt-1">{note}</div>}</div>);
export const Tiles = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3 sm:gap-4 mb-6">{children}</div>;
export const Table = ({ heads, children, min = 640 }: { heads: string[]; children: React.ReactNode; min?: number }) => (
  <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Table, scrolls sideways"><table className="w-full border-collapse" style={{ minWidth: min }}><thead><tr>{heads.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>);
export const Chip = ({ t, k = 'neutral' }: { t: string; k?: string }) => <span className={`chip chip-${k}`}>{t}</span>;
export const SmallBtn = ({ children, dark }: { children: React.ReactNode; dark?: boolean }) => <button className={'rounded-lg px-3 py-2 text-small font-semibold min-h-[36px] border ' + (dark ? 'bg-ink text-white border-ink' : 'border-line bg-surface')}>{children}</button>;
