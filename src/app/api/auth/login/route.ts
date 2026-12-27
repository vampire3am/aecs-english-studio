import { guarded } from '@/lib/guard';
import { admitted } from '@/lib/consent';
import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { students } from '@/db/schema';
import { setStudentSessionCookie, verifyPassword } from '@/lib/auth';

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().max(256).min(1, 'Password required'),
});

async function handle(req: Request) {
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

    const valid = await verifyPassword(
      parsed.data.password,
      student?.passwordHash ?? 'dummy:' + '00'.repeat(64),
    );
    if (!student || !valid || !admitted(student)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const today = new Date().toISOString().slice(0, 10);
    const [daily] = await db
      .update(students)
      .set({
        streak: sql`case when last_active_date=${today} then streak when last_active_date=${new Date(Date.now() - 86400000).toISOString().slice(0, 10)} then streak+1 else 1 end`,
        hearts: sql`case when last_active_date=${today} then hearts else 5 end`,
        lastActiveDate: today,
      })
      .where(sql`id=${student.id} and version=${student.version} and not blocked`)
      .returning({ streak: students.streak, hearts: students.hearts });
    if (!daily) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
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
        streak: daily.streak,
        hearts: daily.hearts,
      },
    });
  } catch {
    console.error('Login error:');
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 });
  }
}

export const POST = guarded('auth/login', handle);
