import { Suspense } from 'react';
import { getStudentSession } from '@/lib/auth';
import { getDb } from '@/db';
import { sql, eq } from 'drizzle-orm';
import { students } from '@/db/schema';
import { notFound } from 'next/navigation';
import { Header, Footer, Title } from '@/components/Site';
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
  const { rows } = await db.execute(sql`select s.id,s.full_name,s.level,s.xp,s.last_active_date,
 (select count(*) from question_history q where q.student_id=s.id) as attempts,
 (select round(avg(total_score),1) from exam_results e where e.student_id=s.id) as average,
 (select count(*) from events a where a.student_id=s.id and kind='request' and created_at>now()-interval '24 hours') as requests
 from students s order by s.last_active_date desc nulls last,s.id desc limit 200`);
  return (
    <>
      <Title label="Staff reports" title="Learning activity.">
        Up to 200 recently active students. Practice requests include offline responses. The test
        column shows mean scores out of 20.
      </Title>
      <div className="overflow-auto">
        <table className="w-full text-left whitespace-nowrap">
          <thead>
            <tr>
              {[
                'Student',
                'Level',
                'XP',
                'Last active',
                'Questions',
                'Tests',
                'Requests · 24h',
              ].map((t) => (
                <th className="p-3" key={t}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr className="border-t border-slate-200" key={String(r.id)}>
                {[
                  'full_name',
                  'level',
                  'xp',
                  'last_active_date',
                  'attempts',
                  'average',
                  'requests',
                ].map((k) => (
                  <td className="p-3" key={k}>
                    {String(r[k] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="sheet mt-8">
        <h2>Course inventory</h2>
        <details>
          <summary>{BOOKS_LIBRARY.length} books</summary>
          {BOOKS_LIBRARY.map((b) => (
            <p key={b.slug}>
              {b.title} · {b.chapters.length} chapters · {b.minAge}+
            </p>
          ))}
        </details>
        <details>
          <summary>{GRAMMAR_TOPICS.length} grammar topics</summary>
          {GRAMMAR_TOPICS.map((t) => (
            <p key={t.slug}>
              {t.title} · {t.difficulty}
            </p>
          ))}
        </details>
      </section>
    </>
  );
}
export default function Page() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Suspense fallback="Checking access…">
          <Reports />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
