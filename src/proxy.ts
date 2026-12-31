import { NextResponse, type NextRequest } from 'next/server';
import { returnPath } from '@/lib/returnPath';

const LEGACY_TAB_MAP: Record<string, string> = {
  reading: '/learn/practice?skill=Reading',
  writing: '/learn/practice?skill=Writing',
  speaking: '/learn/practice?skill=Speaking',
  listening: '/learn/practice?skill=Listening',
  arena: '/grammar',
  grammar: '/grammar',
  vocab: '/learn/words',
  exam: '/learn/exams',
  mastery: '/learn/progress',
  books: '/learn/resources',
  library: '/learn/resources',
  plan: '/learn/plan',
  journey: '/learn/plan',
  tutor: '/learn/tutor',
  placement: '/placement',
};

// Only shortcut missing cookies. The server still verifies every session and consent.
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === '/learn' && req.nextUrl.searchParams.has('tab')) {
    const tab = req.nextUrl.searchParams.get('tab') || '';
    const book = req.nextUrl.searchParams.get('book') || '';
    const target = LEGACY_TAB_MAP[tab] || '/learn';
    const dest =
      book && target === '/learn/resources'
        ? '/learn/resources?book=' + encodeURIComponent(book)
        : target;
    if (req.cookies.get('acs_student_session')?.value) {
      const res = NextResponse.redirect(new URL(dest, req.url));
      res.headers.set('Cache-Control', 'private, no-store');
      return res;
    }
    const login = new URL('/login', req.url);
    login.searchParams.set('next', dest);
    const res = NextResponse.redirect(login);
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  }
  if (req.cookies.get('acs_student_session')?.value) return NextResponse.next();
  const url = new URL('/login', req.url);
  const next = returnPath(req.nextUrl.pathname + req.nextUrl.search);
  if (next && next != '/learn') url.searchParams.set('next', next);
  const res = NextResponse.redirect(url);
  res.headers.set('Cache-Control', 'private, no-store');
  return res;
}
export const config = { matcher: ['/learn', '/learn/:path*', '/account'] };
