import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { students } from '@/db/schema';
import { hashPassword, setStudentSessionCookie } from '@/lib/auth';

const registerSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  age: z.coerce.number().int().min(5, 'Age must be at least 5').max(99),
  level: z
    .enum(['beginner', 'easy', 'intermediate', 'hard'])
    .optional()
    .default('beginner'),
});

export async function POST(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: 'Database is not configured yet. Connect Neon Postgres first.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid registration data' },
        { status: 400 }
      );
    }

    const { fullName, password, age, level } = parsed.data;
    const email = parsed.data.email.trim().toLowerCase();
    const db = getDb();

    const existing = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in.' },
        { status: 409 }
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const [created] = await db
      .insert(students)
      .values({
        fullName: fullName.trim(),
        email,
        passwordHash: hashPassword(password),
        age,
        level: age < 13 && level === 'hard' ? 'easy' : level,
        xp: 50, // Welcome bonus XP
        streak: 1,
        hearts: 5,
        lastActiveDate: today,
      })
      .returning();

    await setStudentSessionCookie({
      studentId: created.id,
      email: created.email,
      fullName: created.fullName,
      age: created.age,
      level: created.level,
    });

    return NextResponse.json(
      {
        student: {
          id: created.id,
          fullName: created.fullName,
          email: created.email,
          age: created.age,
          level: created.level,
          xp: created.xp,
          streak: created.streak,
          hearts: created.hearts,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: 'Unable to create student account right now.' },
      { status: 500 }
    );
  }
}
