import { attempt, fail, reward } from '@/lib/practice';
import { getStudentSession } from '@/lib/auth';
import { hashQuestion } from '@/lib/gemini';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
export async function POST(req: Request) {
  const s = await getStudentSession();
  if (!s) return fail('Sign in again.', 401);
  const input = z
    .object({ key: z.string().uuid(), answer: z.string().trim().min(1).max(2000) })
    .safeParse(await req.json().catch(() => null));
  if (!input.success) return fail();
  const { key, answer } = input.data;
  const q = await attempt(s.studentId, 'quiz', key);
  if (!q || (q.answer && q.answer !== answer)) return fail();
  const norm = (v: string) =>
    v
      .trim()
      .toLowerCase()
      .replace(/[.!?]+$/, '')
      .replace(/\s+/g, ' ');
  const isCorrect = norm(answer) === norm(q.correctAnswer),
    points = isCorrect ? 20 : 5;
  const student = await reward(
    s.studentId,
    key,
    points,
    sql`
 history as (insert into question_history(student_id,topic_slug,question_hash,question_text,is_correct,xp_earned)
 select student_id,${q.slug},${hashQuestion(q.prompt)},${q.prompt},${isCorrect},${points} from claimed),
 mastery as (insert into grammar_progress(student_id,topic_slug,category,mastery_score,lessons_completed)
 select student_id,${q.slug},${q.category},${isCorrect ? 15 : 0},1 from claimed
 on conflict(student_id,topic_slug) do update set mastery_score=least(100,grammar_progress.mastery_score+excluded.mastery_score),lessons_completed=grammar_progress.lessons_completed+1,updated_at=now()),
 passed as (update book_progress set quiz_passed=true where student_id in(select student_id from claimed) and book_slug=${q.bookSlug || ''} and ${isCorrect})`,
    !isCorrect,
    JSON.stringify({ ...q, answer }),
  );
  if (!student) {
    const saved = await attempt(s.studentId, 'quiz', key);
    if (saved?.answer !== answer) return fail();
  }
  return Response.json({
    student,
    isCorrect,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
  });
}
