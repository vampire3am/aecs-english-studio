import { guarded } from '@/lib/guard';
import { fail } from '@/lib/practice';
import { getStudentSession } from '@/lib/auth';
import { runs } from '@/db/schema';
import { getDb } from '@/db';
import { generate, structured, model, version } from '@/lib/provider';
import { build, place } from '@/lib/bank';
import { paths, type Track } from '@/data/paths';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { threshold } from '@/lib/consent';
const input = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('start'),
      track: z.enum(Object.keys(paths) as [Track, ...Track[]]),
      skill: z.enum(['Reading', 'Listening', 'Speaking', 'Writing', 'Placement']),
      variant: z.number().int().min(0).max(10),
    })
    .strict(),
  z
    .object({
      action: z.literal('submit'),
      key: z.string().uuid(),
      answers: z.array(z.string().max(500)).max(12),
      response: z.string().trim().max(6000),
    })
    .strict(),
]);
function wav(data: string) {
  const audio = Buffer.from(data, 'base64');
  if (audio.length < 1000 || audio.length > 2800000) throw Error('Invalid recording');
  const h = Buffer.alloc(44);
  h.write('RIFF');
  h.writeUInt32LE(36 + audio.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(24000, 24);
  h.writeUInt32LE(48000, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(audio.length, 40);
  return 'data:audio/wav;base64,' + Buffer.concat([h, audio]).toString('base64');
}
const criterion = z.number().int().min(0).max(4);
const grading = z.object({
  task: criterion,
  organisation: criterion,
  grammar: criterion,
  vocabulary: criterion,
  evidence: z.string().min(1),
  revision: z.string().min(1),
});
export const POST = guarded('assessment', async (req) => {
  const user = await getStudentSession();
  if (!user) return fail('Sign in again.', 401);
  const parsed = input.safeParse(await req.json());
  if (!parsed.success) return fail('Check your answers.');
  const d = parsed.data,
    id = user.studentId,
    db = getDb();
  if (d.action === 'start') {
    const spec = build(d.skill, d.track, d.variant);
    let audio;
    if (spec.script) {
      try {
        audio = wav(
          await generate(
            'listening',
            'Read the script exactly in ' +
              spec.direction +
              '. Do not read speaker labels. ' +
              spec.script,
            true,
          ),
        );
      } catch {
        return fail(
          'Audio generation unavailable. Use Listening Lab for transcript practice.',
          503,
        );
      }
    }
    const key = crypto.randomUUID(),
      started = Date.now();
    await db.insert(runs).values({ key, studentId: id, kind: d.skill, spec: { ...spec, started } });
    const { title, skill, passage, track, prompt, items, picture, criteria } = spec;
    return Response.json({
      title,
      skill,
      track,
      prompt,
      picture,
      passage,
      audio,
      key,
      questions: items.map(({ text, options }) => ({ text, options })),
      criteria,
      ends: started + spec.minutes * 60000,
    });
  }
  const [row] = (
    await db.execute(
      sql`select spec::text,result::text from assessments where student_id=${id} and key=${d.key}`,
    )
  ).rows;
  if (!row) return fail('Unknown assessment.', 404);
  if (row.result) return Response.json(JSON.parse(String(row.result)));
  const spec = JSON.parse(String(row.spec)) as ReturnType<typeof build> & { started: number };
  const seconds = Math.max(1, Math.round((Date.now() - spec.started) / 1000));
  if (seconds > spec.minutes * 60) return fail('Time expired. Start a fresh task.', 410);
  if (
    spec.items.length !== d.answers.length ||
    spec.items.some((item, i) => !item.options.includes(d.answers[i]))
  )
    return fail('Answer every question.');
  const right = spec.items.map((item, i) => item.answer === d.answers[i]);
  const band = spec.skill === 'Placement' ? place(right) : undefined;
  let rubric;
  if (!right.length) {
    if (d.response.length < 10) return fail('Provide a longer response.');
    if (user.age >= threshold)
      try {
        rubric = await structured(
          'rubric',
          'Assess a learner response using only the text. No pronunciation or acoustic claims. Return JSON with integer task,organisation,grammar,vocabulary (0 absent,1 limited,2 partial,3 effective,4 consistent), strings evidence and revision with concrete examples. ' +
            JSON.stringify({
              prompt: spec.prompt,
              criteria: spec.criteria,
              passage: spec.passage,
              response: d.response,
            }),
          grading,
        );
      } catch {
        console.warn('Rubric unavailable');
      }
  }
  const result = {
    skill: spec.skill,
    title: spec.title,
    track: spec.track,
    seconds,
    answers: d.answers,
    response: d.response,
    transcript: spec.script,
    items: spec.items,
    band,
    correct: right.filter(Boolean).length,
    total: right.length,
    wpm:
      spec.passage && spec.skill === 'Reading'
        ? Math.round((spec.passage.split(/\s+/).length * 60) / seconds)
        : undefined,
    rubric,
    model: rubric ? model : undefined,
    version,
  };
  const saved =
    await db.execute(sql`with done as(update assessments set result=${JSON.stringify(result)}::jsonb,submitted=now() where key=${d.key} and student_id=${id} and result is null returning student_id),
 placement as(update students set band=coalesce(band,${band ?? null}) where id in(select student_id from done) and ${!!band} returning id)
 select student_id from done`);
  if (!saved.rows.length) return fail('Already graded. Check history.', 409);
  return Response.json(result);
});
