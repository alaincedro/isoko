import { FOOD } from './config';
import { parseJson } from './util';

/**
 * Restaurants (businesses whose category has the "menu" tool): opening hours, pickup, delivery. Orders are sent to the
 * restaurant's WhatsApp (/api/order/[slug]); IsokoX doesn't run riders or take payment for food.
 */
export type FoodSettings = {
  opens: string; closes: string; closedDays: number[]; // HH:MM Kigali time; closes <= opens means past midnight
  pickup: boolean; delivery: boolean; districts: string[]; fee: number | null; mins: number | null; minOrder: number | null;
  payNow?: boolean; payoutPhone?: string; // accept Mobile Money on IsokoX, paid out to this number (else the business phone)
};
export const DEFAULT_FOOD: FoodSettings = { opens: FOOD.defaultOpens, closes: FOOD.defaultCloses, closedDays: [], pickup: true, delivery: false, districts: [], fee: null, mins: null, minOrder: null };
export const foodOf = (b: { food: string }): FoodSettings => ({ ...DEFAULT_FOOD, ...parseJson<Partial<FoodSettings>>(b.food, {}) });

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const kigali = (now: Date) => { const d = new Date(now.getTime() + FOOD.tz * 3.6e6); return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };

export type OpenState = { open: boolean; label: string; short: string };
/** "Open · closes 22:00", "Closed · opens 08:00", "Closed · opens Mon 08:00". */
export function openState(f: FoodSettings, now = new Date()): OpenState {
  const { day, min } = kigali(now), o = toMin(f.opens), c = toMin(f.closes), overnight = c <= o;
  const openOn = (d: number) => !f.closedDays.includes(d);
  const open = overnight ? (min >= o && openOn(day)) || (min < c && openOn((day + 6) % 7)) : min >= o && min < c && openOn(day);
  if (open) return { open, label: `Open · closes ${f.closes}`, short: 'Open now' };
  if (openOn(day) && min < o) return { open, label: `Closed · opens ${f.opens}`, short: 'Closed' };
  for (let i = 1; i <= 7; i++) { const d = (day + i) % 7; if (openOn(d)) return { open, label: `Closed · opens ${i === 1 ? 'tomorrow' : FOOD.days[d]} ${f.opens}`, short: 'Closed' }; }
  return { open, label: 'Closed', short: 'Closed' };
}
/** Delivers to this district (any district when none is given). */
export const deliversTo = (f: FoodSettings, district?: string | null) => f.delivery && (!district || f.districts.includes(district));
export const hoursLabel = (f: FoodSettings) => `${f.closedDays.length ? `${FOOD.days.filter((_, i) => !f.closedDays.includes(i)).join(', ')}` : 'Every day'}, ${f.opens} to ${f.closes}`;
