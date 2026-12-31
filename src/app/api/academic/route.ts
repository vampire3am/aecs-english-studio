import { cachedPart, warmNext, pieces, renderClip } from '@/lib/neuralAudio';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { getStudentSession } from '@/lib/auth';
import { guarded } from '@/lib/guard';
import { threshold } from '@/lib/consent';
import { fail } from '@/lib/practice';
import { hasQuotaHeadroom } from '@/lib/provider';
import { grade, generateBlock } from '@/lib/academic';
import { boundaries, sections, durations, left, visible, type Paper } from '@/data/mock';
import { startReady, replenish } from '@/lib/academicBank';
export const preferredRegion = 'sin1';
export const maxDuration = 120;
const input = z
  .object({
    action: z.enum([
      'prime',
      'clip',
      'begin',
      'stock',
      'create',
      'load',
      'prepare',
      'start',
      'audio',
      'save',
      'submit',
    ]),
    paper: z.number().int().positive().max(2147483647).optional(),
    key: z.string().uuid().optional(),
    revision: z.number().int().nonnegative().optional(),
    answers: z.array(z.string().max(8000)).max(40).optional(),
    piece: z.number().int().min(0).max(3).optional(),
    part: z.number().int().min(0).max(3).optional(),
    audio: z
      .string()
      .max(3900000)
      .regex(/^[A-Za-z0-9+/]+=*$/)
      .optional(),
    audioMime: z.enum(['audio/webm', 'audio/mp4', 'audio/ogg']).optional().default('audio/webm'),
    consent: z.literal(true).optional(),
  })
  .strict();

