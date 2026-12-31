import { z } from 'zod';
import { getStudentSession } from '@/lib/auth';
import { sql, desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { dialogue, goals, dictionary } from '@/db/schema';
import { guarded } from '@/lib/guard';
import { fail } from '@/lib/practice';
import { listings } from '@/lib/catalog';
import { panel, schedule } from '@/lib/activity';
import { structured, version, model } from '@/lib/provider';
import { bands, skills, exams, today } from '@/data/journey';
const date = z.iso.date(),
  brief = z.string().trim().max(200),
  item = z.number().int().positive();
const input = z.discriminatedUnion('action', [
  z.object({ action: z.literal('insight') }).strict(),
  z.object({
    action: z.literal('plan'),
    path: z.enum(exams),
    level: z.enum([...bands, 'Level not set']).default('Level not set'),
    target: brief,
    date: z.union([date, z.literal('')]),
    minutes: z.coerce.number().int().min(5).max(180),
    days: z.coerce.number().int().min(1).max(7),
    words: z.coerce.number().int().min(1).max(50),
    strong: z.enum(skills),
    weak: z.enum([...skills, 'All skills']),
  }),
  z.object({
    action: z.literal('change'),
    uid: z.string().uuid(),
    state: z.enum(['Skipped', 'Planned']),
    day: date,
  }),
  z.object({
    action: z.literal('word'),
    word: brief.min(1).max(70),
    meaning: brief.min(1),
    pos: brief,
    level: z.enum([...bands, 'Level not set']).default('Level not set'),
    synonyms: brief,
    opposites: brief,
    phrase: brief,
    example: brief,
    notes: brief,
    collection: brief,
  }),
  z.object({ action: z.literal('recall'), item, answer: brief.min(1) }),
  z.object({ action: z.literal('archive'), item }),
  z.object({
    action: z.literal('ask'),
    key: z.string().uuid(),
    question: z.string().trim().min(2).max(1200),
    explainInNepali: z.boolean().optional(),
  }),
]);
export const POST = guarded('journey', async (req) => {
  const u = await getStudentSession();
  if (!u) return fail('Sign in again.', 401);
  const inputData = input.safeParse(await req.json());
  if (!inputData.success) return fail('Check the requested values.');
  const d = inputData.data,
    id = u.studentId,
    db = getDb();
  if (d.action === 'plan') {
    if (d.date && d.date < today()) return fail('Choose a future exam date.');
    const p = await panel(id),
      plan = schedule(d, p.weak, p.errors, p.due, p.passed);
    await db
      .insert(goals)
      .values({ studentId: id, preferences: d, plan })
      .onConflictDoUpdate({
        target: goals.studentId,
        set: { preferences: d, plan, updated: new Date() },
      });
    return Response.json({ message: 'Weekly plan saved.' });
  }
  if (d.action === 'change') {
    if (d.state === 'Planned' && d.day < today()) return fail('Choose today or a future day.');
    const saved = await db.execute(
      sql`update learning_goals set plan=(select jsonb_agg(case when t->>'uid'=${d.uid} then t||${JSON.stringify({ day: d.day, state: d.state })}::jsonb else t end) from jsonb_array_elements(plan)t),updated=now() where student_id=${id} and exists(select 1 from jsonb_array_elements(plan)t where t->>'uid'=${d.uid} and t->>'state'<>'Done') returning student_id`,
    );
    return saved.rows.length
      ? Response.json({ message: 'Calendar updated.' })
      : fail('Refresh the plan.', 409);
  }
  if (d.action === 'word') {
    await db
      .insert(dictionary)
      .values({ studentId: id, word: d.word.toLowerCase(), card: d })
      .onConflictDoUpdate({ target: [dictionary.studentId, dictionary.word], set: { card: d } });
    return Response.json({ message: 'Word saved.' });
  }
  if (d.action === 'recall') {
    const r =
      await db.execute(sql`with checked as(update dictionary set run=case when word=lower(${d.answer}) then run+1 else 0 end,due=now()+case when word=lower(${d.answer}) then make_interval(days=>least(30,1<<least(run,5))) else interval '10 minutes' end where id=${d.item} and student_id=${id} and due<=now() returning id,word,run),
log as(insert into recalls(card,correct) select id,run>0 from checked),completed as(${complete(id, 'words')})
select word,run from checked`);
    if (!r.rows.length) return fail('This card is not due.', 409);

    return Response.json({
      message: Number(r.rows[0].run)
        ? 'Correct. Your review interval has increased.'
        : 'Answer · ' + r.rows[0].word + '. Review in ten minutes.',
    });
  }
  if (d.action === 'archive') {
    const r = await db.execute(
      sql`with checked as(update notebook set resolved=true where not resolved and id=${d.item} and student_id=${id} and entry ? 'review' returning id),completed as(${complete(id, 'notebook')}) select id from checked`,
    );
    if (!r.rows.length) return fail('Retry the original question to clear this note.', 409);

    return Response.json({ message: 'Feedback reviewed.' });
  }
  if (d.action === 'insight') {
    const p = await panel(id);
    const candidates = p.plan.flatMap((t) => {
      const q = listings.find((q) => q.id === t.ref);
      const m = p.stats.find((m) => m.skill === q?.skill);
      if (!q || !m || (!m.total && !m.graded) || t.day > today() || t.state !== 'Planned')
        return [];
      return [
        {
          item: q.id,
          name: q.name,
          skill: q.skill,
          evidence: m.total
            ? q.skill +
              ' · ' +
              m.points +
              ' of ' +
              m.total +
              ' objective points across saved attempts.'
            : q.skill + ' · ' + m.rubric + ' / 4 across ' + m.graded + ' text reviews.',
        },
      ];
    });
    if (!candidates.length)
      return fail('Complete graded practice in a skill still due on your plan first.', 409);
    try {
      const { index } = await structured(
        'insight',
        'Choose one due task using only saved results and feedback. Prioritise missed questions and lower rubric marks. Return JSON with zero-based index. ' +
          JSON.stringify({
            candidates,
            focus: p.weak,
            target: p.goal.target,
            minutes: p.goal.minutes,
            path: p.goal.path,
            level: p.goal.level,
            recent: p.recent,
          }),
        z.object({
          index: z
            .number()
            .int()
            .min(0)
            .max(candidates.length - 1),
        }),
      );
      return Response.json(candidates[index]);
    } catch {
      return fail('Use your daily plan now or retry this recommendation shortly.', 503);
    }
  }
  const key = id + '-' + d.key;
  const old = await db.select().from(dialogue).where(eq(dialogue.key, key));
  if (old.length)
    return old[0].answer ? Response.json(old[0].answer) : fail('Still processing.', 409);
  const [p, history, notes, activeLesson] = await Promise.all([
    panel(id),
    db
      .select()
      .from(dialogue)
      .where(eq(dialogue.studentId, id))
      .orderBy(desc(dialogue.id))
      .limit(12),
    db.execute(
      sql`select entry->>'skill' skill,entry->>'name' topic,entry->>'prompt' prompt,misses from notebook where student_id=${id} and not resolved order by misses desc, updated desc limit 6`,
    ),
    db.execute(
      sql`select lesson_slug, stage, guided_score, unit_test_score, passed from lesson_progress where student_id=${id} order by updated_at desc limit 1`,
    ),
  ]);
  const created = await db
    .insert(dialogue)
    .values({ studentId: id, key, question: d.question })
    .onConflictDoNothing()
    .returning();
  if (!created.length) return fail('Already processing.', 409);
  try {
    const metadata = { model };
    const nepaliNote = d.explainInNepali
      ? ' Also explain the core grammar or vocabulary point clearly in simple Nepali (Devanagari script) alongside English examples inside lesson or followUp so a Nepali learner grasps the nuance immediately.'
      : '';
    const answer = await structured(
      'tutor',
      'Act as a supportive English teacher. Answer directly in the first sentence. For simple questions keep the lesson under 110 words. Use the student level, current structured lesson, latest question, previous 12 turns, available tasks and recent mistakes. Give one worked example, explain any correction, propose targeted practice and ask one follow-up.' +
        nepaliNote +
        ' For next activity explain the strongest evidence or say there is none. Return JSON with strings lesson, exercise, followUp. ' +
        JSON.stringify({
          goal: p.goal,
          currentLesson: activeLesson.rows[0] || null,
          stats: p.stats,
          recent: p.recent,
          plan: p.plan.filter((t) => t.state === 'Planned' && t.day <= today(p.timeZone)).slice(0, 4),
          notes: notes.rows,
          history: history.reverse().map(({ question, answer }) => ({ question, answer })),
          explainInNepali: !!d.explainInNepali,
          question: d.question,
        }),
      z.object({
        lesson: z.string().min(1).max(4000),
        exercise: z.string().min(1).max(1500),
        followUp: z.string().min(1).max(800),
      }),
      undefined,
      metadata,
    );
    const result = { ...answer, model: metadata.model, version };
    await db.update(dialogue).set({ answer: result }).where(eq(dialogue.key, key));
    return Response.json(result);
  } catch {
    await db.delete(dialogue).where(eq(dialogue.key, key));
    return fail(
      'Your question is still here. Send it again in a moment or open a study guide.',
      503,
    );
  }
});
function complete(id: number, ref: string) {
  return sql`update learning_goals set plan=(select jsonb_agg(case when t->>'uid'=(select v->>'uid' from jsonb_array_elements(plan)v where v->>'ref'=${ref} and v->>'state'='Planned' and v->>'day'<=(now() AT TIME ZONE coalesce((select time_zone from students where id=${id}), 'Asia/Kathmandu'))::date::text order by v->>'day' limit 1) then t||'{\"state\":\"Done\"}'::jsonb else t end) from jsonb_array_elements(plan)t) where student_id=${id} and exists(select 1 from checked)`;
}
