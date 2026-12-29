import { NextResponse } from 'next/server';
import { SignJWT } from 'jose';
import crypto from 'node:crypto';
import { resolveAppUrl } from '@/lib/mail';
import { returnPath } from '@/lib/returnPath';

export const OAUTH_COOKIE = 'aecs_google_oauth';

function getSecretKey(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

export async function GET(req: Request) {
  const reqUrl = new URL(req.url);
  const appUrl = resolveAppUrl(req) || reqUrl.origin;
  const loginFallback = new URL('/login', appUrl);

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const key = getSecretKey();

  if (!clientId || !clientSecret || !key) {
    loginFallback.searchParams.set('googleError', 'setup');
    return NextResponse.redirect(loginFallback);
  }

  const next = returnPath(reqUrl.searchParams.get('next'));
  const tab = reqUrl.searchParams.get('tab');
  const state = crypto.randomBytes(24).toString('hex');
  const nonce = crypto.randomBytes(24).toString('hex');

  const sealed = await new SignJWT({
    state,
    nonce,
    ...(next ? { next } : {}),
    ...(tab && /^[a-z]{2,20}$/.test(tab) ? { tab } : {}),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(key);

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
  res.cookies.set(OAUTH_COOKIE, sealed, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return res;
}
