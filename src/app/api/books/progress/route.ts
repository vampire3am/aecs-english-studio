import { guarded } from '@/lib/guard';
import { getStudentSession } from '@/lib/auth';
import { fail, reward } from '@/lib/practice';
import { getDb } from '@/db';
import { events, students } from '@/db/schema';
import { BOOKS_LIBRARY } from '@/data/books';
import { sql, eq } from 'drizzle-orm';
async function handle(req: Request) {
  const s = await getStudentSession();
  if (!s) return fail('Sign in again.', 401);
  const { bookSlug, chaptersCompleted: n } = (await req.json().catch(() => null)) ?? {};
  const b = BOOKS_LIBRARY.find((b) => b.slug === bookSlug && b.minAge <= s.age);
  if (!b || !Number.isInteger(n) || n < 1 || n > b.chapters.length) return fail('Invalid chapter');
  const id = s.studentId,
    key = 'chapter:' + id + ':' + b.slug + ':' + n;
  const db = getDb();
  await db.insert(events).values({ key, studentId: id, kind: 'chapter' }).onConflictDoNothing();
  const student = await reward(
    id,
    key,
    15,
    sql`
 progress as (insert into book_progress(student_id,book_slug,difficulty,chapters_completed)
 select student_id,${b.slug},${b.difficulty},1 from claimed
 on conflict(student_id,book_slug) do update set chapters_completed=book_progress.chapters_completed+1,updated_at=now())`,
  );
  const [r] = await db.select({ xp: students.xp }).from(students).where(eq(students.id, id));
  const { rows } = await db.execute(
    sql`select count(*) as total from events where student_id=${id} and used and key like ${'chapter:' + id + ':' + b.slug + ':%'}`,
  );
  return Response.json({
    ...r,
    student,
    complete: Number(rows[0].total) >= b.chapters.length,
    xpEarned: student ? 15 : 0,
  });
}

export const POST = guarded('books/progress', handle);
