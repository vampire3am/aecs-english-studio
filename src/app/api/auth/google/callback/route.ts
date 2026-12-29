import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import crypto from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { students } from '@/db/schema';
import { hashPassword, setStudentSessionCookie } from '@/lib/auth';
import { admitted } from '@/lib/consent';
import { consume } from '@/lib/guard';
import { isMailConfigured, resolveAppUrl, sendRegistrationEmail } from '@/lib/mail';
import { utcDailyProgressSql } from '@/lib/practice';
import { returnPath } from '@/lib/returnPath';
import { OAUTH_COOKIE } from '../route';

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const digest = (v: string) => crypto.createHash('sha256').update(v).digest('hex');

function getSecretKey(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

function redirectLogin(appUrl: string, reason: string) {
  const u = new URL('/login', appUrl);
  u.searchParams.set('googleError', reason);
  const res = NextResponse.redirect(u);
  res.cookies.delete(OAUTH_COOKIE);
  return res;
}

export async function GET(req: Request) {
  const reqUrl = new URL(req.url);
  const appUrl = resolveAppUrl(req) || reqUrl.origin;

  if (!isDatabaseConfigured()) return redirectLogin(appUrl, 'failed');

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const key = getSecretKey();
  if (!clientId || !clientSecret || !key) return redirectLogin(appUrl, 'setup');

  const errParam = reqUrl.searchParams.get('error');
  if (errParam) {
    return redirectLogin(appUrl, errParam === 'access_denied' ? 'cancelled' : 'failed');
  }

  const code = reqUrl.searchParams.get('code');
  const state = reqUrl.searchParams.get('state');
  const cookieStore = await cookies();
  const sealed = cookieStore.get(OAUTH_COOKIE)?.value;
  if (!code || !state || !sealed) return redirectLogin(appUrl, 'failed');

  let statePayload: JWTPayload;
  try {
    const verified = await jwtVerify(sealed, key, { algorithms: ['HS256'] });
    statePayload = verified.payload;
  } catch {
    return redirectLogin(appUrl, 'failed');
  }

  if (
    typeof statePayload.state !== 'string' ||
    typeof statePayload.nonce !== 'string' ||
    statePayload.state.length !== state.length ||
    !crypto.timingSafeEqual(Buffer.from(statePayload.state), Buffer.from(state))
  ) {
    return redirectLogin(appUrl, 'failed');
  }

  try {
    const redirectUri = new URL('/api/auth/google/callback', appUrl).toString();
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!tokenRes.ok) return redirectLogin(appUrl, 'failed');
    const tokens = (await tokenRes.json()) as { id_token?: string };
    if (!tokens.id_token) return redirectLogin(appUrl, 'failed');

    const { payload } = await jwtVerify(tokens.id_token, GOOGLE_JWKS, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: clientId,
    });

    if (
      payload.email_verified !== true ||
      typeof payload.email !== 'string' ||
      payload.nonce !== statePayload.nonce
    ) {
      return redirectLogin(appUrl, 'verified_email');
    }

    const email = payload.email.trim().toLowerCase();
    const fullName = String(payload.name || email.split('@')[0] || 'Student')
      .trim()
      .slice(0, 80);

    const ipRaw = process.env.VERCEL
      ? req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
      : 'local';
    const secretStr = process.env.AUTH_SECRET || process.env.JWT_SECRET || '';
    const ipHash = crypto.createHmac('sha256', secretStr).update(ipRaw).digest('hex');
    const allowed = await consume('ip:auth/google' + ipHash, 40);
    if (!allowed) return redirectLogin(appUrl, 'failed');

    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    let [student] = await db.select().from(students).where(eq(students.email, email)).limit(1);

    if (student) {
      if (student.blocked) return redirectLogin(appUrl, 'blocked');
      if (!admitted(student)) return redirectLogin(appUrl, 'guardian');

      const dailyUpdate = utcDailyProgressSql();
      const [updated] = await db
        .update(students)
        .set({
          verified: true,
          streak: dailyUpdate.streak,
          hearts: dailyUpdate.hearts,
          lastActiveDate: dailyUpdate.lastActiveDate,
        })
        .where(sql`id=${student.id} and version=${student.version} and not blocked`)
        .returning();
      if (!updated) return redirectLogin(appUrl, 'failed');
      student = updated;
    } else {
      const generatedSecret = crypto.randomBytes(32).toString('hex');
      const [created] = await db
        .insert(students)
        .values({
          fullName: fullName.length >= 2 ? fullName : 'AECS Learner',
          email,
          passwordHash: await hashPassword(generatedSecret),
          age: 18,
          level: 'beginner',
          verified: true,
          xp: 50,
          streak: 1,
          hearts: 5,
          lastActiveDate: today,
        })
        .onConflictDoNothing()
        .returning();

      if (!created) {
        [student] = await db.select().from(students).where(eq(students.email, email)).limit(1);
        if (!student || !admitted(student)) return redirectLogin(appUrl, 'failed');
      } else {
        student = created;
        if (isMailConfigured()) {
          try {
            const resetCode = crypto.randomBytes(32).toString('hex');
            await db.execute(
              sql`insert into events(key,student_id,kind,data) values(${digest(resetCode)},${student.id},'welcome',${String(student.version)})`,
            );
            await sendRegistrationEmail({
              to: student.email,
              fullName: student.fullName,
              appUrl,
              token: resetCode,
            });
          } catch {
            // Keep Google sign-in instant even if welcome email fails
          }
        }
      }
    }

    await db.execute(
      sql`insert into audit(action,subject,status) values('auth/google',${digest('id:' + student.id)},200)`,
    );

    await setStudentSessionCookie({
      studentId: student.id,
      version: student.version,
      email: student.email,
      fullName: student.fullName,
      age: student.age,
      level: student.level,
    });

    const nextStr = typeof statePayload.next === 'string' ? statePayload.next : null;
    const tabStr = typeof statePayload.tab === 'string' ? statePayload.tab : '';
    const targetPath =
      returnPath(nextStr) || `/learn${tabStr ? `?tab=${encodeURIComponent(tabStr)}` : ''}`;
    const res = NextResponse.redirect(new URL(targetPath, appUrl));
    res.cookies.delete(OAUTH_COOKIE);
    return res;
  } catch {
    return redirectLogin(appUrl, 'failed');
  }
}
