import { NextResponse } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { grammarProgress, questionHistory, students } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';
import { hashQuestion } from '@/lib/gemini';

const submitSchema = z.object({
  topicSlug: z.string(),
  category: z.enum(['tenses', 'grammar', 'vocabulary', 'writing']).default('tenses'),
  questionText: z.string(),
  isCorrect: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const session = await getStudentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
    }

    const { topicSlug, category, questionText, isCorrect } = parsed.data;
    const xpEarned = isCorrect ? 20 : 5;

    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        xpEarned,
        isCorrect,
        saved: false,
      });
    }

    const db = getDb();

    await db.insert(questionHistory).values({
      studentId: session.studentId,
      topicSlug,
      questionHash: hashQuestion(questionText),
      questionText,
      isCorrect,
      xpEarned,
    });

    const [updatedStudent] = await db
      .update(students)
      .set({
        xp: sql`${students.xp} + ${xpEarned}`,
        hearts: isCorrect
          ? students.hearts
          : sql`GREATEST(1, ${students.hearts} - 1)`,
      })
      .where(eq(students.id, session.studentId))
      .returning({
        xp: students.xp,
        hearts: students.hearts,
        streak: students.streak,
      });

    const existingTopic = await db
      .select()
      .from(grammarProgress)
      .where(
        and(
          eq(grammarProgress.studentId, session.studentId),
          eq(grammarProgress.topicSlug, topicSlug)
        )
      )
      .limit(1);

    if (existingTopic.length > 0) {
      const nextScore = Math.min(
        100,
        existingTopic[0].masteryScore + (isCorrect ? 15 : 3)
      );
      await db
        .update(grammarProgress)
        .set({
          masteryScore: nextScore,
          lessonsCompleted: existingTopic[0].lessonsCompleted + 1,
          updatedAt: new Date(),
        })
        .where(eq(grammarProgress.id, existingTopic[0].id));
    } else {
      await db.insert(grammarProgress).values({
        studentId: session.studentId,
        topicSlug,
        category,
        masteryScore: isCorrect ? 15 : 5,
        lessonsCompleted: 1,
      });
    }

    return NextResponse.json({
      xpEarned,
      isCorrect,
      student: updatedStudent,
      saved: true,
    });
  } catch (error) {
    console.error('Submit progress error:', error);
    return NextResponse.json(
      { error: 'Failed to save progress' },
      { status: 500 }
    );
  }
}