function validAudioHeader(base64: string, mime: 'audio/webm' | 'audio/mp4' | 'audio/ogg') {
  const head = Buffer.from(base64.slice(0, 32), 'base64');
  if (head.length < 8) return false;
  if (mime === 'audio/webm')
    return head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
  if (mime === 'audio/mp4')
    return head.subarray(4, 8).toString('ascii') === 'ftyp';
  return head.subarray(0, 4).toString('ascii') === 'OggS';
}
export const POST = guarded('academic', async (req) => {
  const u = await getStudentSession();
  if (!u) return fail('Sign in first.', 401);
  if (!u.ageConfirmed || u.age < threshold)
    return fail('AI practice is unavailable until your age is confirmed.', 403);
  const parsed = input.safeParse(await req.json());
  if (!parsed.success) return fail('Invalid mock request.', 400);
  const d = parsed.data,
    db = getDb(),
    id = u.studentId;
  if (d.action === 'create') {
    const key = crypto.randomUUID(),
      p: Paper = { blocks: [], reviews: [], start: 0, draft: [], revision: 0, played: [] };
    await db.execute(
      sql`insert into assessments(key,student_id,kind,spec) values(${key},${id},'Academic mock',${JSON.stringify(p)}::jsonb)`,
    );
    return Response.json(visible(key, p, Date.now()));
  }
  const key = d.key;
  if (!key) return fail('Missing test.', 400);
  if (d.action === 'begin') {
    if (!(await hasQuotaHeadroom(id, 2)))
      return fail('Your daily AI allowance is nearly full. Retry later so your scoring calls can complete.', 429);
    const ready = await startReady(id, key, d.paper);
    return ready
      ? Response.json(ready)
      : fail('No unused paper is ready. Generate a fresh paper.', 409);
  }
  if (d.action === 'stock') {
    return Response.json({ more: await replenish(id, key) });
  }
  const row = (
    await db.execute(
      sql`select spec::text from assessments where student_id=${id} and key=${key} and kind='Academic mock'`,
    )
  ).rows[0];
  if (!row) return fail('Test not found.', 404);
  const p: Paper = JSON.parse(String(row.spec)),
    i = p.reviews.length,
    now = Date.now();
  if (d.action === 'prime') {
    if (i || p.start || p.blocks.length !== 9) return fail('Paper unavailable.', 409);
    return Response.json({ more: await warmNext(p.blocks.slice(0, 4).map((b) => b.source)) });
  }
  if (d.action === 'clip') {
    if (
      i !== 0 ||
      d.part === undefined ||
      d.piece === undefined ||
      !p.blocks[d.part] ||
      p.played.includes(d.part) ||
      (p.start && !left(p, now))
    )
      return fail('Recording unavailable.', 409);
    const parts = pieces(p.blocks[d.part].source);
    const part = parts[d.piece];
    if (!part) return fail('Invalid clip.', 400);
    try {
      const cached = d.piece === 0 ? await cachedPart(p.blocks[d.part].source) : null;
      const data = cached ?? (await renderClip(part));
      if (!data) return Response.json({ pending: true }, { status: 202 });
      return new Response(new Uint8Array(data), {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'private, no-store',
          'X-Clip-Count': String(cached ? 1 : parts.length),
        },
      });
    } catch {
      return fail('Recording not ready. Retry audio.', 503);
    }
  }
  if (d.action === 'load') return Response.json(visible(key, p, now));
  if (i >= 4 || p.revision !== d.revision) return fail('This test changed. Reload to resume.', 409);
  const blocks = p.blocks.slice(boundaries[i], boundaries[i + 1]);
  let summary = null;
  if (d.action === 'prepare') {
    if (p.blocks.length >= 9) return fail('Paper ready.', 409);
    try {
      p.blocks.push(
        await generateBlock(
          p.blocks.length,
          p.blocks.map((b) => b.title),
        ),
      );
    } catch (err) {
      const reason = err instanceof Error ? err.message : '';
      if (reason === 'Provider busy') return fail('Your paper is saved. Resume in a moment.', 503);
      if (reason === 'Provider request')
        return fail('Retry this part. Your earlier parts are saved.', 502);
      if (reason === 'Provider limit')
        return fail('Your paper is saved. Resume after a minute.', 429);
      if (reason === 'Daily allowance reached')
        return fail('Daily AI usage limit reached. Resume this test later.', 429);
      if (
        reason === 'Incomplete paper' ||
        reason === 'Duplicate choices' ||
        err instanceof z.ZodError
      )
        return fail('This part did not meet the test requirements. Retry this part.', 422);
      return fail('Your completed parts are saved. Retry this part.', 503);
    }
  } else if (d.action === 'start') {
    if (p.start || p.blocks.length !== 9) return fail('Module unavailable.', 409);
    if (i >= 2 && !(await hasQuotaHeadroom(id, 2)))
      return fail('Daily AI marking allowance is low. Resume when your allowance resets so marking can finish.', 429);
    p.start = now;
    p.draft = blocks.flatMap((b) => b.items.map(() => ''));
  } else {
    if (!p.start) return fail('Start your module first.', 409);
    const remaining = left(p, now);
    if (d.action === 'audio') {
      const n = d.part;
      if (i !== 0 || !remaining || n === undefined || p.played.includes(n))
        return fail('This part is unavailable.', 409);

      p.played.push(n);
    } else {
      if (
        !d.answers ||
        d.answers.length !== p.draft.length ||
        d.answers.join('').length > 15000 ||
        (i < 2 && d.answers.some((a) => !/^([012]?)$/.test(a)))
      )
        return fail('Invalid answers.', 400);
      if (d.audio && (i !== 3 || !d.consent || d.action !== 'submit' || !validAudioHeader(d.audio, d.audioMime)))
        return fail('Invalid recording.', 400);
      const late = now > p.start + durations[i] * 60000 + 5000;
      if (!late) p.draft = d.answers;
      if (d.action === 'submit') {
        const digest = d.audio ? createHash('sha256').update(d.audio).digest('hex') : undefined;
        if (late && p.retryAudio && digest !== p.retryAudio)
          return fail('Retry with the original recording from this tab.', 409);
        let result;
        try {
          result = await grade(
            i,
            blocks,
            p.draft,
            late && !p.retryAudio ? undefined : d.audio,
            d.audioMime,
          );
        } catch (err) {
          // Keep on-time answers across scoring outages. Never store the recording.
          if (!late) {
            p.retryAudio = digest;
            await db.execute(
              sql`update assessments set spec=${JSON.stringify(p)}::jsonb where key=${key} and student_id=${id} and kind='Academic mock' and (spec->>'revision')::int=${d.revision}`,
            );
          }
          if (
            err instanceof Error &&
            ['Provider limit', 'Daily allowance reached'].includes(err.message)
          )
            return fail('AI usage limit reached. Keep this tab open to retry scoring.', 429);
          return fail(
            'Scoring temporarily unavailable. Keep this tab open and retry submission.',
            503,
          );
        }
        delete p.retryAudio;
        p.reviews.push(result);
        summary = {
          title: 'IELTS Academic mock · ' + sections[i],
          seconds: durations[i] * 60 - remaining,
          correct: result.points ?? 0,
          total: i < 2 ? 40 : 0,
          band: result.band,
        };
        p.start = 0;
        p.draft = [];
      }
    }
  }
  p.revision++;
  const updated = await db.execute(
    sql`with changed as (update assessments set spec=${JSON.stringify(p)}::jsonb where key=${key} and student_id=${id} and kind='Academic mock' and (spec->>'revision')::int=${d.revision} returning student_id), recorded as (insert into assessments(key,student_id,kind,spec,result,submitted) select ${crypto.randomUUID()},student_id,${sections[i]},${JSON.stringify({ mock: key, path: 'IELTS Academic' })}::jsonb,${JSON.stringify(summary)}::jsonb,now() from changed where ${!!summary}::boolean) select student_id from changed`,
  );
  if (!updated.rows.length) return fail('Test changed. Reload to resume.', 409);
  return Response.json(visible(key, p, Date.now()));
});
