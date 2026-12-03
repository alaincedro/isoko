import { NextResponse, type NextRequest } from 'next/server';
import { OLD_SPACES, SPACE_COOKIE, isSpace } from '@/lib/config';

/**
 * 1. Demo gate: when DEMO_PASSWORD is set (e.g. isokox.crt.rw), the whole site asks for one shared password (HTTP Basic,
 *    any username). The payment webhook and the cron stay open; they check their own secrets.
 * 2. Old tab links (?space=rentbuy or ?space=shop, before the two doors) are redirected to ?space=market, so no link breaks.
 * 3. Remember the visitor's last door (Market / Stays): visiting /market, /stays or any ?space= link sets it for a year.
 */
const OPEN = ['/api/payments/webhook', '/api/payments/urubutopay/', '/api/cron/', '/api/health'];
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
function gated(req: NextRequest) {
  const pass = process.env.DEMO_PASSWORD;
  if (!pass || OPEN.some((p) => req.nextUrl.pathname.startsWith(p))) return false;
  const h = req.headers.get('authorization') || '';
  if (h.startsWith('Basic ')) { try { const [, pw = ''] = atob(h.slice(6)).split(/:(.*)/s); if (same(pw, pass)) return false; } catch { /* malformed header */ } }
  return true;
}

export function middleware(req: NextRequest) {
  if (gated(req)) return new NextResponse('IsokoX demo: enter the demo password (any username).', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="IsokoX demo", charset="UTF-8"' } });
  const raw = req.nextUrl.searchParams.get('space');
  if (raw && OLD_SPACES.includes(raw)) { const to = req.nextUrl.clone(); to.searchParams.set('space', 'market'); return NextResponse.redirect(to, 308); }
  const path = req.nextUrl.pathname;
  const space = path === '/market' ? 'market' : path === '/stays' ? 'stays' : raw;
  const res = NextResponse.next();
  if (isSpace(space) && req.cookies.get(SPACE_COOKIE)?.value !== space)
    res.cookies.set(SPACE_COOKIE, space, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  // Anonymous visitor id for "also viewed" (no personal data; a random id).
  if (!req.cookies.get('isoko_vid')) res.cookies.set('isoko_vid', crypto.randomUUID(), { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', httpOnly: true });
  if (process.env.DEMO_PASSWORD) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}
// Everything except Next's static files (the gate must cover pages, server actions, images and APIs).
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
