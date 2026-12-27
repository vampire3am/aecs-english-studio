import { guarded } from '@/lib/guard';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { attempt, reward, fail } from '@/lib/practice';
import { getStudentSession } from '@/lib/auth';
import type { ExamQuestion } from '../generate/route';

async function handle(req: Request) {
  const s = await getStudentSession();
  if (!s) return fail('Sign in again.', 401);
  const body = z
    .object({ key: z.string().uuid(), answers: z.array(z.string().max(1500)).length(20) })
    .safeParse(await req.json().catch(() => null));
  if (!body.success) return fail();
  const { key, answers } = body.data;
  const stored = await attempt(s.studentId, 'exam', key);
  const questions: ExamQuestion[] = stored?.questions;
  if (stored?.answers && JSON.stringify(stored.answers) !== JSON.stringify(answers))
    return fail('This test has already been graded.');
  if (!questions || questions.some((q, i) => !q.options.includes(answers[i]))) return fail();
  const sections = { grammar: 0, structure: 0, vocab: 0, reading: 0, exam_prep: 0 };
  let total = 0;
  questions.forEach((q, i) => {
    if (q.correctAnswer === answers[i]) {
      sections[q.domain]++;
      total++;
    }
  });
  const student = await reward(
    s.studentId,
    key,
    total * 5,
    sql`
 saved as (insert into exam_results(student_id,total_score,grammar_score,structure_score,vocab_score,reading_score,exam_prep_score,details)
 select student_id,${total},${sections.grammar},${sections.structure},${sections.vocab},${sections.reading},${sections.exam_prep}  ,${JSON.stringify({ questions, answers, sections, duration: Date.now() - stored.started, version: 1 })}::jsonb from claimed)`,
    false,
    JSON.stringify({ questions, answers }),
  );
  if (!student) {
    const saved = await attempt(s.studentId, 'exam', key);
    if (JSON.stringify(saved?.answers) !== JSON.stringify(answers)) return fail();
  }
  return Response.json({ student, total, sections, questions });
}

export const POST = guarded('exam/submit', handle);
