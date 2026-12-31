import { guarded } from '@/lib/guard';
import { invite, threshold } from '@/lib/consent';
import { NextResponse } from 'next/server';
import { createHash, randomBytes } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { students } from '@/db/schema';
import { hashPassword } from '@/lib/auth';
import { dayInTimeZone } from '@/lib/time';
import { isMailConfigured, resolveAppUrl, sendRegistrationEmail } from '@/lib/mail';

const digest = (v: string) => createHash('sha256').update(v).digest('hex');

const registerSchema = z.object({
  guardian: z.union([z.literal(''), z.string().trim().email()]).optional(),
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Please enter a valid email'),
  password: z.string().max(256).optional(),
  setPasswordByEmail: z.boolean().optional(),
  age: z.coerce.number().int().min(6, 'Age must be at least 6').max(99),
  level: z.enum(['beginner', 'easy', 'intermediate', 'hard']).optional().default('beginner'),
});

async function handle(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: 'Service is temporarily unavailable. Please try again in a few minutes.' },
        { status: 503 },
      );
    }

    if ((process.env.AUTH_SECRET || process.env.JWT_SECRET || '').length < 32)
      return NextResponse.json({ error: 'Account setup unavailable.' }, { status: 503 });
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid registration data' },
        { status: 400 },
      );
    }

    const { fullName, password, setPasswordByEmail, age, level } = parsed.data;
    if (!setPasswordByEmail && (!password || password.length < 10)) {
      return NextResponse.json(
        { error: 'Password must be at least 10 characters' },
        { status: 400 },
      );
    }
    const appUrl = resolveAppUrl(req);
    const mailReady = isMailConfigured() && Boolean(appUrl);
    if (setPasswordByEmail && !mailReady) {
      return NextResponse.json(
        {
          error:
            'Email delivery is currently unavailable. Please enter a password or continue with Google.',
        },
        { status: 503 },
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const guardian = age < threshold ? parsed.data.guardian?.toLowerCase() : undefined;
    if (age < threshold && (!guardian || guardian === email))
      return NextResponse.json(
        { error: 'A separate guardian email is required.' },
        { status: 400 },
      );
    if (age < threshold && (process.env.GUARDIAN_FLOW_APPROVED !== 'true' || !mailReady))
      return NextResponse.json(
        { error: 'Guardian enrolment is closed pending approval.' },
        { status: 503 },
      );

    const db = getDb();
    const today = dayInTimeZone();
    const initialSecret = setPasswordByEmail ? randomBytes(32).toString('hex') : password!;
    const [created] = await db
      .insert(students)
      .values({
        fullName: fullName.trim(),
        email,
        guardian,
        passwordHash: await hashPassword(initialSecret),
        age,
        ageConfirmed: true,
        level: age < 13 && level === 'hard' ? 'easy' : level,
        xp: 50, // Welcome bonus XP
        streak: 1,
        hearts: 5,
        lastActiveDate: today,
      })
      .onConflictDoNothing()
      .returning();

    if (created) {
      if (guardian) {
        await invite(created.id, guardian, created.version);
      } else if (mailReady) {
        const token = randomBytes(32).toString('hex');
        try {
          await db.execute(
            sql`insert into events(key,student_id,kind,data) values(${digest(token)},${created.id},'welcome',${String(created.version)})`,
          );
          const sent = await sendRegistrationEmail({
            to: created.email,
            fullName: created.fullName,
            appUrl,
            token,
          });
          if (!sent && setPasswordByEmail) {
            return NextResponse.json(
              { error: 'Could not send registration email right now. Try entering a password.' },
              { status: 503 },
            );
          }
        } catch {
          if (setPasswordByEmail) {
            return NextResponse.json(
              { error: 'Could not send registration email right now. Try entering a password.' },
              { status: 503 },
            );
          }
        }
      }
    }

    return NextResponse.json(
      {
        pending: true,
        message:
          'You have been registered. Check your inbox for a confirmation & password link if email delivery is enabled, or sign in with your password or Google.',
      },
      { status: 202 },
    );
  } catch {
    console.error('Register error:');
    return NextResponse.json(
      { error: 'Unable to create student account right now.' },
      { status: 500 },
    );
  }
}

export const POST = guarded('auth/register', handle);
