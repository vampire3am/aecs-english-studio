import { newQuestion } from '@/lib/adaptive';
import { threshold } from '@/lib/consent';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { runs } from '@/db/schema';
import { guarded, consume } from '@/lib/guard';
import { getStudentSession } from '@/lib/auth';
import { fail } from '@/lib/practice';
import { bank, type Item } from '@/lib/catalog';
import { available, generate, structured, model, version } from '@/lib/provider';
import { wav } from '@/lib/wav';
import { shuffled } from '@/lib/exercise';
import type { Mark } from '@/data/journey';
const input = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('begin'),
    id: z.string().max(80),
    timed: z.boolean(),
    series: z.string().uuid().optional(),
  }),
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
    const template = bank.find((t) => t.id === d.id);
    if (!template) return fail('Unknown task.');
    if (d.series) {
      const check = await db.execute(
        sql`select key from rehearsals where student_id=${id} and key=${d.series} and finished is null and sequence->>position=${d.id}`,
      );
      if (!check.rows.length) return fail('Check your current rehearsal question.', 409);
    }
    if (user.age < threshold) return fail('AI activities are unavailable for this age group.', 403);
    if (!available()) return fail('Gemini is not configured. Contact your teacher.', 503);
    let q;
    try {
      q = await newQuestion(id, template);
    } catch (error) {
      if (error instanceof Error && error.message === 'Daily allowance reached')
        return fail('Daily AI allowance reached. Please try again tomorrow.', 429);
      return fail('Gemini could not prepare a new question. Please try again.', 503);
    }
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
        return fail('Gemini could not produce audio for this question. Please try again.', 503);
      }
    const key = crypto.randomUUID(),
      started = Date.now(),
      limit = d.timed || d.series ? q.seconds || q.minutes * 60 : 0;
    const spec = { ...q, started, limit, series: d.series };
    if (d.series) {
      const startedSet = await db.execute(
        sql`with held as(update rehearsals set active=${key} where key=${d.series} and student_id=${id} and sequence->>position=${q.id} and finished is null returning student_id) insert into assessments(key,student_id,kind,spec) select ${key},student_id,${q.skill},${JSON.stringify(spec)}::jsonb from held returning key`,
      );
      if (!startedSet.rows.length) return fail('Refresh your rehearsal.', 409);
    } else await db.insert(runs).values({ key, studentId: id, kind: q.skill, spec });
    return Response.json({
      key,
      limit,
      speech: q.type === 'Read aloud' && user.age >= 18 && available(),
      tip: q.tip,
      focus: q.focus,
      evidence: q.evidence,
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
  const q = JSON.parse(String(row.spec)) as Item & {
    series?: string;
    acoustic?: Mark['acoustic'];
    pending?: { response: string; seconds: number };
    started: number;
    limit: number;
  };
  if (
    q.series &&
    !(
      await db.execute(
        sql`select key from rehearsals where active=${d.key} and key=${q.series} and student_id=${id}`,
      )
    ).rows.length
  )
    return fail('A newer question is active.', 409);
  const seconds = q.pending?.seconds ?? Math.max(1, Math.floor((Date.now() - q.started) / 1000));
  if (seconds > (q.limit ? q.limit + 3 : 86400))
    return fail('This attempt expired. Start again.', 410);
  if (q.pending && q.pending.response !== d.response)
    return fail('Retry with your original submission.', 409);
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
        'Evaluate only the supplied language, following the named task. Be concise. Always fill every field, including for an off-topic response. Never give an exam score, timing, fluency or pronunciation claims. JSON fields correction (corrected full text), explanation (sentence edits with reasons including cohesion, clarity and variety), strength, weakness, example, practice (strings) and grammar, task, vocabulary, organisation (integers 0 absent to 4 consistent). ' +
          JSON.stringify({
            task: { prompt: q.prompt, path: q.path, type: q.type, level: q.level, table: q.table },
            response,
          }),
        schema,
      );
      const { correction, explanation, ...rest } = result;
      review = rest;
      reason = explanation;
      solution = correction;
    } catch {
      await db.execute(
        sql`update assessments set spec=spec||jsonb_build_object('pending',${JSON.stringify({ response, seconds })}::jsonb) where student_id=${id} and key=${d.key} and result is null and not (spec ? 'pending')`,
      );
      await db.execute(sql`delete from limits where key=${'grading:' + d.key}`);
      return fail(
        'Your answer is saved. Gemini feedback is unavailable. Retry feedback here before leaving.',
        503,
      );
    }
  }
  const result = {
    id: q.id,
    acoustic: q.acoustic,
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
  const needsReview =
    review && Math.min(review.grammar, review.task, review.organisation, review.vocabulary) < 3;
  const resolved = total > 0 ? total === correct : !!review && !needsReview;
  const audio = q.acoustic;
  const retry =
    !!audio &&
    (audio.review.length > 0 ||
      audio.completeness < 100 ||
      audio.accuracy < 80 ||
      audio.fluency < 80 ||
      !!audio.pauseSeconds ||
      !!audio.extras);
  const audioRef = 'audio:' + q.id;
  const audioEntry = JSON.stringify({
    ...result,
    name: 'Pronunciation · ' + q.name,
    review: undefined,
    reason: 'Retry the recording to review pronunciation. Typed responses are graded separately.',
    solution: '',
  });
  const encoded = JSON.stringify(result);
  const saved =
    await db.execute(sql`with advance as(update rehearsals set position=position+1,active=null,finished=case when position+1=jsonb_array_length(sequence) then now() end where active=${d.key} and key=${q.series || ''} and student_id=${id} returning finished,path),done as(update assessments set spec=spec-'pending',result=${encoded}::jsonb,submitted=now() where key=${d.key} and student_id=${id} and result is null and (${!q.series} or exists(select 1 from advance)) returning student_id),
audio_mistake as(insert into notebook(student_id,ref,entry) select student_id,${audioRef},${audioEntry}::jsonb from done where ${retry} on conflict(student_id,ref) do update set misses=notebook.misses+1,resolved=false,entry=excluded.entry,updated=now()),
audio_fixed as(update notebook set resolved=true,updated=now() where student_id in(select student_id from done) and ref=${audioRef} and ${!!audio && !retry} and not resolved),
mistake as(insert into notebook(student_id,ref,entry) select student_id,${q.id},${encoded}::jsonb from done where ${correct < total || !!needsReview} on conflict(student_id,ref) do update set misses=notebook.misses+1,resolved=false,entry=excluded.entry,updated=now()),
fixed as(update notebook set resolved=true,updated=now() where student_id in(select student_id from done) and ref=${q.id} and ${resolved}),
complete as(update learning_goals set plan=(select jsonb_agg(case when (t->>'state'='Planned' and t->>'ref'='rehearsal:'||(select path from advance where finished is not null)||':'||(preferences->>'level') and (preferences->>'path'<>'CEFR' or preferences->>'level'=${q.level})) or t->>'uid' in (select distinct on (v->>'ref') v->>'uid' from jsonb_array_elements(plan) v where (v->>'ref'=${q.id} or (v->>'ref'='notebook' and exists(select 1 from notebook where student_id=${id} and ((ref=${q.id} and ${resolved}) or (ref=${audioRef} and ${!!audio && !retry})) and not resolved))) and v->>'state'='Planned' and v->>'day'<=current_date::text order by v->>'ref',v->>'day',v->>'uid') then t||'{"state":"Done"}'::jsonb else t end) from jsonb_array_elements(plan) t) where student_id in(select student_id from done))
select student_id from done`);
  return saved.rows.length ? Response.json(result) : fail('Already submitted. Check history.', 409);
});
