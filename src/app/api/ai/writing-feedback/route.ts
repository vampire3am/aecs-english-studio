import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { students, writingSubmissions } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';
import { evaluateWritingWithAI } from '@/lib/gemini';
import type { Difficulty } from '@/data/curriculum';

const writingSchema = z.object({
  prompt: z.string().min(3),
  submission: z.string().min(10, 'Please write at least 10 characters.'),
});

export async function POST(req: Request) {
  try {
    const session = await getStudentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = writingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid writing input' },
        { status: 400 }
      );
    }

    const result = await evaluateWritingWithAI({
      prompt: parsed.data.prompt,
      submission: parsed.data.submission,
      age: session.age,
      level: (session.level as Difficulty) || 'beginner',
    });

    const xpEarned = Math.max(15, Math.round(result.score / 3));

    if (isDatabaseConfigured()) {
      const db = getDb();
      await db.insert(writingSubmissions).values({
        studentId: session.studentId,
        prompt: parsed.data.prompt,
        submission: parsed.data.submission,
        aiFeedback: result.feedback,
        score: result.score,
      });

      await db
        .update(students)
        .set({ xp: sql`${students.xp} + ${xpEarned}` })
        .where(eq(students.id, session.studentId));
    }

    return NextResponse.json({
      ...result,
      xpEarned,
    });
  } catch (error) {
    console.error('Writing feedback error:', error);
    return NextResponse.json(
      { error: 'Failed to evaluate writing' },
      { status: 500 }
    );
  }
}
