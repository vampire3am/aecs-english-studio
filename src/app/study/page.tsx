import { Header, Footer, Title } from '@/components/Site';
import Study from '@/components/Study';

export const metadata = {
  title: 'Study Reviews & Accuracy | AECS English Studio',
  robots: { index: false, follow: false },
};
import { getStudentSession } from '@/lib/auth';
import { getDb } from '@/db';
import { sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
async function Plan() {
  const user = await getStudentSession();
  if (!user) redirect('/login');
  const id = user.studentId,
    db = getDb();
  const [p, q, m, a] = await Promise.all([
    db.execute(
      sql`select level,band,track,goal,streak,xp,hearts,(select count(*) from events where student_id=${id} and used and points>0 and claimed_at>=now()-interval '7 days') recent,(select count(*) from reviews where student_id=${id} and due<=now()) due from students where id=${id}`,
    ),
    db.execute(
      sql`select id,prompt,skill from reviews where student_id=${id} and due<=now() order by due limit 8`,
    ),
    db.execute(
      sql`select topic,skill,attempts,correct,run,duration, due::date as next from reviews where student_id=${id} order by attempts-correct desc,last desc limit 8`,
    ),
    db.execute(
      sql`select kind,points,claimed_at::date as day from events where student_id=${id} and points>0 order by claimed_at desc limit 15`,
    ),
  ]);
  const s = p.rows[0],
    goal = Number(s.goal),
    recent = Number(s.recent);
  const skills = await db.execute(
    sql`select kind,count(*) as attempts, sum((result->>'correct')::int) as points,sum((result->>'total')::int) as possible from assessments where student_id=${id} and submitted is not null group by kind`,
  );
  return (
    <>
      <Title label="My study plan" title={String(s.track) + ' · ' + String(s.band || s.level)}>
        {recent} of {goal} rewarded activities over seven days · {String(s.due)} due ·{' '}
        {String(s.streak)} day streak · {String(s.xp)} XP
      </Title>
      <nav className="flex flex-wrap gap-5 font-bold text-blue-800 mb-6">
        <Link href="/learn">Studio</Link>
        <Link href="/lab">Placement and tests</Link>
        <Link href="/history">Review results</Link>
        <Link href="/classes">Classes</Link>
      </nav>
      <section className="sheet">
        <h2>{recent >= goal ? 'Weekly goal achieved' : 'Today’s practice'}</h2>
        <p>
          {Number(s.due)
            ? 'Start with a due review, then practise your weakest topic below.'
            : s.band
              ? 'Choose a new reading passage and summarise it in your own words.'
              : 'Start with a short placement task in the assessment studio.'}
        </p>
        <progress
          className="w-full mt-4"
          aria-label="Weekly goal"
          value={Math.min(goal, recent)}
          max={goal}
        />
      </section>
      <section className="sheet">
        <h2>Assessment evidence</h2>
        {['Reading', 'Writing', 'Listening', 'Speaking'].map((skill) => {
          const t = skills.rows.find((r) => r.kind === skill);
          return (
            <p key={skill}>
              {skill} ·{' '}
              {t
                ? String(t.attempts) +
                  ' submitted' +
                  (Number(t.possible)
                    ? ' · ' + t.points + ' / ' + t.possible + ' correct'
                    : ' · see feedback in history')
                : 'No assessments yet'}
            </p>
          );
        })}
        <h3>Focus topics</h3>
        {!m.rows.length && <p>Your first answered quiz will appear here.</p>}
        {m.rows.map((r, i) => (
          <p key={i}>
            {String(r.topic)} · {String(r.correct)}/{String(r.attempts)} correct · {String(r.run)}{' '}
            consecutive recalls · review {String(r.next)}
          </p>
        ))}
        <details>
          <summary>Recent XP</summary>
          {a.rows.map((r, i) => (
            <p key={i}>
              {String(r.day)} · {String(r.kind)} +{String(r.points)}
            </p>
          ))}
        </details>
      </section>
      <Study
        goal={goal}
        track={String(s.track)}
        due={q.rows.map((t) => ({
          id: Number(t.id),
          prompt: String(t.prompt),
          skill: String(t.skill),
        }))}
      />
    </>
  );
}
export default function Page() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Suspense fallback="Loading practice…">
          <Plan />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
