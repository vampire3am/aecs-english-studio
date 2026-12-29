import { guarded } from '@/lib/guard';
import { attempt, fail, reward } from '@/lib/practice';
import { getStudentSession } from '@/lib/auth';
import { hashQuestion } from '@/lib/gemini';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
async function handle(req: Request) {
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
      .normalize('NFKC')
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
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
 scheduled as (insert into reviews(student_id,topic,skill,prompt,solution,difficulty,attempts,correct,run,duration,due)
 select student_id,${q.slug},${q.category},left(${q.prompt}::text,400),${q.correctAnswer},${q.difficulty || 'easy'},1,${Number(isCorrect)},${Number(isCorrect)},extract(epoch from now()-created_at)::int,now()+case when ${isCorrect} then interval '1 day' else interval '10 minutes' end from claimed
 on conflict(student_id,topic,prompt) do update set attempts=reviews.attempts+1,correct=reviews.correct+excluded.correct,
 run=case when excluded.correct=0 then 0 when reviews.due<=now() then reviews.run+1 else reviews.run end,
 duration=reviews.duration+excluded.duration,last=now(),due=case when excluded.correct=0 then now()+interval '10 minutes' when reviews.due>now() then reviews.due else now()+make_interval(days=>least(30,1<<least(5,reviews.run))) end
 returning student_id,run),
 mastery as (insert into grammar_progress(student_id,topic_slug,category,mastery_score,lessons_completed)
 select student_id,${q.slug},${q.category},${isCorrect ? 15 : 0},1 from scheduled
 on conflict(student_id,topic_slug) do update set mastery_score=case when excluded.mastery_score=0 then greatest(0,grammar_progress.mastery_score-12)
 else least(case when (select run from scheduled)>=2 then 100 else greatest(70,grammar_progress.mastery_score) end,grammar_progress.mastery_score+${q.difficulty === 'hard' ? 18 : 12}) end,lessons_completed=grammar_progress.lessons_completed+1,updated_at=now()),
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
    xpEarned: points,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
  });
}

export const POST = guarded('progress/submit', handle);
