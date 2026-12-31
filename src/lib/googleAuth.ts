import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
import { cookies } from 'next/headers';

export const OAUTH_COOKIE = 'aecs_google_oauth';
export const GOOGLE_PENDING_COOKIE = 'aecs_google_pending';
export const DELETE_REAUTH_COOKIE = 'aecs_google_delete';

export interface GooglePendingIdentity {
  sub: string;
  email: string;
  fullName: string;
  next?: string;
  tab?: string;
}

export interface GoogleDeleteReauth {
  studentId: number;
  version: number;
}

export function getGoogleSecretKey(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

export async function sealToken(payload: Record<string, unknown>, ttl = '15m'): Promise<string | null> {
  const key = getGoogleSecretKey();
  if (!key) return null;
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(key);
}

export async function unsealToken<T extends JWTPayload>(token?: string): Promise<T | null> {
  const key = getGoogleSecretKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
    return payload as T;
  } catch {
    return null;
  }
}

export async function readGooglePendingIdentity(): Promise<GooglePendingIdentity | null> {
  const cookieStore = await cookies();
  const payload = await unsealToken<JWTPayload & Partial<GooglePendingIdentity>>(
    cookieStore.get(GOOGLE_PENDING_COOKIE)?.value,
  );
  if (!payload || typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;
  return {
    sub: payload.sub,
    email: payload.email,
    fullName: typeof payload.fullName === 'string' ? payload.fullName : 'AECS Learner',
    ...(typeof payload.next === 'string' ? { next: payload.next } : {}),
    ...(typeof payload.tab === 'string' ? { tab: payload.tab } : {}),
  };
}

export async function readDeleteReauth(): Promise<GoogleDeleteReauth | null> {
  const cookieStore = await cookies();
  const payload = await unsealToken<JWTPayload & Partial<GoogleDeleteReauth>>(
    cookieStore.get(DELETE_REAUTH_COOKIE)?.value,
  );
  if (
    !payload ||
    typeof payload.studentId !== 'number' ||
    typeof payload.version !== 'number'
  )
    return null;
  return { studentId: payload.studentId, version: payload.version };
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
});
