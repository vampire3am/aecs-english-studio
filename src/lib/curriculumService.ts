import { sql, eq, asc, and } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  curriculumUnits,
  curriculumLessons,
  curriculumActivities,
  lessonProgress,
  students,
} from '@/db/schema';
import { INITIAL_CURRICULUM_DRAFTS, UNIT_TEST_PASS_PERCENT } from './lessons';
import { matchShortAnswer } from './answer';
import { dayInTimeZone, shiftDay } from './time';
import { dailyProgressSql } from './streak';

type DB = ReturnType<typeof getDb>;

export async function isTeacherOrStaff(db: DB, studentId: number, email?: string | null) {
  const staff =
    !!email &&
    (process.env.STAFF_EMAILS || '')
      .toLowerCase()
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .includes(email.toLowerCase());
  if (staff) return true;
  const r = await db.execute(
    sql`select 1 from members m join students s on s.id=m.student_id where m.student_id=${studentId} and s.verified and m.role in ('teacher','manager') limit 1`,
  );
  return r.rows.length > 0;
}

export async function ensureCurriculumSeeded(db: DB) {
  const existing = await db.select({ id: curriculumUnits.id }).from(curriculumUnits).limit(1);
  if (existing.length) return;

  for (const unitDraft of INITIAL_CURRICULUM_DRAFTS) {
    const [insertedUnit] = await db
      .insert(curriculumUnits)
      .values({
        slug: unitDraft.slug,
        level: unitDraft.level,
        track: unitDraft.track,
        title: unitDraft.title,
        description: unitDraft.description,
        nepaliNotes: unitDraft.nepaliNotes,
        status: 'draft',
        version: 1,
      })
      .onConflictDoNothing()
      .returning();

    const unitRow =
      insertedUnit ||
      (
        await db
          .select()
          .from(curriculumUnits)
          .where(eq(curriculumUnits.slug, unitDraft.slug))
          .limit(1)
      )[0];
    if (!unitRow) continue;

    for (const lessonDraft of unitDraft.lessons) {
      const [insertedLesson] = await db
        .insert(curriculumLessons)
        .values({
          unitId: unitRow.id,
          slug: lessonDraft.slug,
          sortOrder: lessonDraft.sortOrder,
          title: lessonDraft.title,
          goal: lessonDraft.goal,
          warmup: lessonDraft.warmup,
          explanation: lessonDraft.explanation,
          explanationNepali: lessonDraft.explanationNepali,
          audioUrl: lessonDraft.audioUrl,
          workedExample: lessonDraft.workedExample,
          speakingWritingPrompt: lessonDraft.speakingWritingPrompt,
          grammarSlugs: lessonDraft.grammarSlugs,
          status: 'draft',
          version: 1,
        })
        .onConflictDoNothing()
        .returning();

      const lessonRow =
        insertedLesson ||
        (
          await db
            .select()
            .from(curriculumLessons)
            .where(eq(curriculumLessons.slug, lessonDraft.slug))
            .limit(1)
        )[0];
      if (!lessonRow) continue;

      const existingActs = await db
        .select({ id: curriculumActivities.id })
        .from(curriculumActivities)
        .where(eq(curriculumActivities.lessonId, lessonRow.id))
        .limit(1);
      if (existingActs.length) continue;

      const toInsert = [
        ...lessonDraft.guidedPractice.map((item, idx) => ({
          lessonId: lessonRow.id,
          kind: 'guided',
          sortOrder: idx + 1,
          prompt: item.prompt,
          options: item.options,
          answer: item.answer,
          tip: item.tip,
          status: 'draft',
          version: 1,
        })),
        ...lessonDraft.unitTest.map((item, idx) => ({
          lessonId: lessonRow.id,
          kind: 'unit_test',
          sortOrder: idx + 1,
          prompt: item.prompt,
          options: item.options,
          answer: item.answer,
          tip: item.tip,
          status: 'draft',
          version: 1,
        })),
      ];
      if (toInsert.length) {
        await db.insert(curriculumActivities).values(toInsert);
      }
    }
  }
}

export async function listCurriculum(db: DB, studentId: number, includeDrafts = false) {
  await ensureCurriculumSeeded(db);
  const allUnits = await db.select().from(curriculumUnits).orderBy(asc(curriculumUnits.id));
  const units = includeDrafts ? allUnits : allUnits.filter((u) => u.status === 'published');
  const unitIds = new Set(units.map((u) => u.id));

  const allLessons = await db
    .select()
    .from(curriculumLessons)
    .orderBy(asc(curriculumLessons.unitId), asc(curriculumLessons.sortOrder));
  const lessons = allLessons
    .filter((l) => unitIds.has(l.unitId) && (includeDrafts || l.status === 'published'))
    .map((l) => ({
      id: l.id,
      unitId: l.unitId,
      slug: l.slug,
      sortOrder: l.sortOrder,
      title: l.title,
      goal: l.goal,
      warmup: l.warmup,
      explanation: l.explanation,
      explanationNepali: includeDrafts || l.status === 'published' ? l.explanationNepali : '',
      audioUrl: l.audioUrl,
      workedExample: l.workedExample,
      speakingWritingPrompt: l.speakingWritingPrompt,
      grammarSlugs: l.grammarSlugs,
      status: l.status,
      version: l.version,
    }));

  const progress = await db
    .select()
    .from(lessonProgress)
    .where(eq(lessonProgress.studentId, studentId));

  return { units, lessons, progress };
}

