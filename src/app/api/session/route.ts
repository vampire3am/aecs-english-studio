import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { runs } from '@/db/schema';
import { guarded, consume } from '@/lib/guard';
import { getStudentSession } from '@/lib/auth';
import { fail } from '@/lib/practice';
import { bank, type Item } from '@/lib/catalog';
import { generate, structured, model, version } from '@/lib/provider';
import { wav } from '@/lib/wav';
import { shuffled } from '@/lib/exercise';
import type { Mark } from '@/data/journey';
const input = z.discriminatedUnion('action', [
  z.object({ action: z.literal('begin'), id: z.string().max(80), timed: z.boolean() }),
  z.object({
    action: z.literal('finish'),
    key: z.string().uuid(),
    response: z.string().trim().min(1).max(8000),
  }),
]);
const score = z.number().int().min(0).max(4),
  sentence = z.string().trim().min(1).max(3000);
const schema = z.object({
  correction: sentence,
  explanation: sentence,
  grammar: score,
  task: score,
  vocabulary: score,
  organisation: score,
  strength: sentence,
  weakness: sentence,
  example: sentence,
  practice: sentence,
});
export const POST = guarded('session', async (req) => {
  const user = await getStudentSession();
  if (!user) return fail('Sign in again.', 401);
  const id = user.studentId,
    db = getDb(),
    data = input.safeParse(await req.json());
  if (!data.success) return fail('Provide a valid response.');
  const d = data.data;
  if (d.action === 'begin') {
    const q = bank.find((t) => t.id === d.id);
    if (!q) return fail('Unknown task.');
    let audio;
    if (q.script)
      try {
        audio = wav(
          await generate(
            'listening',
            'Read the following text aloud once at a natural pace. ' + q.script,
            true,
          ),
        );
      } catch {
        return fail('Listening audio unavailable. Choose another task.', 503);
      }
    const key = crypto.randomUUID(),
      started = Date.now(),
      limit = d.timed ? q.seconds || q.minutes * 60 : 0;
    await db
      .insert(runs)
      .values({ key, studentId: id, kind: q.skill, spec: { ...q, started, limit } });
    return Response.json({
      key,
      limit,
      prompt: q.prompt,
      table: q.table,
      audio,
      options: q.options ? shuffled(q.options) : undefined,
      order: q.answer?.includes('|') || false,
    });
  }
  const row = (
    await db.execute(
      sql`select spec::text,result::text from assessments where student_id=${id} and key=${d.key} and spec ? 'id'`,
    )
  ).rows[0];
  if (!row) return fail('Task not found.', 404);
  if (row.result) return Response.json(JSON.parse(String(row.result)));
  const q = JSON.parse(String(row.spec)) as Item & { started: number; limit: number };
  const seconds = Math.max(1, Math.floor((Date.now() - q.started) / 1000));
  if (seconds > (q.limit ? q.limit + 3 : 86400))
    return fail('This attempt expired. Start again.', 410);
  const response = d.response;
  let correct = 0,
    total = 0,
    reason = q.why || '',
    solution = q.answer || '',
    review: Mark['review'];
  if (q.answer) {
    const options = response.split('|');
    if (
      q.options &&
      (options.some((v) => !q.options?.includes(v)) ||
        new Set(options).size !== options.length ||
        options.length !== q.answer.split('|').length)
    )
      return fail('Choose the required options.');
    if (q.type === 'Multiple selection') {
      total = 1;
      correct = Number(options.toSorted().join('|') === solution.split('|').sort().join('|'));
    } else if (q.script && q.type !== 'Note completion') {
      const norm = (s: string) =>
        s
          .trim()
          .toLowerCase()
          .replace(/[.!?]+$/, '')
          .replace(/\s+/g, ' ');
      if (q.type === 'Write from Dictation') {
        const actual = norm(response).split(' '),
          expected = norm(solution).split(' ');
        total = expected.length;
        correct = expected.filter((word, i) => actual[i] === word).length;
        reason += ' Practice points count matching words in position.';
      } else {
        total = 1;
        correct = Number(norm(solution) === norm(response));
      }
    } else if (q.type === 'Reorder Paragraph') {
      total = options.length - 1;
      correct = options.slice(1).filter((v, i) => solution.includes(options[i] + '|' + v)).length;
    } else {
      total = 1;
      correct = Number(response.toLowerCase() === solution.toLowerCase());
    }
  } else {
    if (response.length < 10) return fail('Please give a longer response.');
    if (!(await consume('grading:' + d.key, 1, 45)))
      return fail('A review is in progress. Retry shortly.', 409);
    try {
      const result = await structured(
        'assessment',
        'Evaluate only the supplied language, following the named task. Never give an exam score, timing, fluency or pronunciation claims. JSON fields correction (corrected full text), explanation (sentence edits with reasons including cohesion, clarity and variety), strength, weakness, example, practice (strings) and grammar, task, vocabulary, organisation (integers 0 absent to 4 consistent). ' +
          JSON.stringify({ task: q, response }),
        schema,
      );
      const { correction, explanation, ...rest } = result;
      review = rest;
      reason = explanation;
      solution = correction;
    } catch {
      reason = 'Feedback unavailable. Your response has been saved without a grade.';
    }
  }
  const result = {
    id: q.id,
    title: q.type + ' · ' + q.name,
    name: q.name,
    skill: q.skill,
    prompt: q.prompt,
    response,
    solution,
    reason,
    correct,
    total,
    seconds,
    review,
    model: review ? model : undefined,
    version,
  };
  const encoded = JSON.stringify(result);
  const saved =
    await db.execute(sql`with done as(update assessments set result=${encoded}::jsonb,submitted=now() where key=${d.key} and student_id=${id} and result is null returning student_id),
mistake as(insert into notebook(student_id,ref,entry) select student_id,${q.id},${encoded}::jsonb from done where ${correct < total || !!review} on conflict(student_id,ref) do update set misses=notebook.misses+1,resolved=false,entry=excluded.entry,updated=now()),
fixed as(update notebook set resolved=true,updated=now() where student_id in(select student_id from done) and ref=${q.id} and ${total > 0 && total === correct}),
complete as(update learning_goals set plan=(select jsonb_agg(case when t->>'uid'=(select v->>'uid' from jsonb_array_elements(plan) v where (v->>'ref'=${q.id} or (v->>'ref'='notebook' and ${total > 0 && total === correct} and exists(select 1 from notebook where student_id=${id} and ref=${q.id} and not resolved))) and v->>'state'='Planned' and v->>'day'<=current_date::text order by v->>'day' limit 1) then t||'{"state":"Done"}'::jsonb else t end) from jsonb_array_elements(plan) t) where student_id in(select student_id from done))
select student_id from done`);
  return saved.rows.length ? Response.json(result) : fail('Already submitted. Check history.', 409);
});
