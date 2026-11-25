import { and, gt, isNull, lte, or } from 'drizzle-orm';
import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core';

/**
 * Admin-set online window (a paid package's period). An item with a window is public only between onlineFrom and
 * onlineUntil; outside it, it disappears from search, its page and its store by itself. No window = no limit here.
 */
type Win = { onlineFrom: Date | null; onlineUntil: Date | null };
export const windowCond = (from: AnySQLiteColumn, until: AnySQLiteColumn) => {
  const now = new Date();
  return and(or(isNull(from), lte(from, now)), or(isNull(until), gt(until, now)))!;
};
export const inWindow = (x: Win, now = new Date()) => (!x.onlineFrom || x.onlineFrom <= now) && (!x.onlineUntil || x.onlineUntil > now);
export function windowState(x: Win, now = new Date()): 'none' | 'scheduled' | 'online' | 'ended' {
  if (!x.onlineFrom && !x.onlineUntil) return 'none';
  if (x.onlineFrom && x.onlineFrom > now) return 'scheduled';
  if (x.onlineUntil && x.onlineUntil <= now) return 'ended';
  return 'online';
}
