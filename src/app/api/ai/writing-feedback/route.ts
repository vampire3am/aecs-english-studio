import { getDb } from '@/db';
import { events } from '@/db/schema';
import { createHash } from 'node:crypto';
import { practice, fail } from '@/lib/practice';
import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { reward } from '@/lib/practice';
import { z } from 'zod';

import { getStudentSession } from '@/lib/auth';
import { evaluateWritingWithAI } from '@/lib/gemini';
import type { Difficulty } from '@/data/curriculum';

const writingSchema = z.object({
  prompt: z.string().max(500).min(3),
  submission: z.string().trim().max(10000).min(10, 'Please write at least 10 characters.'),
});

export async function POST(req: Request) {
  return practice(req, async (id) => {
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
          { status: 400 },
        );
      }

      const result = await evaluateWritingWithAI({
        prompt: parsed.data.prompt,
        submission: parsed.data.submission,
        age: session.age,
        level: (session.level as Difficulty) || 'beginner',
      });

      if (!result)
        return fail('AI grading is unavailable. Your draft is still here. Retry later.', 503);
      const xpEarned = Math.round(result.score / 3);
      const key =
        'writing:' +
        id +
        ':' +
        createHash('sha256')
          .update(JSON.stringify([parsed.data.prompt, parsed.data.submission]))
          .digest('hex');
      await getDb()
        .insert(events)
        .values({ key, studentId: id, kind: 'writing' })
        .onConflictDoNothing();
      const student = await reward(
        id,
        key,
        xpEarned,
        sql`saved as (insert into writing_submissions(student_id,prompt,submission,ai_feedback,score) select student_id,${parsed.data.prompt},${parsed.data.submission},${result.feedback},${result.score} from claimed)`,
      );
      return NextResponse.json({ ...result, xpEarned: student ? xpEarned : 0, student });
    } catch (error) {
      console.error('Writing feedback error:', error);
      return NextResponse.json({ error: 'Failed to evaluate writing' }, { status: 500 });
    }
  });
}
