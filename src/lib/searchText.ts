import { DISTRICTS } from './config';

/**
 * Text matching for search (no external service). Built for how people in Rwanda type:
 *  - word by word, any order: "toyota kicukiro", "house 3 bedrooms" (every meaningful word must match somewhere);
 *  - forgiving: plurals and simple endings ("phones" → phone), hyphens and accents, typos ("samsng", "toyta");
 *  - English, Kinyarwanda and French everyday words ("inzu" → house, "imodoka" → car, "frigo" → fridge);
 *  - prices typed in the box: "under 500k", "below 2m", "max 300,000" become a price ceiling.
 * Fields carry weights, so a match in the title outranks one in the description ("Best match").
 * At larger scale, swap the matching for SQLite FTS5 or a search service behind the same `parseQuery` / `scoreDoc`.
 */

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[″"]/g, ' inch ').replace(/[^a-z0-9]+/g, ' ').trim();
/** Light English stemming: phones → phone, boxes → box, batteries → battery, bedrooms → bedroom. */
const stem = (w: string) => (w.length <= 3 || /\d/.test(w) ? w : w.endsWith('ies') ? w.slice(0, -3) + 'y' : /(sses|xes|ches|shes)$/.test(w) ? w.slice(0, -2) : w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

const STOP = new Set(['a', 'an', 'the', 'in', 'at', 'on', 'of', 'for', 'to', 'with', 'and', 'or', 'near', 'from', 'my', 'i', 'want', 'need', 'looking', 'buy', 'sale', 'sell', 'selling', 'cheap', 'good', 'new', 'used',
  'mu', 'ku', 'kuri', 'na', 'cyangwa', 'nshaka', 'ndashaka', 'gura', 'kugura', 'kodesha', 'gukodesha', 'rent', 'renting', 'hire', 'le', 'la', 'les', 'de', 'du', 'des', 'un', 'une', 'a']);

/** Groups of words that mean the same thing. Every word in a group finds the others. Keep entries normalised and singular. */
const GROUPS: string[][] = [
  ['house', 'home', 'inzu', 'maison', 'villa', 'residence', 'bungalow'],
  ['apartment', 'flat', 'appartement', 'studio', 'condo'],
  ['room', 'icyumba', 'chambre', 'bedroom'],
  ['land', 'plot', 'ubutaka', 'isambu', 'ikibanza', 'terrain', 'parcelle'],
  ['farm', 'umurima', 'farmland'],
  ['car', 'vehicle', 'imodoka', 'voiture', 'auto', 'suv', 'jeep'],
  ['motorbike', 'motorcycle', 'moto', 'ipikipiki', 'bike'],
  ['truck', 'lorry', 'ikamyo', 'camion', 'pickup'],
  ['phone', 'smartphone', 'telefone', 'terefone', 'mobile', 'telephone', 'iphone', 'android'],
  ['laptop', 'notebook', 'computer', 'mudasobwa', 'ordinateur', 'pc', 'macbook'],
  ['tv', 'television', 'televiziyo', 'tele', 'screen'],
  ['fridge', 'refrigerator', 'frigo', 'firigo'],
  ['sofa', 'couch', 'settee', 'intebe'],
  ['chair', 'intebe', 'chaise', 'seat'],
  ['table', 'ameza', 'desk'],
  ['bed', 'uburiri', 'lit', 'mattress', 'matela'],
  ['cement', 'sima', 'ciment'],
  ['iron', 'sheet', 'amabati', 'roofing', 'mabati'],
  ['paint', 'irangi', 'peinture'],
  ['hotel', 'guesthouse', 'lodge', 'motel', 'hoteli', 'stay', 'airbnb'],
  ['office', 'biro', 'bureau', 'commercial', 'shop', 'iduka'],
  ['food', 'ibiryo', 'meal', 'restaurant', 'resto', 'lunch', 'dinner', 'breakfast'],
  ['drink', 'ibinyobwa', 'juice', 'soda', 'water', 'amazi'],
  ['charger', 'chargeur'],
  ['repair', 'fix', 'gukora', 'kukora', 'service', 'replacement'],
];
const SYN = new Map<string, Set<string>>();
for (const g of GROUPS) for (const w of g) { const s = SYN.get(w) ?? new Set<string>(); g.forEach((x) => s.add(x)); SYN.set(w, s); }

const DISTRICT_WORDS = new Map(DISTRICTS.map((d) => [norm(d), d]));

/** Damerau-Levenshtein distance, stopping early once it exceeds `max`. */
function dist(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}
/** Typos allowed: none for short words and numbers, 1 from 4 letters, 2 from 8. */
const allowed = (w: string) => (/\d/.test(w) || w.length < 4 ? 0 : w.length < 8 ? 1 : 2);

export type ParsedQuery = { terms: { raw: string; alts: string[] }[]; max?: number; district?: string; modeHint?: 'rent' | 'sale'; text: string };

/** "toyota under 15m kicukiro" → terms [toyota], max 15,000,000, district Kicukiro. */
export function parseQuery(q: string): ParsedQuery {
  let s = ' ' + norm(q.replace(/(\d),(\d{3})/g, '$1$2')) + ' ';
  let max: number | undefined;
  s = s.replace(/ (?:under|below|less than|max|maximum|up to|munsi ya|budget) (\d+(?:\.\d+)?) ?(k|m|million|thousand)? /, (_, n: string, u?: string) => {
    max = Math.round(Number(n) * (u === 'k' || u === 'thousand' ? 1e3 : u === 'm' || u === 'million' ? 1e6 : 1)); return ' ';
  });
  let district: string | undefined;
  const words = s.split(' ').filter(Boolean);
  // "to rent", "gukodesha", "for sale": not words to match, but a hint that ranks the matching mode first.
  const modeHint = words.some((w) => ['rent', 'renting', 'kodesha', 'gukodesha', 'hire', 'louer', 'location'].includes(w)) ? 'rent' as const : words.some((w) => ['buy', 'sale', 'gura', 'kugura', 'acheter', 'vendre'].includes(w)) ? 'sale' as const : undefined;
  const terms: ParsedQuery['terms'] = [];
  for (const w of words) {
    if (DISTRICT_WORDS.has(w)) { district = DISTRICT_WORDS.get(w); continue; }
    if (STOP.has(w) || w === 'rwf' || w === 'frw') continue;
    const st = stem(w);
    const alts = new Set([st, w, ...(SYN.get(st) ?? []), ...(SYN.get(w) ?? [])]);
    terms.push({ raw: w, alts: [...alts] });
  }
  return { terms, max, district, modeHint, text: norm(q) };
}

export type Doc = { fields: [string | null | undefined, number][] }; // [text, weight]
type Indexed = { words: { w: string; weight: number }[] };
export const indexDoc = (d: Doc): Indexed => ({ words: d.fields.flatMap(([t, weight]) => (t ? norm(t).split(' ').filter(Boolean).flatMap((w) => [{ w, weight }, ...(stem(w) !== w ? [{ w: stem(w), weight }] : [])]) : [])) });

/**
 * Score a document: every term must match (exact, synonym, prefix or typo), else 0. A term counts its best field weight;
 * exact beats synonym beats prefix beats typo. `fuzzy` collects corrections ("samsng" → "samsung") for "Showing results for".
 */
export function scoreDoc(ix: Indexed, pq: ParsedQuery, fuzzy?: Map<string, string>, mode: 'all' | 'any' = 'all') {
  if (!pq.terms.length) return 1;
  let total = 0, matched = 0;
  for (const t of pq.terms) {
    let best = 0, fix: string | undefined;
    for (const { w, weight } of ix.words) {
      let q = 0;
      if (w === t.alts[0] || w === t.raw) q = 1;
      else if (t.alts.includes(w)) q = 0.8;
      else if (t.raw.length >= 3 && w.startsWith(t.raw)) q = 0.7;
      else { const a = allowed(t.raw); if (a && w.length >= 4 && dist(t.raw, w, a) <= a) { q = 0.5; } }
      if (q * weight > best) { best = q * weight; fix = q === 0.5 ? w : undefined; }
    }
    if (best > 0) { matched++; total += best; if (fix && fuzzy) fuzzy.set(t.raw, fix); }
    else if (mode === 'all') return 0;
  }
  return mode === 'any' ? (matched ? total * (matched / pq.terms.length) : 0) : total;
}

/** The typed words minus what became a filter, for the "In Kicukiro ×" / "Under RWF 500,000 ×" chips. */
export function stripUnderstood(q: string, what: 'district' | 'max') {
  const out = what === 'max'
    ? q.replace(/\b(?:under|below|less than|max|maximum|up to|munsi ya|budget)\s*(?:rwf|frw)?\s*\d[\d,.]*\s*(?:k|m|million|thousand)?\b/i, ' ')
    : q.split(/\s+/).filter((w) => !DISTRICT_WORDS.has(norm(w))).join(' ');
  return out.replace(/\s+/g, ' ').trim();
}
