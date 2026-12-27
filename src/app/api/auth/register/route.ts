import { guarded } from '@/lib/guard';
import { invite, threshold } from '@/lib/consent';
import { NextResponse } from 'next/server';

import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { students } from '@/db/schema';
import { hashPassword } from '@/lib/auth';

const registerSchema = z.object({
  guardian: z.union([z.literal(''), z.string().trim().email()]).optional(),
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Please enter a valid email'),
  password: z.string().max(256).min(10, 'Password must be at least 10 characters'),
  age: z.coerce.number().int().min(6, 'Age must be at least 6').max(99),
  level: z.enum(['beginner', 'easy', 'intermediate', 'hard']).optional().default('beginner'),
});

async function handle(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: 'Database is not configured yet. Connect Neon Postgres first.' },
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

    const { fullName, password, age, level } = parsed.data;
    const email = parsed.data.email.trim().toLowerCase();
    const guardian = age < threshold ? parsed.data.guardian?.toLowerCase() : undefined;
    if (age < threshold && (!guardian || guardian === email))
      return NextResponse.json(
        { error: 'A separate guardian email is required.' },
        { status: 400 },
      );
    if (
      age < threshold &&
      (process.env.GUARDIAN_FLOW_APPROVED !== 'true' ||
        !process.env.RESEND_API_KEY ||
        !process.env.MAIL_FROM ||
        !process.env.APP_URL)
    )
      return NextResponse.json(
        { error: 'Guardian enrolment is closed pending approval.' },
        { status: 503 },
      );
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    const [created] = await db
      .insert(students)
      .values({
        fullName: fullName.trim(),
        email,
        guardian,
        passwordHash: await hashPassword(password),
        age,
        level: age < 13 && level === 'hard' ? 'easy' : level,
        xp: 50, // Welcome bonus XP
        streak: 1,
        hearts: 5,
        lastActiveDate: today,
      })
      .onConflictDoNothing()
      .returning();
    if (guardian && created) await invite(created.id, guardian, created.version);
    return NextResponse.json(
      {
        pending: true,
        message:
          'Sign in with your email and password. If guardian approval is required, check the guardian inbox first. Use password recovery if needed.',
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
