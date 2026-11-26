import { randomInt } from 'crypto';
export const rwf = (n?: number | null) => (n == null ? 'Price on request' : 'RWF ' + n.toLocaleString('en-US'));
const UNITS: Record<string, string> = { month: '/ month', day: '/ day', night: '/ night', piece: '/ piece', kg: '/ kg', bag: '/ bag', sqm: '/ m²', plate: '/ plate', service: '' };
export const unitLabel = (u: string) => UNITS[u] ?? '';
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'business';
export const newProductRef = () => 'P-' + randomInt(10000, 999999);
export function normPhone(input: string): string | null {
  let p = input.replace(/[\s\-()]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('250')) p = p.slice(3);
  else if (p.startsWith('0')) p = p.slice(1);
  return /^7[2389]\d{7}$/.test(p) ? '+250' + p : null;
}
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
