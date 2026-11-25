import { parseJson } from './util';

const YEAR = /\b(19[5-9]\d|20\d{2})\b/;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const VEHICLE_PRODUCT_CATS = ['Cars', 'Motorcycles', 'Car hire'];

/**
 * Vehicle display name: "Brand Model Year", e.g. "Toyota RAV4 2016".
 * Uses the structured fields when present and fills gaps from the title (older ads typed
 * "Make and model" in one box, or only wrote it in the title).
 */
export function vehicleName({ brand, model, year, title }: { brand?: string | null; model?: string | null; year?: string | null; title: string }) {
  let b = (brand ?? '').trim(), m = (model ?? '').trim();
  if (b.includes(' ') && !m) { const [first, ...rest] = b.split(/\s+/); b = first; m = rest.join(' '); }
  const head = title.split(/,| with | for | - |\(/i)[0];
  if (!b) b = head.trim().split(/\s+/)[0] ?? '';
  if (!m) m = head.replace(new RegExp(`\\b${esc(b)}\\b`, 'ig'), '').replace(YEAR, '').replace(/\b(hire|rental|for rent|for sale)\b/ig, '').replace(/\s+/g, ' ').trim();
  const y = (year ?? '').match(YEAR)?.[0] ?? title.match(YEAR)?.[0] ?? '';
  return [b, m, y].filter(Boolean).join(' ') || title;
}

export const listingVehicleName = (l: { title: string; attrs: string }) => {
  const a = parseJson<Record<string, string>>(l.attrs, {});
  return vehicleName({ brand: a.make, model: a.model, year: a.year, title: l.title });
};

export const isVehicleProduct = (p: { sector: string; category: string }) => p.sector === 'vehicle' && VEHICLE_PRODUCT_CATS.includes(p.category);
export const productVehicleName = (p: { title: string; brand: string | null; specs: string }) => {
  const s = parseJson<[string, string][]>(p.specs, []);
  const get = (k: string) => s.find(([key]) => key.toLowerCase() === k)?.[1];
  return vehicleName({ brand: p.brand, model: get('model'), year: get('year'), title: p.title });
};
