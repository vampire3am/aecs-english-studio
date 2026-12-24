import { NextResponse } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { bookProgress, students } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';

const bookProgressSchema = z.object({
  bookSlug: z.string(),
  difficulty: z.enum(['beginner', 'easy', 'intermediate', 'hard']),
  chaptersCompleted: z.number().int().min(1),
  quizPassed: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  try {
    const session = await getStudentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = bookProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid book progress' }, { status: 400 });
    }

    const { bookSlug, difficulty, chaptersCompleted, quizPassed } = parsed.data;
    const xpEarned = quizPassed ? 30 : 15;

    if (!isDatabaseConfigured()) {
      return NextResponse.json({ ok: true, xpEarned });
    }

    const db = getDb();
    const existing = await db
      .select()
      .from(bookProgress)
      .where(
        and(
          eq(bookProgress.studentId, session.studentId),
          eq(bookProgress.bookSlug, bookSlug)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(bookProgress)
        .set({
          chaptersCompleted: Math.max(
            existing[0].chaptersCompleted,
            chaptersCompleted
          ),
          quizPassed: existing[0].quizPassed || quizPassed,
          updatedAt: new Date(),
        })
        .where(eq(bookProgress.id, existing[0].id));
    } else {
      await db.insert(bookProgress).values({
        studentId: session.studentId,
        bookSlug,
        difficulty,
        chaptersCompleted,
        quizPassed,
      });
    }

    const [updatedStudent] = await db
      .update(students)
      .set({ xp: sql`${students.xp} + ${xpEarned}` })
      .where(eq(students.id, session.studentId))
      .returning({ xp: students.xp });

    return NextResponse.json({
      ok: true,
      xpEarned,
      xp: updatedStudent?.xp,
    });
  } catch (error) {
    console.error('Book progress error:', error);
    return NextResponse.json(
      { error: 'Failed to save book progress' },
      { status: 500 }
    );
  }
}
