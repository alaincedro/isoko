import { NextResponse, type NextRequest } from 'next/server';
import { SPACE_COOKIE, isSpace } from '@/lib/config';

/** Remember the visitor's last top tab (Stays / Rent & buy / Shop) so the home page opens on it next time. */
export function middleware(req: NextRequest) {
  const space = req.nextUrl.searchParams.get('space');
  const res = NextResponse.next();
  if (isSpace(space) && req.cookies.get(SPACE_COOKIE)?.value !== space)
    res.cookies.set(SPACE_COOKIE, space, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  return res;
}
export const config = { matcher: ['/', '/search'] };
