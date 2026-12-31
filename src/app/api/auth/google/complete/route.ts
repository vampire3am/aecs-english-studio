import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { students } from '@/db/schema';
import { hashPassword, setStudentSessionCookie } from '@/lib/auth';
import { invite, threshold } from '@/lib/consent';
import { GOOGLE_PENDING_COOKIE, readGooglePendingIdentity } from '@/lib/googleAuth';
import { guarded } from '@/lib/guard';
import { isMailConfigured, resolveAppUrl, sendRegistrationEmail } from '@/lib/mail';
import { returnPath } from '@/lib/returnPath';
import { dayInTimeZone } from '@/lib/time';

const digest = (v: string) => crypto.createHash('sha256').update(v).digest('hex');

const schema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  age: z.coerce.number().int().min(6, 'Age must be at least 6').max(99),
  level: z.enum(['beginner', 'easy', 'intermediate', 'hard']).optional().default('beginner'),
  guardian: z.union([z.literal(''), z.string().trim().email()]).optional(),
});

async function handle(req: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Service is temporarily unavailable. Please try again shortly.' },
      { status: 503 },
    );
  }

  const pending = await readGooglePendingIdentity();
  if (!pending) {
    return NextResponse.json(
      { error: 'Your Google session expired. Continue with Google again.' },
      { status: 401 },
    );
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Check your details.' },
      { status: 400 },
    );
  }

  const { fullName, age, level } = parsed.data;
  const email = pending.email.trim().toLowerCase();
  const guardian = age < threshold ? parsed.data.guardian?.trim().toLowerCase() : undefined;

  if (age < threshold && (!guardian || guardian === email)) {
    return NextResponse.json(
      { error: 'A separate guardian email is required for your age group.' },
      { status: 400 },
    );
  }

  const appUrl = resolveAppUrl(req);
  const mailReady = isMailConfigured() && Boolean(appUrl);
  if (age < threshold && (process.env.GUARDIAN_FLOW_APPROVED !== 'true' || !mailReady)) {
    return NextResponse.json(
      { error: 'Guardian registration is unavailable right now. Try again later.' },
      { status: 503 },
    );
  }

  const db = getDb();
  const [existing] = await db
    .select({ id: students.id })
    .from(students)
    .where(sql`email = ${email} OR google_sub = ${pending.sub}`)
    .limit(1);
  if (existing) {
    const res = NextResponse.json(
      { error: 'An account already exists for this Google identity. Please sign in instead.' },
      { status: 409 },
    );
    res.cookies.delete(GOOGLE_PENDING_COOKIE);
    return res;
  }

  const today = dayInTimeZone();
  const randomSecret = crypto.randomBytes(32).toString('hex');
  const [created] = await db
    .insert(students)
    .values({
      fullName: fullName.trim(),
      email,
      googleSub: pending.sub,
      guardian,
      passwordHash: await hashPassword(randomSecret),
      age,
      ageConfirmed: true,
      level: age < 13 && level === 'hard' ? 'easy' : level,
      verified: true,
      xp: 50,
      streak: 1,
      hearts: 5,
      lastActiveDate: today,
    })
    .onConflictDoNothing()
    .returning();

  if (!created) {
    return NextResponse.json(
      { error: 'Could not complete registration right now. Please sign in again.' },
      { status: 409 },
    );
  }

  await db.execute(
    sql`insert into audit(action,subject,status) values('auth/google',${digest('id:' + created.id)},200)`,
  );

  if (guardian) {
    await invite(created.id, guardian, created.version);
    const res = NextResponse.json(
      {
        pending: true,
        message: 'We sent a consent request to your guardian. Ask them to confirm before signing in.',
      },
      { status: 202 },
    );
    res.cookies.delete(GOOGLE_PENDING_COOKIE);
    return res;
  }

  if (mailReady) {
    try {
      const welcomeCode = crypto.randomBytes(32).toString('hex');
      await db.execute(
        sql`insert into events(key,student_id,kind,data) values(${digest(welcomeCode)},${created.id},'welcome',${String(created.version)})`,
      );
      await sendRegistrationEmail({
        to: created.email,
        fullName: created.fullName,
        appUrl,
        token: welcomeCode,
      });
    } catch {
      // Do not fail completed Google onboarding on optional welcome email
    }
  }

  await setStudentSessionCookie({
    studentId: created.id,
    version: created.version,
    email: created.email,
    fullName: created.fullName,
    age: created.age,
    ageConfirmed: created.ageConfirmed,
    level: created.level,
  });

  const destination =
    returnPath(pending.next ?? null) ||
    `/learn${pending.tab ? `?tab=${encodeURIComponent(pending.tab)}` : ''}`;
  const res = NextResponse.json({ ok: true, destination });
  res.cookies.delete(GOOGLE_PENDING_COOKIE);
  return res;
}

export const POST = guarded('auth/google-complete', handle);
