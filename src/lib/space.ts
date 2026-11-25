import { cookies } from 'next/headers';
import { DEFAULT_SPACE, SPACES, SPACE_COOKIE, isSpace, type Space } from './config';
import { spaceOf } from './catalog';

/**
 * The active top tab: ?space= wins, then the chosen category's tab, then the visitor's last tab (cookie, set by
 * middleware whenever a URL carries ?space=), then the default. Call after `await loadCatalog()`.
 */
export async function resolveSpace(sp?: { space?: string; category?: string }): Promise<Space> {
  if (isSpace(sp?.space)) return sp.space;
  const fromCat = spaceOf(sp?.category);
  if (fromCat) return fromCat;
  const c = (await cookies()).get(SPACE_COOKIE)?.value;
  return isSpace(c) ? c : DEFAULT_SPACE;
}
export const spaceInfo = (s: Space) => SPACES.find((x) => x.key === s)!;
