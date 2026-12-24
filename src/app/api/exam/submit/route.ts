import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { examResults, students } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';

const submitExamSchema = z.object({
  grammarScore: z.number().int().min(0).max(4),
  structureScore: z.number().int().min(0).max(4),
  vocabScore: z.number().int().min(0).max(4),
  readingScore: z.number().int().min(0).max(4),
  examPrepScore: z.number().int().min(0).max(4),
});

function computeEquivalency(total: number) {
  if (total >= 19) {
    return { ielts: '8.5', pte: 86, det: 145, cefr: 'C2 Mastery' };
  }
  if (total >= 17) {
    return { ielts: '8.0', pte: 79, det: 135, cefr: 'C1+ Advanced' };
  }
  if (total >= 15) {
    return { ielts: '7.5', pte: 72, det: 125, cefr: 'C1 Advanced' };
  }
  if (total >= 13) {
    return { ielts: '7.0', pte: 65, det: 115, cefr: 'B2+ Upper-Intermediate' };
  }
  if (total >= 11) {
    return { ielts: '6.5', pte: 58, det: 105, cefr: 'B2 Intermediate' };
  }
  if (total >= 8) {
    return { ielts: '6.0', pte: 50, det: 95, cefr: 'B1+ Threshold' };
  }
  return { ielts: '5.5', pte: 43, det: 85, cefr: 'B1 Foundation' };
}

export async function POST(req: Request) {
  try {
    const session = await getStudentSession();
    const body = await req.json();
    const parsed = submitExamSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid exam scores' }, { status: 400 });
    }

    const {
      grammarScore,
      structureScore,
      vocabScore,
      readingScore,
      examPrepScore,
    } = parsed.data;

    const totalScore =
      grammarScore + structureScore + vocabScore + readingScore + examPrepScore;
    const eqv = computeEquivalency(totalScore);
    const xpEarned = 50 + totalScore * 5;

    if (session && isDatabaseConfigured()) {
      const db = getDb();
      await db.insert(examResults).values({
        studentId: session.studentId,
        totalScore,
        maxScore: 20,
        grammarScore,
        structureScore,
        vocabScore,
        readingScore,
        examPrepScore,
        ieltsEstimate: eqv.ielts,
        pteEstimate: eqv.pte,
        detEstimate: eqv.det,
        cefrLevel: eqv.cefr,
      });

      await db
        .update(students)
        .set({ xp: sql`${students.xp} + ${xpEarned}` })
        .where(eq(students.id, session.studentId));
    }

    return NextResponse.json({
      scoreCard: {
        totalScore,
        maxScore: 20,
        percentage: Math.round((totalScore / 20) * 100),
        sections: {
          grammarScore,
          structureScore,
          vocabScore,
          readingScore,
          examPrepScore,
        },
        ieltsEstimate: eqv.ielts,
        pteEstimate: eqv.pte,
        detEstimate: eqv.det,
        cefrLevel: eqv.cefr,
        xpEarned,
      },
    });
  } catch (error) {
    console.error('Submit exam error:', error);
    return NextResponse.json({ error: 'Failed to save exam score card' }, { status: 500 });
  }
}
