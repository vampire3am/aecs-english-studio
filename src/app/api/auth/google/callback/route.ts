import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import crypto from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { students, type Student } from '@/db/schema';
import { clearStudentSessionCookie, getStudentSession, hashPassword, setStudentSessionCookie } from '@/lib/auth';
import { admitted } from '@/lib/consent';
import {
  DELETE_REAUTH_COOKIE,
  GOOGLE_PENDING_COOKIE,
  OAUTH_COOKIE,
  cookieOptions,
  getGoogleSecretKey,
  sealToken,
} from '@/lib/googleAuth';
import { consume } from '@/lib/guard';
import { resolveAppUrl } from '@/lib/mail';
import { utcDailyProgressSql } from '@/lib/practice';
import { returnPath } from '@/lib/returnPath';

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const digest = (v: string) => crypto.createHash('sha256').update(v).digest('hex');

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
  const key = getGoogleSecretKey();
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
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      payload.nonce !== statePayload.nonce
    ) {
      return redirectLogin(appUrl, 'verified_email');
    }

    const sub = payload.sub.trim();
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

    // Handle fresh Google re-authentication for B03 account deletion.
    if (statePayload.purpose === 'delete') {
      const current = await getStudentSession();
      if (!current || current.studentId !== statePayload.intendedStudentId) {
        return redirectLogin(appUrl, 'failed');
      }
      const [ownerRow] = await db
        .select()
        .from(students)
        .where(eq(students.id, current.studentId))
        .limit(1);
      if (
        !ownerRow ||
        ownerRow.blocked ||
        (ownerRow.googleSub ? ownerRow.googleSub !== sub : ownerRow.email !== email)
      ) {
        const failRes = NextResponse.redirect(new URL('/account?deleteError=mismatch', appUrl));
        failRes.cookies.delete(OAUTH_COOKIE);
        return failRes;
      }
      if (!ownerRow.googleSub) {
        await db
          .update(students)
          .set({ googleSub: sub })
          .where(sql`id=${ownerRow.id} and google_sub is null`);
      }
      const reauthToken = await sealToken(
        { studentId: ownerRow.id, version: ownerRow.version, purpose: 'delete' },
        '5m',
      );
      if (!reauthToken) return redirectLogin(appUrl, 'failed');
      const res = NextResponse.redirect(new URL('/account?deleteReady=1', appUrl));
      res.cookies.delete(OAUTH_COOKIE);
      res.cookies.set(DELETE_REAUTH_COOKIE, reauthToken, cookieOptions(300));
      return res;
    }

    // Match immutable Google sub first, falling back to email.
    let [student]: (Student | undefined)[] = await db
      .select()
      .from(students)
      .where(eq(students.googleSub, sub))
      .limit(1);

    if (!student) {
      [student] = await db.select().from(students).where(eq(students.email, email)).limit(1);
      if (student?.googleSub && student.googleSub !== sub) {
        return redirectLogin(appUrl, 'failed');
      }
    }

    if (student) {
      if (student.blocked) return redirectLogin(appUrl, 'blocked');

      const dailyUpdate = utcDailyProgressSql();

      if (!student.verified) {
        // B01: Unverified password row claimed via verified Google sign-in.
        // Atomically replace credentials, increment version (revoking old cookies), and revoke pending tokens.
        const freshPasswordHash = await hashPassword(crypto.randomBytes(32).toString('hex'));
        const claimed = await db.execute(sql`
          WITH taken AS (
            UPDATE students
            SET verified = true,
                google_sub = COALESCE(google_sub, ${sub}),
                password_hash = ${freshPasswordHash},
                version = version + 1,
                age_confirmed = false,
                streak = ${dailyUpdate.streak},
                hearts = ${dailyUpdate.hearts},
                last_active_date = ${dailyUpdate.lastActiveDate}
            WHERE id = ${student.id}
              AND version = ${student.version}
              AND NOT blocked
              AND (google_sub IS NULL OR google_sub = ${sub})
            RETURNING id, full_name, email, age, age_confirmed, level, version, blocked, consent
          ),
          cancelled AS (
            UPDATE events
            SET used = true
            WHERE student_id IN (SELECT id FROM taken)
              AND NOT used
              AND kind IN ('verify', 'reset', 'welcome')
          )
          SELECT * FROM taken
        `);
        const taken = claimed.rows[0];
        if (!taken) return redirectLogin(appUrl, 'failed');

        await db.execute(
          sql`insert into audit(action,subject,status) values('auth/google',${digest('id:' + String(taken.id))},200)`,
        );

        const rowConsent = {
          age: Number(taken.age),
          blocked: Boolean(taken.blocked),
          consent: taken.consent ? String(taken.consent) : null,
        };
        if (!admitted(rowConsent)) {
          await clearStudentSessionCookie();
          return redirectLogin(appUrl, 'guardian');
        }

        await setStudentSessionCookie({
          studentId: Number(taken.id),
          version: Number(taken.version),
          email: String(taken.email),
          fullName: String(taken.full_name),
          age: Number(taken.age),
          ageConfirmed: Boolean(taken.age_confirmed),
          level: String(taken.level),
        });
        const res = NextResponse.redirect(new URL('/account?confirm=1', appUrl));
        res.cookies.delete(OAUTH_COOKIE);
        return res;
      }

      if (!admitted(student)) return redirectLogin(appUrl, 'guardian');

      const [updated] = await db
        .update(students)
        .set({
          googleSub: student.googleSub ?? sub,
          streak: dailyUpdate.streak,
          hearts: dailyUpdate.hearts,
          lastActiveDate: dailyUpdate.lastActiveDate,
        })
        .where(
          sql`id=${student.id} and version=${student.version} and not blocked and (google_sub is null or google_sub=${sub})`,
        )
        .returning();
      if (!updated) return redirectLogin(appUrl, 'failed');

      await db.execute(
        sql`insert into audit(action,subject,status) values('auth/google',${digest('id:' + updated.id)},200)`,
      );

      await setStudentSessionCookie({
        studentId: updated.id,
        version: updated.version,
        email: updated.email,
        fullName: updated.fullName,
        age: updated.age,
        ageConfirmed: updated.ageConfirmed,
        level: updated.level,
      });

      const nextStr = typeof statePayload.next === 'string' ? statePayload.next : null;
      const tabStr = typeof statePayload.tab === 'string' ? statePayload.tab : '';
      const targetPath = !updated.ageConfirmed
        ? '/account?confirm=1'
        : returnPath(nextStr) || `/learn${tabStr ? `?tab=${encodeURIComponent(tabStr)}` : ''}`;
      const res = NextResponse.redirect(new URL(targetPath, appUrl));
      res.cookies.delete(OAUTH_COOKIE);
      return res;
    }

    // B02: Hold verified Google identity in short-lived sealed cookie until age & level are confirmed.
    const nextStr = typeof statePayload.next === 'string' ? statePayload.next : undefined;
    const tabStr = typeof statePayload.tab === 'string' ? statePayload.tab : undefined;
    const pendingToken = await sealToken(
      {
        sub,
        email,
        fullName: fullName.length >= 2 ? fullName : 'AECS Learner',
        ...(nextStr ? { next: nextStr } : {}),
        ...(tabStr ? { tab: tabStr } : {}),
      },
      '15m',
    );
    if (!pendingToken) return redirectLogin(appUrl, 'setup');

    const regUrl = new URL('/register', appUrl);
    regUrl.searchParams.set('google', '1');
    if (nextStr) regUrl.searchParams.set('next', nextStr);
    if (tabStr) regUrl.searchParams.set('tab', tabStr);

    const res = NextResponse.redirect(regUrl);
    res.cookies.delete(OAUTH_COOKIE);
    res.cookies.set(GOOGLE_PENDING_COOKIE, pendingToken, cookieOptions(900));
    return res;
  } catch {
    return redirectLogin(appUrl, 'failed');
  }
}
