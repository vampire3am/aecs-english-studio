import { guarded } from '@/lib/guard';
import { getDb } from '@/db';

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

async function handle(req: Request) {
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

      const key =
        'writing:' +
        id +
        ':' +
        createHash('sha256')
          .update(JSON.stringify([parsed.data.prompt, parsed.data.submission]))
          .digest('hex');
      const db = getDb();
      const { rows } = await db.execute(
        sql`insert into events(key,student_id,kind) values(${key},${id},'writing') on conflict(key) do update set created_at=now() where not events.used and events.created_at<now()-interval '2 minutes' returning key`,
      );
      if (!rows.length) {
        const { rows: old } = await db.execute(
          sql`select analysis::text as payload from writing_submissions where student_id=${id} and prompt=${parsed.data.prompt} and submission=${parsed.data.submission} limit 1`,
        );
        if (old[0]?.payload)
          return Response.json({
            ...JSON.parse(String(old[0].payload)),
            xpEarned: 0,
            cached: true,
          });
        return fail('Already submitted or still processing. Check your history.', 409);
      }
      let result;
      try {
        result = await evaluateWritingWithAI({
          ...parsed.data,
          age: session.age,
          level: session.level as Difficulty,
        });
      } catch {
        console.warn('Writing provider unavailable');
      }
      if (!result) {
        await db.execute(sql`delete from events where key=${key} and not used`);
        return fail('AI grading is unavailable. Download your draft or retry later.', 503);
      }
      const xpEarned = Math.round(result.score / 3);
      const student = await reward(
        id,
        key,
        xpEarned,
        sql`saved as (insert into writing_submissions(student_id,prompt,submission,ai_feedback,score,analysis) select student_id,${parsed.data.prompt},${parsed.data.submission},${result.feedback},${result.score},${JSON.stringify(result)}::jsonb from claimed)`,
      );
      return NextResponse.json({ ...result, xpEarned: student ? xpEarned : 0, student });
    } catch {
      console.error('Writing feedback error:');
      return NextResponse.json({ error: 'Failed to evaluate writing' }, { status: 500 });
    }
  });
}

export const POST = guarded('ai/writing-feedback', handle);
