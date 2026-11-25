import { randomInt } from 'crypto';
import { CATEGORIES } from './config';
export const rwf = (n?: number | null) => (n == null ? 'Price on request' : 'RWF ' + n.toLocaleString('en-US'));
export const unitLabel = (u: string) => (u === 'month' ? '/ month' : u === 'day' ? '/ day' : '');
export function normPhone(input: string): string | null {
  let p = input.replace(/[\s\-()]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('250')) p = p.slice(3);
  else if (p.startsWith('0')) p = p.slice(1);
  return /^7[2389]\d{7}$/.test(p) ? '+250' + p : null;
}
export const newRef = (category: string) => (CATEGORIES.find((c) => c.key === category)?.prefix ?? 'X') + '-' + randomInt(1000, 99999);
export const newReqRef = () => 'R-' + randomInt(1000, 99999);
export function timeAgo(d: Date) {
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  return Math.floor(s / 86400) + ' d ago';
}
export const parseJson = <T,>(s: string, fallback: T): T => { try { return JSON.parse(s) as T; } catch { return fallback; } };
export const intOrNull = (v: FormDataEntryValue | null) => { const n = parseInt(String(v ?? '').replace(/[^\d]/g, ''), 10); return Number.isFinite(n) ? n : null; };
