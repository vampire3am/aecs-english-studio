import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { bookProgress, grammarProgress, students } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ student: null }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ student: session, grammarProgress: [], bookProgress: [] });
  }

  try {
    const db = getDb();
    const [student] = await db
      .select({
        id: students.id,
        fullName: students.fullName,
        email: students.email,
        age: students.age,
        ageConfirmed: students.ageConfirmed,
        level: students.level,
        xp: students.xp,
        streak: students.streak,
        hearts: students.hearts,
      })
      .from(students)
      .where(eq(students.id, session.studentId))
      .limit(1);

    if (!student) {
      return NextResponse.json({ student: null }, { status: 401 });
    }

    const gp = await db
      .select()
      .from(grammarProgress)
      .where(eq(grammarProgress.studentId, student.id));

    const bp = await db.select().from(bookProgress).where(eq(bookProgress.studentId, student.id));

    return NextResponse.json({
      student,
      grammarProgress: gp,
      bookProgress: bp,
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}
