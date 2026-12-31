import { z } from 'zod';
import { eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { getStudentSession } from '@/lib/auth';
import { guarded } from '@/lib/guard';
import { fail } from '@/lib/practice';
import { curriculumLessons, curriculumUnits, lessonProgress } from '@/db/schema';
import {
  getLessonForView,
  gradeLessonActivities,
  isTeacherOrStaff,
  listCurriculum,
} from '@/lib/curriculumService';
import { safeTimeZone } from '@/lib/time';

export async function GET(req: Request) {
  const session = await getStudentSession();
  if (!session) return fail('Sign in first.', 401);

  const db = getDb();
  const url = new URL(req.url);
  const scope = url.searchParams.get('scope');
  const lessonSlug = url.searchParams.get('lesson');

  const canReview = await isTeacherOrStaff(db, session.studentId, session.email);
  if (scope === 'review') {
    if (!canReview) return fail('Teacher or staff access required.', 403);
    const data = await listCurriculum(db, session.studentId, true);
    return Response.json(data);
  }

  if (lessonSlug) {
    const detail = await getLessonForView(db, lessonSlug, session.studentId, canReview && url.searchParams.get('preview') === 'draft');
    if (!detail) return fail('Lesson not found or not yet published.', 404);
    return Response.json(detail);
  }

  const data = await listCurriculum(db, session.studentId, false);
  return Response.json(data);
}

const postSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('saveStage'),
    lessonSlug: z.string().min(1).max(120),
    stage: z.enum(['goal', 'warmup', 'explanation', 'example', 'guided', 'production', 'unit_test', 'review']),
  }),
  z.object({
    action: z.literal('saveProduction'),
    lessonSlug: z.string().min(1).max(120),
    response: z.string().trim().min(5).max(4000),
  }),
  z.object({
    action: z.literal('checkGuided'),
    lessonSlug: z.string().min(1).max(120),
    answers: z.array(z.string().max(400)).min(1).max(12),
  }),
  z.object({
    action: z.literal('submitUnitTest'),
    lessonSlug: z.string().min(1).max(120),
    answers: z.array(z.string().max(400)).min(1).max(15),
  }),
  z.object({ action: z.literal('approveUnit'), unitId: z.number().int().positive() }),
  z.object({ action: z.literal('rejectUnit'), unitId: z.number().int().positive() }),
  z.object({ action: z.literal('approveLesson'), lessonId: z.number().int().positive() }),
  z.object({ action: z.literal('rejectLesson'), lessonId: z.number().int().positive() }),
  z.object({ action: z.literal('resetDraftLesson'), lessonId: z.number().int().positive() }),
  z.object({
    action: z.literal('editLesson'),
    lessonId: z.number().int().positive(),
    title: z.string().trim().min(2).max(180),
    goal: z.string().trim().min(2).max(1000),
    explanation: z.string().trim().min(10).max(4000),
    explanationNepali: z.string().trim().max(4000),
    workedExample: z.string().trim().min(5).max(2000),
    speakingWritingPrompt: z.string().trim().min(5).max(2000),
  }),
]);

export const POST = guarded('curriculum', async (req) => {
  const session = await getStudentSession();
  if (!session) return fail('Sign in first.', 401);

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('Invalid curriculum request.', 400);
  const d = parsed.data;
  const db = getDb();

  if (
    d.action === 'approveUnit' ||
    d.action === 'rejectUnit' ||
    d.action === 'approveLesson' ||
    d.action === 'rejectLesson' ||
    d.action === 'resetDraftLesson' ||
    d.action === 'editLesson'
  ) {
    const canReview = await isTeacherOrStaff(db, session.studentId, session.email);
    if (!canReview) return fail('Only teachers or staff can review curriculum.', 403);

    if (d.action === 'approveUnit' || d.action === 'rejectUnit') {
      const nextStatus = d.action === 'approveUnit' ? 'published' : 'rejected';
      await db
        .update(curriculumUnits)
        .set({
          status: nextStatus,
          reviewerId: session.studentId,
          version: sql`${curriculumUnits.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(curriculumUnits.id, d.unitId));
      return Response.json({ ok: true, status: nextStatus });
    }

    if (d.action === 'approveLesson' || d.action === 'rejectLesson' || d.action === 'resetDraftLesson') {
      const nextStatus =
        d.action === 'approveLesson'
          ? 'published'
          : d.action === 'rejectLesson'
            ? 'rejected'
            : 'draft';
      await db
        .update(curriculumLessons)
        .set({
          status: nextStatus,
          reviewerId: session.studentId,
          version: sql`${curriculumLessons.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(curriculumLessons.id, d.lessonId));
      return Response.json({ ok: true, status: nextStatus });
    }

    await db
      .update(curriculumLessons)
      .set({
        title: d.title,
        goal: d.goal,
        explanation: d.explanation,
        explanationNepali: d.explanationNepali,
        workedExample: d.workedExample,
        speakingWritingPrompt: d.speakingWritingPrompt,
        authorId: session.studentId,
        version: sql`${curriculumLessons.version} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(curriculumLessons.id, d.lessonId));
    return Response.json({ ok: true });
  }

  if (d.action === 'saveStage') {
    await db
      .insert(lessonProgress)
      .values({
        studentId: session.studentId,
        lessonSlug: d.lessonSlug,
        stage: d.stage,
      })
      .onConflictDoUpdate({
        target: [lessonProgress.studentId, lessonProgress.lessonSlug],
        set: { stage: d.stage, updatedAt: new Date() },
      });
    return Response.json({ ok: true, stage: d.stage });
  }

  if (d.action === 'saveProduction') {
    await db
      .insert(lessonProgress)
      .values({
        studentId: session.studentId,
        lessonSlug: d.lessonSlug,
        stage: 'unit_test',
        productionResponse: d.response,
      })
      .onConflictDoUpdate({
        target: [lessonProgress.studentId, lessonProgress.lessonSlug],
        set: {
          stage: 'unit_test',
          productionResponse: d.response,
          updatedAt: new Date(),
        },
      });
    return Response.json({ ok: true, stage: 'unit_test' });
  }

  const studentRow = (
    await db.execute(sql`select time_zone from students where id=${session.studentId}`)
  ).rows[0];
  const tz = safeTimeZone(
    studentRow?.time_zone ? String(studentRow.time_zone) : undefined,
  );
  const graded = await gradeLessonActivities(
    db,
    session.studentId,
    d.lessonSlug,
    d.action === 'checkGuided' ? 'guided' : 'unit_test',
    d.answers,
    tz,
  );
  if (!graded) return fail('Published lesson not found.', 404);
  return Response.json(graded);
});