export async function getLessonForView(
  db: DB,
  slug: string,
  studentId: number,
  includeDrafts = false,
) {
  await ensureCurriculumSeeded(db);
  const [lesson] = await db
    .select()
    .from(curriculumLessons)
    .where(eq(curriculumLessons.slug, slug))
    .limit(1);
  if (!lesson) return null;

  const [unit] = await db
    .select()
    .from(curriculumUnits)
    .where(eq(curriculumUnits.id, lesson.unitId))
    .limit(1);
  if (!unit) return null;
  if (!includeDrafts && (unit.status !== 'published' || lesson.status !== 'published')) {
    return null;
  }

  const acts = await db
    .select()
    .from(curriculumActivities)
    .where(eq(curriculumActivities.lessonId, lesson.id))
    .orderBy(asc(curriculumActivities.kind), asc(curriculumActivities.sortOrder));

  const mapItem = (a: (typeof acts)[number]) =>
    includeDrafts
      ? {
          id: a.id,
          sortOrder: a.sortOrder,
          prompt: a.prompt,
          options: a.options,
          answer: a.answer,
          tip: a.tip,
        }
      : {
          id: a.id,
          sortOrder: a.sortOrder,
          prompt: a.prompt,
          options: a.options,
        };

  const [prog] = await db
    .select()
    .from(lessonProgress)
    .where(and(eq(lessonProgress.studentId, studentId), eq(lessonProgress.lessonSlug, lesson.slug)))
    .limit(1);

  return {
    unit: {
      id: unit.id,
      slug: unit.slug,
      level: unit.level,
      track: unit.track,
      title: unit.title,
      status: unit.status,
    },
    lesson: {
      id: lesson.id,
      slug: lesson.slug,
      sortOrder: lesson.sortOrder,
      title: lesson.title,
      goal: lesson.goal,
      warmup: lesson.warmup,
      explanation: lesson.explanation,
      explanationNepali: lesson.explanationNepali,
      audioUrl: lesson.audioUrl,
      workedExample: lesson.workedExample,
      speakingWritingPrompt: lesson.speakingWritingPrompt,
      grammarSlugs: lesson.grammarSlugs,
      status: lesson.status,
      version: lesson.version,
    },
    guidedPractice: acts.filter((a) => a.kind === 'guided').map(mapItem),
    unitTest: acts.filter((a) => a.kind === 'unit_test').map(mapItem),
    progress: prog
      ? {
          stage: prog.stage,
          guidedScore: prog.guidedScore,
          unitTestScore: prog.unitTestScore,
          passed: prog.passed,
          productionResponse: prog.productionResponse,
          spacedReviewDue: prog.spacedReviewDue ? prog.spacedReviewDue.toISOString() : null,
        }
      : null,
  };
}

export async function gradeLessonActivities(
  db: DB,
  studentId: number,
  lessonSlug: string,
  kind: 'guided' | 'unit_test',
  answers: string[],
  timeZone = 'Asia/Kathmandu',
) {
  const [lesson] = await db
    .select()
    .from(curriculumLessons)
    .where(eq(curriculumLessons.slug, lessonSlug))
    .limit(1);
  if (!lesson) return null;
  const [unit] = await db
    .select()
    .from(curriculumUnits)
    .where(eq(curriculumUnits.id, lesson.unitId))
    .limit(1);
  if (!unit || unit.status !== 'published' || lesson.status !== 'published') return null;

  const items = await db
    .select()
    .from(curriculumActivities)
    .where(and(eq(curriculumActivities.lessonId, lesson.id), eq(curriculumActivities.kind, kind)))
    .orderBy(asc(curriculumActivities.sortOrder));

  const results = items.map((item, i) => {
    const submitted = answers[i] ?? '';
    const ok = matchShortAnswer(submitted, [item.answer]);
    return {
      id: item.id,
      correct: ok,
      tip: item.tip,
      submitted,
      expected: kind === 'guided' ? item.answer : ok ? item.answer : undefined,
    };
  });
  const score = results.filter((r) => r.correct).length;
  const total = items.length || 1;
  const percent = Math.round((score / total) * 100);
  const passed = kind === 'unit_test' ? percent >= UNIT_TEST_PASS_PERCENT : false;
  const dueDateStr = shiftDay(dayInTimeZone(timeZone), passed ? 2 : 1);
  const dueAt = new Date(dueDateStr + 'T03:00:00Z');

  if (kind === 'guided') {
    await db.execute(sql`
      insert into lesson_progress(student_id, lesson_slug, stage, guided_score, updated_at)
      values(${studentId}, ${lessonSlug}, 'production', ${percent}, now())
      on conflict(student_id, lesson_slug) do update set
        guided_score = greatest(lesson_progress.guided_score, excluded.guided_score),
        stage = case when lesson_progress.stage in ('goal','warmup','explanation','example','guided') then 'production' else lesson_progress.stage end,
        updated_at = now()
    `);
  } else {
    await db.execute(sql`
      insert into lesson_progress(student_id, lesson_slug, stage, unit_test_score, passed, spaced_review_due, updated_at)
      values(${studentId}, ${lessonSlug}, ${passed ? 'review' : 'unit_test'}, ${percent}, ${passed}, ${dueAt}, now())
      on conflict(student_id, lesson_slug) do update set
        unit_test_score = greatest(lesson_progress.unit_test_score, excluded.unit_test_score),
        passed = lesson_progress.passed or excluded.passed,
        stage = case when excluded.passed then 'review' else lesson_progress.stage end,
        spaced_review_due = ${dueAt},
        updated_at = now()
    `);
    await db
      .update(students)
      .set(dailyProgressSql(passed ? 25 : 5, false))
      .where(eq(students.id, studentId));
  }

  return {
    kind,
    score,
    total,
    percent,
    passed,
    passThreshold: UNIT_TEST_PASS_PERCENT,
    spacedReviewDue: dueDateStr,
    results,
  };
}
