import { cookies } from 'next/headers';
import { DEFAULT_SPACE, SPACES, SPACE_COOKIE, destBy, isSpace, type Space } from './config';
import { spaceOf } from './catalog';

/**
 * Words that mean "somewhere to sleep" (English, French, Kinyarwanda). A search containing one, or any dates or guests,
 * goes to Stays; everything else goes to Market. "house" and "apartment" are not here: people buy and rent those by the
 * month too, so they stay in Market unless the search also says "by the night", "hotel", dates…
 */
const STAY_WORDS = ['stay', 'stays', 'hotel', 'hotels', 'guesthouse', 'guesthouses', 'guest house', 'lodge', 'lodges', 'motel', 'hostel', 'resort', 'airbnb', 'bnb',
  'b&b', 'bed and breakfast', 'per night', 'a night', 'by the night', 'nightly', 'overnight', 'weekend', 'getaway', 'holiday', 'vacation', 'honeymoon', 'staycation',
  'room for the night', 'hôtel', 'auberge', 'nuitée', 'icumbi', 'amacumbi', 'kurara', 'hoteli'];
const norm = (s: string) => ' ' + s.toLowerCase().replace(/[^a-z0-9&ôé]+/g, ' ').trim() + ' ';
export const hasStayWords = (q?: string) => { if (!q?.trim()) return false; const t = norm(q); return STAY_WORDS.some((w) => t.includes(' ' + w + ' ')); };

type DoorHints = { space?: string; category?: string; q?: string; checkin?: string; checkout?: string; guests?: string; dest?: string };
/**
 * Which door a search belongs to: ?space= wins, then the category's door, then intent (dates, guests, a destination
 * or stay words → Stays), else Market. Sync; call after `await loadCatalog()`.
 */
export function doorOf(sp: DoorHints = {}): Space {
  if (isSpace(sp.space)) return sp.space;
  const fromCat = spaceOf(sp.category);
  if (fromCat) return fromCat;
  if (sp.checkin || sp.checkout || sp.guests || destBy(sp.dest) || hasStayWords(sp.q)) return 'stays';
  return DEFAULT_SPACE;
}
/** Kept for callers that pass search params: the door for these params (no longer reads the cookie). */
export async function resolveSpace(sp?: DoorHints): Promise<Space> { return doorOf(sp); }
/** The visitor's last door (cookie set by middleware on /market, /stays and any ?space=), if any. */
export async function lastDoor(): Promise<Space | undefined> { const c = (await cookies()).get(SPACE_COOKIE)?.value; return isSpace(c) ? c : undefined; }
export const spaceInfo = (s: Space) => SPACES.find((x) => x.key === s)!;
export const otherDoor = (s: Space): Space => (s === 'stays' ? 'market' : 'stays');
