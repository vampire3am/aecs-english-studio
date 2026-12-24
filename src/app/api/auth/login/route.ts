import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { students } from '@/db/schema';
import { setStudentSessionCookie, verifyPassword } from '@/lib/auth';

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().max(256).min(1, 'Password required'),
});

export async function POST(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: 'Database is not configured yet. Connect Neon Postgres first.' },
        { status: 503 },
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid credentials' },
        { status: 400 },
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const db = getDb();

    const [student] = await db.select().from(students).where(eq(students.email, email)).limit(1);

    if (!student || !verifyPassword(parsed.data.password, student.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const today = new Date().toISOString().slice(0, 10);
    let newStreak = student.streak;
    if (student.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      newStreak = student.lastActiveDate === yesterday ? student.streak + 1 : 1;
      await db
        .update(students)
        .set({ streak: newStreak, lastActiveDate: today, hearts: 5 })
        .where(eq(students.id, student.id));
    }

    await setStudentSessionCookie({
      studentId: student.id,
      version: student.version,
      email: student.email,
      fullName: student.fullName,
      age: student.age,
      level: student.level,
    });

    return NextResponse.json({
      student: {
        id: student.id,
        fullName: student.fullName,
        email: student.email,
        age: student.age,
        level: student.level,
        xp: student.xp,
        streak: newStreak,
        hearts: student.lastActiveDate === today ? student.hearts : 5,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 });
  }
}
