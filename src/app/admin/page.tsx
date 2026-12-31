import { Suspense } from 'react';
import { getStudentSession } from '@/lib/auth';

export const metadata = {
  title: 'Staff Operations Console | AECS English Studio',
  robots: { index: false, follow: false },
};
import { getDb } from '@/db';
import { sql, eq } from 'drizzle-orm';
import { students } from '@/db/schema';
import { notFound } from 'next/navigation';
import Workspace from '@/components/Workspace';
import { AdminConsole } from '@/components/AdminConsole';
import { BOOKS_LIBRARY } from '@/data/books';
import { GRAMMAR_TOPICS } from '@/data/curriculum';

async function Reports() {
  const user = await getStudentSession();
  if (!user) notFound();
  const staff = (process.env.STAFF_EMAILS ?? '')
    .toLowerCase()
    .split(',')
    .map((x) => x.trim());
  if (!staff.includes(user.email)) notFound();
  const db = getDb();
  const [row] = await db
    .select({ verified: students.verified })
    .from(students)
    .where(eq(students.id, user.studentId));
  if (!row?.verified) notFound();

  const [securityRes, usageRes, studentsRes] = await Promise.all([
    db.execute(
      sql`select id,action,status,created_at::text as at from audit order by id desc limit 50`,
    ),
    db.execute(
      sql`select feature,model,state,count(*) calls,sum(tokens) tokens,sum(cost) cost from ai_usage where created_at>now()-interval '7 days' group by feature,model,state`,
    ),
    db.execute(sql`select s.id,s.full_name,s.email,s.level,s.xp,s.streak,s.verified,s.blocked,s.last_active_date,
 (select count(*) from assessments a where a.student_id=s.id and submitted is not null) as sessions,
 (select count(*) from question_history q where q.student_id=s.id) as attempts,
 (select round(avg(total_score),1) from exam_results e where e.student_id=s.id) as average,
 (select count(*) from events a where a.student_id=s.id and kind='request' and created_at>now()-interval '24 hours') as requests
 from students s order by s.last_active_date desc nulls last,s.id desc limit 200`),
  ]);

  return (
    <AdminConsole
      students={studentsRes.rows.map((r) => ({
        id: Number(r.id),
        fullName: String(r.full_name),
        email: String(r.email),
        level: String(r.level),
        xp: Number(r.xp ?? 0),
        streak: Number(r.streak ?? 0),
        verified: Boolean(r.verified),
        blocked: Boolean(r.blocked),
        lastActiveDate: r.last_active_date ? String(r.last_active_date) : null,
        sessions: Number(r.sessions ?? 0),
        attempts: Number(r.attempts ?? 0),
        average: r.average == null ? null : Number(r.average),
        requests: Number(r.requests ?? 0),
      }))}
      usage={usageRes.rows.map((r) => ({
        feature: String(r.feature),
        model: String(r.model),
        state: String(r.state),
        calls: Number(r.calls ?? 0),
        tokens: Number(r.tokens ?? 0),
        cost: r.cost == null ? null : Number(r.cost),
      }))}
      security={securityRes.rows.map((r) => ({
        id: Number(r.id),
        at: String(r.at),
        action: String(r.action),
        status: Number(r.status),
      }))}
      books={BOOKS_LIBRARY.map((b) => ({
        slug: b.slug,
        title: b.title,
        chapters: b.chapters.length,
        minAge: b.minAge,
        difficulty: b.difficulty,
      }))}
      topics={GRAMMAR_TOPICS.map((t) => ({
        slug: t.slug,
        title: t.title,
        difficulty: t.difficulty,
        category: t.category,
      }))}
    />
  );
}

export default function Page() {
  return (
    <Workspace>
      <Suspense fallback={<p role="status">Checking staff access…</p>}>
        <Reports />
      </Suspense>
    </Workspace>
  );
}
