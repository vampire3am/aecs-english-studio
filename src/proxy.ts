import { NextResponse, type NextRequest } from 'next/server';
import { returnPath } from '@/lib/returnPath';
// Only shortcut missing cookies. The server still verifies every session and consent.
export function proxy(req: NextRequest) {
  if (req.cookies.get('acs_student_session')?.value) return NextResponse.next();
  const url = new URL('/login', req.url);
  const next = returnPath(req.nextUrl.pathname + req.nextUrl.search);
  if (next && next != '/learn') url.searchParams.set('next', next);
  const res = NextResponse.redirect(url);
  res.headers.set('Cache-Control', 'private, no-store');
  return res;
}
export const config = { matcher: ['/learn/:path*', '/account'] };
