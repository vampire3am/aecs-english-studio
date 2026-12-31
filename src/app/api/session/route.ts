import { listeningSpeech } from '@/lib/listening';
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
import { alignWords, matchShortAnswer } from '@/lib/answer';
import { dailyProgressSql } from '@/lib/streak';
import { buildTrustworthyReview } from '@/lib/feedbackFormat';
import type { PictureAsset } from '@/data/images';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import type { Mark } from '@/data/journey';
const input = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('begin'),
    id: z.string().max(80),
    timed: z.boolean(),
    starter: z.enum(['warm', 'start']).optional(),
    after: z.string().uuid().optional(),
    series: z.string().uuid().optional(),
  }),
  z.object({ action: z.literal('activate'), key: z.string().uuid() }),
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
  type Prepared = Item & {
    starter?: boolean;
    after?: string;
    started: number | null;
    limit: number;
    focus: string;
    evidence: number;
    pictureAsset?: PictureAsset;
  };
  function present(key: string, q: Prepared) {
    if (q.started === null && q.limit) return Response.json({ key, activate: true });
    return Response.json({
      key,
      claim: q.started === null || undefined,
      limit: q.limit,
      speech: q.type === 'Read aloud' && user!.ageConfirmed && user!.age >= 18 && available(),
      tip: q.tip,
      focus: q.focus,
      evidence: q.evidence,
      prompt: q.prompt,
      table: q.table,
      audio: q.audio,
      source: q.source,
      pictureAsset: q.pictureAsset,
      options: q.options ? shuffled(q.options) : undefined,
      order: q.answer?.includes('|') || false,
    });
  }
  if (d.action === 'activate') {
    // Only the first activation starts the clock. Retries may not extend it.
    const ready = (
      await db.execute(sql`update assessments a set spec=case when a.spec->>'started' is null then a.spec||jsonb_build_object('started',${Date.now()}::bigint) else a.spec end
    where a.key=${d.key} and a.student_id=${id} and a.result is null and a.created_at>now()-interval '1 day'
    and ((a.spec ? 'starter') or exists(select 1 from assessments p where p.key=a.spec->>'after' and p.student_id=a.student_id and p.submitted is not null)) returning spec::text`)
    ).rows[0];
    if (!ready) return fail('Complete the previous question first.', 409);
    const spec = JSON.parse(String(ready.spec)) as Prepared;
    if (!spec.limit) return Response.json({ started: true });
    const remaining = spec.limit - Math.floor((Date.now() - Number(spec.started)) / 1000);
    if (remaining <= 0) return fail('This attempt expired. Start again.', 410);
    return present(d.key, { ...spec, limit: remaining });
  }
  if (d.action === 'begin') {
    const template = bank.find((t) => t.id === d.id);
    if (!template) return fail('Unknown task.');
    if (d.series) {
      const check = await db.execute(
        sql`select key from rehearsals where student_id=${id} and key=${d.series} and finished is null and sequence->>position=${d.id}`,
      );
      if (!check.rows.length) return fail('Check your current rehearsal question.', 409);
    }
    if (!user.ageConfirmed || user.age < threshold)
      return fail('Confirm your age in Account before using AI practice activities.', 403);
    const warm = d.starter === 'warm';
    const lock = d.starter ? 'starter:' + id : 'next:' + id + ':' + d.after;
    if (d.starter) {
      if (d.after || d.series) return fail('Invalid first question.', 400);
      // One unclaimed first question per learner. Do not spend quota on each filter change.
      const slot = (
        await db.execute(sql`select (select hits from limits where key=${'provider:' + id} and expires>now()) used,
        (select jsonb_build_object('key',key,'item',spec)::text from assessments where student_id=${id}
        and created_at>now()-interval '15 minutes' and spec ? 'starter' and spec->>'started' is null and submitted is null order by created_at desc limit 1) cached`)
      ).rows[0];
      if (slot.cached) {
        const { key, item } = JSON.parse(String(slot.cached)) as { key: string; item: Prepared };
        if (item.id === d.id && !!item.limit === d.timed) return present(key, item);
      }
      if (
        warm &&
        (slot.cached ||
          Number(slot.used || 0) + (template.script ? 2 : 1) + 3 >
            Number(process.env.AI_DAILY_CALLS || Infinity))
      )
        return Response.json({ deferred: true });
      if (warm && !(await consume(lock, 1, 180))) return Response.json({ deferred: true });
    }
    if (d.after) {
      if (d.series) return fail('Invalid set.', 400);
      const prior = (
        await db.execute(sql`select p.submitted,child.key, child.spec::text cached,
       (select hits from limits where key=${'provider:' + id} and expires>now()) used
       from assessments p left join assessments child on child.student_id=p.student_id and child.spec->>'after'=p.key
       where p.student_id=${id} and p.key=${d.after} and p.created_at>now()-interval '1 day'
       and p.spec ? 'id' and p.spec->>'started' is not null and p.spec->>'series' is null
       and (p.spec->>'after' is null or exists(select 1 from assessments a where a.key=p.spec->>'after' and a.student_id=p.student_id and a.submitted is not null)) limit 1`)
      ).rows[0];
      if (!prior) return fail('Unknown practice set.', 409);
      if (prior.cached) {
        const item = JSON.parse(String(prior.cached)) as Prepared;
        if (item.id !== d.id || !!item.limit !== d.timed)
          return fail('Different question already prepared.', 409);
        return present(String(prior.key), item);
      }
      // Keep the last calls for scoring and consented pronunciation feedback.
      if (
        !prior.submitted &&
        Number(prior.used || 0) + (template.script ? 2 : 1) + 3 >
          Number(process.env.AI_DAILY_CALLS || Infinity)
      )
        return Response.json({ deferred: true });
      if (!(await consume(lock, 1, 180)))
        return fail('Next question is already being prepared. Try again shortly.', 409);
    }
    let stored = false;
    try {
      let q: Item & { focus: string; evidence: number; pictureAsset?: PictureAsset };
      let audio: string | undefined;
      try {
        if (!available()) throw Error('Unavailable');
        q = await newQuestion(id, template);
        if (q.script) {
          audio = wav(await generate('listening', listeningSpeech(q.script), true));
        }
      } catch (error) {
        if (error instanceof Error && error.message === 'Daily allowance reached')
          return fail('Daily AI allowance reached. Please try again tomorrow.', 429);
        console.warn('session.begin.question_fallback', {
          id: template.id,
          reason: error instanceof Error ? error.message.slice(0, 160) : 'unknown',
        });
        const seenRows = await db.execute(
          sql`select distinct spec->>'id' qid from assessments where student_id=${id} and spec ? 'id'`,
        );
        const seen = new Set(seenRows.rows.map((r) => String(r.qid || '')));
        const candidates = [
          template,
          ...bank.filter((x) => x.skill === template.skill && x.level === template.level),
          ...bank.filter((x) => x.skill === template.skill),
        ].filter((x) => !seen.has(x.id));
        const fallbackItem = candidates[0] || template;
        if (!fallbackItem)
          return fail('Practice content is temporarily unavailable. Please try again.', 503);
        q = {
          ...fallbackItem,
          focus: 'Core practice',
          evidence: 0,
          source: 'Practice bank',
        };
        if (q.script) {
          const hash = createHash('sha256').update(q.script).digest('hex').slice(0, 16);
          try {
            const clip = readFileSync(join(process.cwd(), 'public', 'listening', `${hash}.mp3`));
            audio = `data:audio/mpeg;base64,${clip.toString('base64')}`;
          } catch {
            // Skip pre-cached clip if missing
          }
        }
      }
      const key = crypto.randomUUID(),
        started = Date.now(),
        limit = d.timed || d.series ? q.seconds || q.minutes * 60 : 0;
      const spec = {
        ...q,
        started: warm || (d.after && limit) ? null : started,
        starter: warm || undefined,
        limit,
        series: d.series,
        after: d.after,
        audio: d.after || warm ? audio : undefined,
      };
      if (d.series) {
        const startedSet = await db.execute(
          sql`with held as(update rehearsals set active=${key} where key=${d.series} and student_id=${id} and sequence->>position=${q.id} and finished is null returning student_id) insert into assessments(key,student_id,kind,spec) select ${key},student_id,${q.skill},${JSON.stringify(spec)}::jsonb from held returning key`,
        );
        if (!startedSet.rows.length) return fail('Refresh your rehearsal.', 409);
      } else await db.insert(runs).values({ key, studentId: id, kind: q.skill, spec });
      stored = true;
      return present(key, { ...spec, audio });
    } finally {
      if (warm || (d.after && !stored)) await db.execute(sql`delete from limits where key=${lock}`);
    }
  }
  const row = (
    await db.execute(
      sql`select spec::text,result::text,(select extract(epoch from p.submitted)*1000 from assessments p where p.key=a.spec->>'after' and p.student_id=a.student_id) prior from assessments a where student_id=${id} and key=${d.key} and spec ? 'id'`,
    )
  ).rows[0];
  if (!row) return fail('Task not found.', 404);
  if (row.result) return Response.json(JSON.parse(String(row.result)));
  const q = JSON.parse(String(row.spec)) as Item & {
    after?: string;
    series?: string;
    acoustic?: Mark['acoustic'];
    pending?: { response: string; seconds: number };
    started: number;
    limit: number;
  };
  if (!q.started) return fail('Start the question first.', 409);
  if (q.after) {
    if (!q.started || !row.prior)
      return fail('Open the question after completing the previous one.', 409);
    q.started = Math.max(q.started, Number(row.prior));
  }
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
  const assessmentModel = { model };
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
    } else if (
      q.script &&
      ['Write from Dictation', 'Listen and Type', 'Listen and Repeat', 'Dictation'].includes(
        q.type,
      )
    ) {
      const aligned = alignWords(solution, response);
      total = aligned.total;
      correct = aligned.matched;
      if (aligned.missed.length || aligned.changed.length) {
        const diffNotes: string[] = [];
        if (aligned.missed.length) diffNotes.push('Missed: ' + aligned.missed.join(', '));
        if (aligned.changed.length) diffNotes.push('Changed/extra: ' + aligned.changed.join(', '));
        reason = (reason ? reason + ' ' : '') + diffNotes.join(' · ') + '.';
      }
    } else if (q.type === 'Reorder Paragraph') {
      total = options.length - 1;
      correct = options.slice(1).filter((v, i) => solution.includes(options[i] + '|' + v)).length;
    } else if (q.options) {
      total = 1;
      correct = Number(response.toLowerCase() === solution.toLowerCase());
    } else {
      total = 1;
      const acceptedList = [...solution.split('|'), ...(q.acceptedAnswers ?? [])];
      correct = Number(matchShortAnswer(response, acceptedList));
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
        undefined,
        assessmentModel,
      );
        const { correction, explanation, ...rest } = result;
      const trust = buildTrustworthyReview({
        response,
        scores: {
          grammar: rest.grammar,
          task: rest.task,
          vocabulary: rest.vocabulary,
          organisation: rest.organisation,
        },
        strength: rest.strength,
        weakness: rest.weakness,
        correction,
        practice: rest.practice,
        example: rest.example,
      });
      review = { ...rest, ...trust };
      reason = explanation;
      solution = correction;
    } catch {
      await db.execute(
        sql`update assessments set spec=spec||jsonb_build_object('pending',${JSON.stringify({ response, seconds })}::jsonb) where student_id=${id} and key=${d.key} and result is null and not (spec ? 'pending')`,
      );
      await db.execute(sql`delete from limits where key=${'grading:' + d.key}`);
      return fail('Your answer is saved. Retry feedback here before leaving.', 503);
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
    model: review ? assessmentModel.model : undefined,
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
  const daily = dailyProgressSql(10, false);
  const encoded = JSON.stringify(result);
  const saved =
    await db.execute(sql`with advance as(update rehearsals set position=position+1,active=null,finished=case when position+1=jsonb_array_length(sequence) then now() end where active=${d.key} and key=${q.series || ''} and student_id=${id} returning finished,path),done as(update assessments set spec=spec-'pending'-'audio',result=${encoded}::jsonb,submitted=now() where key=${d.key} and student_id=${id} and result is null and (${!q.series} or exists(select 1 from advance)) returning student_id),
 reward as (update students set xp=${daily.xp}, streak=${daily.streak}, hearts=${daily.hearts}, last_active_date=${daily.lastActiveDate} where id in(select student_id from done) and ${!!response.trim()} returning students.id),
audio_mistake as(insert into notebook(student_id,ref,entry) select student_id,${audioRef},${audioEntry}::jsonb from done where ${retry} on conflict(student_id,ref) do update set misses=notebook.misses+1,resolved=false,entry=excluded.entry,updated=now()),
audio_fixed as(update notebook set resolved=true,updated=now() where student_id in(select student_id from done) and ref=${audioRef} and ${!!audio && !retry} and not resolved),
mistake as(insert into notebook(student_id,ref,entry) select student_id,${q.id},${encoded}::jsonb from done where ${correct < total || !!needsReview} on conflict(student_id,ref) do update set misses=notebook.misses+1,resolved=false,entry=excluded.entry,updated=now()),
fixed as(update notebook set resolved=true,updated=now() where student_id in(select student_id from done) and ref=${q.id} and ${resolved}),
complete as(update learning_goals set plan=(select jsonb_agg(case when (t->>'state'='Planned' and t->>'ref'='rehearsal:'||(select path from advance where finished is not null)||':'||(preferences->>'level') and (preferences->>'path'<>'CEFR' or preferences->>'level'=${q.level})) or t->>'uid' in (select distinct on (v->>'ref') v->>'uid' from jsonb_array_elements(plan) v where (v->>'ref'=${q.id} or (v->>'ref'='notebook' and exists(select 1 from notebook where student_id=${id} and ((ref=${q.id} and ${resolved}) or (ref=${audioRef} and ${!!audio && !retry})) and not resolved))) and v->>'state'='Planned' and v->>'day'<=(now() AT TIME ZONE coalesce((select time_zone from students where id=${id}), 'Asia/Kathmandu'))::date::text order by v->>'ref',v->>'day',v->>'uid') then t||'{"state":"Done"}'::jsonb else t end) from jsonb_array_elements(plan) t) where student_id in(select student_id from done))
select student_id from done`);
  return saved.rows.length ? Response.json(result) : fail('Already submitted. Check history.', 409);
});
