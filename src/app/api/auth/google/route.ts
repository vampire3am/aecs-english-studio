import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getStudentSession } from '@/lib/auth';
import {
  OAUTH_COOKIE,
  cookieOptions,
  getGoogleSecretKey,
  sealToken,
} from '@/lib/googleAuth';
import { resolveAppUrl } from '@/lib/mail';
import { returnPath } from '@/lib/returnPath';

export { OAUTH_COOKIE };

export async function GET(req: Request) {
  const reqUrl = new URL(req.url);
  const appUrl = resolveAppUrl(req) || reqUrl.origin;
  const loginFallback = new URL('/login', appUrl);

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const key = getGoogleSecretKey();

  if (!clientId || !clientSecret || !key) {
    loginFallback.searchParams.set('googleError', 'setup');
    return NextResponse.redirect(loginFallback);
  }

  const purpose = reqUrl.searchParams.get('purpose') === 'delete' ? 'delete' : 'login';
  let intendedStudentId: number | undefined;
  if (purpose === 'delete') {
    const session = await getStudentSession();
    if (!session) return NextResponse.redirect(new URL('/login?next=%2Faccount', appUrl));
    intendedStudentId = session.studentId;
  }

  const next = returnPath(reqUrl.searchParams.get('next'));
  const tab = reqUrl.searchParams.get('tab');
  const state = crypto.randomBytes(24).toString('hex');
  const nonce = crypto.randomBytes(24).toString('hex');

  const sealed = await sealToken(
    {
      state,
      nonce,
      purpose,
      ...(intendedStudentId ? { intendedStudentId } : {}),
      ...(next ? { next } : {}),
      ...(tab && /^[a-z]{2,20}$/.test(tab) ? { tab } : {}),
    },
    '10m',
  );
  if (!sealed) {
    loginFallback.searchParams.set('googleError', 'setup');
    return NextResponse.redirect(loginFallback);
  }

  const redirectUri = new URL('/api/auth/google/callback', appUrl).toString();
  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', clientId);
  googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('prompt', 'select_account');
  googleAuthUrl.searchParams.set('state', state);
  googleAuthUrl.searchParams.set('nonce', nonce);

  const res = NextResponse.redirect(googleAuthUrl);
  res.cookies.set(OAUTH_COOKIE, sealed, cookieOptions(600));
  return res;
}
