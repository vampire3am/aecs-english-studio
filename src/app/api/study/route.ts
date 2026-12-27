import { guarded } from '@/lib/guard';
import { getDb } from '@/db';
import { getStudentSession } from '@/lib/auth';
import { structured } from '@/lib/provider';
import { fail } from '@/lib/practice';
import { paths, type Track } from '@/data/paths';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
const actions = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('goal'),
    goal: z.number().int().min(1).max(50),
    track: z.enum(Object.keys(paths) as [Track, ...Track[]]),
  }),
  z.object({
    action: z.literal('review'),
    item: z.number().int().positive(),
    answer: z.string().trim().min(1).max(2000),
  }),
  z.object({
    action: z.literal('coach'),
    mode: z.enum([
      'Weekly plan',
      'Explain my mistakes',
      'Reading passage',
      'Vocabulary',
      'Grammar practice',
      'Listening script',
    ]),
    question: z.string().trim().max(600),
    minutes: z.number().int().min(5).max(120),
  }),
]);
export const POST = guarded('study', async (req) => {
  const user = await getStudentSession();
  if (!user) return fail('Sign in again.', 401);
  const input = actions.safeParse(await req.json());
  if (!input.success) return fail('Check the task and try again.');
  const d = input.data,
    id = user.studentId,
    db = getDb();
  if (d.action === 'goal') {
    await db.execute(sql`update students set goal=${d.goal},track=${d.track} where id=${id}`);
    return Response.json({ message: 'Weekly goal saved.' });
  }
  if (d.action === 'review') {
    const { rows } =
      await db.execute(sql`with next as(select id,lower(trim(solution))=lower(${d.answer}) as ok from reviews where id=${d.item} and student_id=${id} and due<=now() for update)
 update reviews r set attempts=attempts+1,correct=correct+next.ok::int,run=case when next.ok then run+1 else 0 end,last=now(),due=now()+case when next.ok then make_interval(days=>least(30,1<<least(5,run))) else interval '10 minutes' end from next where r.id=next.id returning solution,next.ok::int as ok`);
    return rows.length
      ? Response.json({
          message: Number(rows[0].ok)
            ? 'Correct. The interval has increased.'
            : 'Review in ten minutes. Answer — ' + rows[0].solution,
        })
      : fail('Review is not due.', 409);
  }
  const profile = await db.execute(
    sql`select goal,track,level,band,(select count(*) from reviews where student_id=${id} and due<=now()) due from students where id=${id}`,
  );
  const weak = await db.execute(
    sql`select topic,attempts,correct,skill,case when attempts>correct then left(prompt,180) end as example from reviews where student_id=${id} order by attempts-correct desc,last desc limit 5`,
  );
  const instruction = {
    'Weekly plan': 'Return seven daily tasks with minutes and targets using the provided evidence.',
    'Explain my mistakes':
      'Explain the likely misconception and a contrastive example. Ask before supplying a solution.',
    'Reading passage':
      'Write a graded original passage, glossary, inference questions and separate summary.',
    Vocabulary: 'Give examples, synonyms, antonyms, collocations and a recall task.',
    'Grammar practice': 'Explain the rule and give a contrast and three progressive exercises.',
    'Listening script':
      'Create a short original listening script with speaker labels, note completion and inference questions.',
  }[d.mode];
  try {
    const response = await structured(
      'tutor',
      instruction +
        ' Return JSON {lesson:string,steps:string[],followUp:string}. Use plain English. Do not invent progress if evidence is missing. Learner data ' +
        JSON.stringify({
          profile: profile.rows[0],
          evidence: weak.rows,
          minutes: d.minutes,
          request: d.question,
        }),
      z.object({
        lesson: z.string().min(1).max(6000),
        steps: z.array(z.string().min(1)).min(1).max(12),
        followUp: z.string().min(1),
      }),
    );
    return Response.json(response);
  } catch {
    return fail('Tutor unavailable. Continue with your scheduled reviews.', 503);
  }
});
