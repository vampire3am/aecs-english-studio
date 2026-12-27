import { getStudentSession } from '@/lib/auth';
import { getDb } from '@/db';
import { guarded, consume } from '@/lib/guard';
import { fail } from '@/lib/practice';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { waveBuffer } from '@/lib/wav';
const score = z.number().min(0).max(100);
const schema = z.object({
  RecognitionStatus: z.literal('Success'),
  NBest: z
    .array(
      z.object({
        AccuracyScore: score,
        FluencyScore: score,
        CompletenessScore: score,
        Words: z.array(z.object({ Word: z.string().max(100), AccuracyScore: score })).max(120),
      }),
    )
    .min(1),
});
export const POST = guarded('pronunciation', async (req) => {
  const u = await getStudentSession();
  if (!u) return fail('Sign in again.', 401);
  if (u.age < 18) return fail('Adult access only.', 403);
  const key = process.env.AZURE_SPEECH_KEY,
    region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region || !/^[a-z0-9]+$/.test(region))
    return fail('Speech feedback unavailable.', 503);
  const input = z
    .object({
      key: z.string().uuid(),
      consent: z.literal(true),
      pcm: z
        .string()
        .min(10000)
        .max(1280000)
        .regex(/^[A-Za-z0-9+/]+={0,2}$/),
    })
    .safeParse(await req.json());
  if (!input.success) return fail('Confirm consent and record up to 30 seconds.');
  const d = input.data,
    db = getDb();
  const task = (
    await db.execute(
      sql`select spec->>'prompt' prompt,spec->>'acoustic' cached from assessments where student_id=${u.studentId} and key=${d.key} and spec->>'type'='Read aloud' and submitted is null and created_at>now()-interval '1 day'`,
    )
  ).rows[0];
  if (!task) return fail('Start a read-aloud exercise.', 404);
  if (task.cached) return Response.json(JSON.parse(String(task.cached)));
  const reference = String(task.prompt).match(/“([^”]+)”/)?.[1];
  if (!reference || Buffer.from(d.pcm, 'base64').length % 2)
    return fail('Invalid recording or text.');
  if (
    !(await consume('speech:' + u.studentId, 15, 86400)) ||
    !(await consume('audio:' + d.key, 1, 30))
  )
    return fail('Speech limit reached. Try later.', 429);
  try {
    const response = await fetch(
      'https://' +
        region +
        '.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed',
      {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
        headers: {
          'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
          'Ocp-Apim-Subscription-Key': key,
          'Pronunciation-Assessment': Buffer.from(
            JSON.stringify({
              ReferenceText: reference,
              GradingSystem: 'HundredMark',
              Granularity: 'Word',
              EnableMiscue: true,
            }),
          ).toString('base64'),
        },
        body: new Uint8Array(waveBuffer(d.pcm, 16000)),
      },
    );
    if (!response.ok) return fail('Speech service unavailable.', 503);
    const result = schema.safeParse(await response.json());
    if (!result.success)
      return fail('Audio could not be assessed. Try a fresh task in a quiet room.', 422);
    const a = result.data.NBest[0],
      report = {
        provider: 'Azure Speech',
        accuracy: a.AccuracyScore,
        fluency: a.FluencyScore,
        completeness: a.CompletenessScore,
        review: a.Words.filter((w) => w.AccuracyScore < 75)
          .map((w) => w.Word)
          .slice(0, 8),
      };
    const saved = await db.execute(
      sql`update assessments set spec=jsonb_set(spec,'{acoustic}',${JSON.stringify(report)}::jsonb) where key=${d.key} and student_id=${u.studentId} and submitted is null returning key`,
    );
    return saved.rows.length ? Response.json(report) : fail('Task already submitted.', 409);
  } catch {
    return fail('Unable to assess speech. No grade was assigned.', 503);
  }
});
