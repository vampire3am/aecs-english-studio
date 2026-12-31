import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { getStudentSession } from '@/lib/auth';
import { guarded } from '@/lib/guard';
import { fail } from '@/lib/practice';
import {
  BAND_ORDER,
  PLACEMENT_POOL,
  computePlacementSummary,
  nextBandIndex,
  selectNextItem,
  type PlacementState,
} from '@/lib/placement';

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start') }).strict(),
  z.object({
    action: z.literal('answer'),
    key: z.string().uuid(),
    answer: z.string().min(1).max(300),
  }).strict(),
  z.object({
    action: z.literal('finish'),
    key: z.string().uuid(),
    writingResponse: z.string().max(3000).optional(),
    speakingTranscript: z.string().max(3000).optional(),
  }).strict(),
]);

function publicQuestion(itemId: string) {
  const found = PLACEMENT_POOL.find((q) => q.id === itemId);
  if (!found) return null;
  return {
    id: found.id,
    band: found.band,
    area: found.area,
    prompt: found.prompt,
    options: found.options,
  };
}

export const POST = guarded('placement', async (req) => {
  const session = await getStudentSession();
  if (!session) return fail('Sign in first.', 401);

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('Invalid placement request.', 400);

  const db = getDb();
  const data = parsed.data;

  if (data.action === 'start') {
    const startBandIndex = 2; // Start neutral at B1
    const first = selectNextItem(startBandIndex, []);
    if (!first) return fail('Placement pool unavailable.', 500);
    const key = randomUUID();
    const state: PlacementState = {
      phase: 'questions',
      targetQuestions: 15,
      currentBandIndex: startBandIndex,
      askedIds: [first.id],
      currentId: first.id,
      turns: [],
    };
    await db.execute(
      sql`insert into assessments(key,student_id,kind,spec) values(${key},${session.studentId},'Placement adaptive',${JSON.stringify(state)}::jsonb)`,
    );
    return Response.json({
      key,
      phase: state.phase,
      step: 1,
      totalSteps: state.targetQuestions,
      question: publicQuestion(first.id),
    });
  }

  const row = (
    await db.execute(
      sql`select spec::text from assessments where key=${data.key} and student_id=${session.studentId} and kind='Placement adaptive'`,
    )
  ).rows[0];
  if (!row) return fail('Placement session not found.', 404);
  const state: PlacementState = JSON.parse(String(row.spec));

  if (data.action === 'answer') {
    if (state.phase !== 'questions') return fail('Questions already completed.', 409);
    const item = PLACEMENT_POOL.find((q) => q.id === state.currentId);
    if (!item) return fail('Question missing.', 500);

    const correct = data.answer.trim() === item.correct;
    state.turns.push({
      id: item.id,
      band: item.band,
      area: item.area,
      answer: data.answer.trim(),
      correct,
    });

    state.currentBandIndex = nextBandIndex(state.currentBandIndex, state.turns);
    if (state.turns.length >= state.targetQuestions) {
      state.phase = 'optional';
      await db.execute(
        sql`update assessments set spec=${JSON.stringify(state)}::jsonb where key=${data.key} and student_id=${session.studentId}`,
      );
      return Response.json({
        key: data.key,
        phase: state.phase,
        step: state.turns.length,
        totalSteps: state.targetQuestions,
        lastFeedback: {
          correct,
          tip: item.tip,
        },
        provisionalBand: BAND_ORDER[state.currentBandIndex],
      });
    }

    const next = selectNextItem(state.currentBandIndex, state.askedIds);
    if (!next) {
      state.phase = 'optional';
      await db.execute(
        sql`update assessments set spec=${JSON.stringify(state)}::jsonb where key=${data.key} and student_id=${session.studentId}`,
      );
      return Response.json({
        key: data.key,
        phase: state.phase,
        step: state.turns.length,
        totalSteps: state.turns.length,
        lastFeedback: { correct, tip: item.tip },
      });
    }

    state.askedIds.push(next.id);
    state.currentId = next.id;
    await db.execute(
      sql`update assessments set spec=${JSON.stringify(state)}::jsonb where key=${data.key} and student_id=${session.studentId}`,
    );
    return Response.json({
      key: data.key,
      phase: state.phase,
      step: state.turns.length + 1,
      totalSteps: state.targetQuestions,
      lastFeedback: { correct, tip: item.tip },
      question: publicQuestion(next.id),
    });
  }

  // finish
  if (state.phase === 'done') {
    return Response.json({
      key: data.key,
      phase: 'done',
      band: state.band,
      strengths: state.strengths,
      gaps: state.gaps,
      writingNote: state.writingNote,
      correct: state.turns.filter((t) => t.correct).length,
      total: state.turns.length,
    });
  }

  const summary = computePlacementSummary(
    state.turns,
    state.currentBandIndex,
    data.writingResponse,
  );
  state.phase = 'done';
  state.writingResponse = data.writingResponse?.trim() || '';
  state.speakingTranscript = data.speakingTranscript?.trim() || '';
  state.band = summary.band;
  state.strengths = summary.strengths;
  state.gaps = summary.gaps;
  state.writingNote = summary.writingNote;

  const resultPayload = {
    title: 'Adaptive English Placement',
    band: summary.band,
    correct: state.turns.filter((t) => t.correct).length,
    total: state.turns.length,
    strengths: summary.strengths,
    gaps: summary.gaps,
    unofficial: true,
  };

  await db.execute(
    sql`with done as (
      update assessments
      set spec=${JSON.stringify(state)}::jsonb,
          result=${JSON.stringify(resultPayload)}::jsonb,
          submitted=now()
      where key=${data.key} and student_id=${session.studentId}
      returning student_id
    )
    update students set band=${summary.band} where id in (select student_id from done)`,
  );

  return Response.json({
    key: data.key,
    phase: 'done',
    band: summary.band,
    strengths: summary.strengths,
    gaps: summary.gaps,
    writingNote: summary.writingNote,
    correct: resultPayload.correct,
    total: resultPayload.total,
  });
});
