import { Suspense } from 'react';
import { getStudentSession } from '@/lib/auth';
import { threshold } from '@/lib/consent';
import { notFound, redirect } from 'next/navigation';
import Workspace from '@/components/Workspace';
import Overview, { destination } from '@/components/Overview';
import { Plan, Words, Notebook, Tutor } from '@/components/Tools';
import Centre from '@/components/Centre';
import { panel } from '@/lib/activity';
import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { listings, lessons } from '@/lib/catalog';
import { exams } from '@/data/journey';
import Link from 'next/link';
type Props = {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string>>;
};
const guides = [
  '',
  'Read one word at a time. Decide if the complete spelling is a real English word. A timed decision lasts five seconds.',
  'Look for the first independent sentence, then connect references. Every correctly adjacent pair earns one practice point.',
  'Compare the figures and summarise key trends in Task 1. Develop a supported position in Task 2.',
  'Write to a specific reader in Task 1. Adjust your tone, address each request and give reasons in the Task 2 essay.',
  'Build an indirect question in sentence order. Then write an email with a clear purpose, request and appropriate closing.',
  'Choose your level and practise four skills. Use the placement screen for a provisional starting point.',
];
async function Section({ params, searchParams }: Props) {
  const u = await getStudentSession();
  if (!u) redirect('/login?next=' + encodeURIComponent('/learn/' + (await params).section));
  const id = u.studentId,
    db = getDb(),
    { section } = await params,
    q = await searchParams,
    offset = (Math.min(10000, Math.max(1, Math.floor(Number(q.page) || 1))) - 1) * 20;
  const pager = (length: number) => (
    <div className="bar">
      {offset > 0 && <Link href={'/learn/' + section + '?page=' + offset / 20}>Previous page</Link>}
      {length > 20 && (
        <Link href={'/learn/' + section + '?page=' + (offset / 20 + 2)}>Next page</Link>
      )}
    </div>
  );
  if (section === 'resources')
    return (
      <>
        <h1>Resources</h1>
        <p>Explore the original workshops and reference material.</p>
        <div className="en-split">
          {[
            ['Reading workshop', '/learn?tab=reading'],
            ['Writing coach', '/learn?tab=writing'],
            ['Speaking and roleplay', '/learn?tab=speaking'],
            ['Listening workshop', '/learn?tab=listening'],
            ['Grammar practice', '/learn?tab=arena'],
            ['Vocabulary and spelling', '/learn?tab=vocab'],
            ['General knowledge check', '/learn?tab=exam'],
            ['Mastery', '/learn?tab=mastery'],
            ['Library', '/library'],
            ['Grammar reference', '/grammar'],
            ['Classroom', '/classes'],
            ['Placement and skills lab', '/lab'],
            ['Scheduled reviews', '/study'],
            ['Previous work', '/history'],
          ].map(([title, to]) => (
            <Link className="box" href={to} key={to}>
              {title} →
            </Link>
          ))}
        </div>
      </>
    );
  if (section === 'notebook') {
    const { rows } = await db.execute(
      sql`select id,entry::text,misses,updated::date::text as day,resolved::int as done from notebook where student_id=${id} order by resolved,misses desc,updated desc,id limit 21 offset ${offset}`,
    );
    return (
      <>
        <Notebook
          notes={rows.slice(0, 20).map((t) => ({
            id: Number(t.id),
            entry: JSON.parse(String(t.entry)),
            day: String(t.day),
            misses: Number(t.misses),
            resolved: !!Number(t.done),
          }))}
        />
        {pager(rows.length)}
      </>
    );
  }
  if (section === 'tutor') {
    const { rows } = await db.execute(
      sql`select question,answer::text from dialogue where student_id=${id} and answer is not null order by id desc limit 12`,
    );
    return (
      <Tutor
        prompt={q.next ? 'What should I practise next and why?' : ''}
        turns={rows
          .reverse()
          .map((t) => ({ question: String(t.question), answer: JSON.parse(String(t.answer)) }))}
      />
    );
  }
  if (section === 'exams')
    return (
      <>
        <h1>Exam preparation</h1>
        <p>
          Original task practice. Timers and feedback help you rehearse individual skills. These are
          not full mock exams or official score predictions.
        </p>
        <div className="en-split">
          {exams.slice(1).map((e, i) => (
            <section className="box" key={e}>
              <small>{listings.filter((t) => t.path === e).length} exercises</small>
              <h2>{e}</h2>
              <p>{guides[i + 1]}</p>
              <div className="en-row">
                <Link href={'/learn/practice?path=' + encodeURIComponent(e)}>Choose a task →</Link>
                {(i === 2 || i === 3) && (
                  <Link
                    href={
                      '/learn/practice?skill=Writing&preset=timed&path=' + encodeURIComponent(e)
                    }
                  >
                    Timed writing pair · 20 + 40 min →
                  </Link>
                )}
              </div>
              <details>
                <summary>Task menu</summary>
                {Array.from(new Set(listings.filter((t) => t.path === e).map((t) => t.type))).map(
                  (type) => (
                    <p key={type}>
                      <Link
                        href={
                          '/learn/practice?item=' +
                          listings.find((t) => t.path === e && t.type === type)?.id
                        }
                      >
                        {type} →
                      </Link>
                    </p>
                  ),
                )}
              </details>
            </section>
          ))}
        </div>
        <p>
          <Link href="/history">Attempt history →</Link>
        </p>
      </>
    );
  const d = await panel(id);
  if (section === 'practice')
    return (
      <Centre
        key={JSON.stringify(q)}
        catalog={listings}
        mic={u.age >= threshold}
        initial={q.item}
        preset={q.preset === 'timed'}
        path={exams.find((e) => e === q.path) || (q.skill ? exams[0] : d.goal.path)}
        skill={q.skill}
      />
    );
  if (section === 'plan') return <Plan data={d} />;
  if (section === 'progress')
    return (
      <>
        <Overview data={d} progress />
        <div className="bar">
          <Link href="/learn/notebook">{d.errors} outstanding corrections →</Link>
          <Link href="/classes">Class assignments →</Link>
          <Link href="/study">Topic accuracy and XP →</Link>
        </div>
      </>
    );
  if (section === 'course') {
    const sequence = listings.filter((q) => q.path === exams[0]),
      next =
        sequence.find((q) => q.level === d.goal.level && !d.completed.includes(q.id)) ||
        sequence.find((q) => !d.completed.includes(q.id));
    return (
      <>
        <h1>Learn English</h1>
        <p>
          Complete each lesson’s activities before moving on. Activity completion tracks practice,
          not certified proficiency.
        </p>
        {next && (
          <section className="spot">
            <h2>Next lesson · {next.name}</h2>
            <Link className="go" href={destination(next.id)}>
              {next.type} →
            </Link>
          </section>
        )}
        <Link href="/lab">Check your starting level →</Link>
        {lessons.map((l) => {
          const tasks = sequence.filter((q) => q.level === l.level);
          return (
            <details key={l.level} className="box" open={next?.level === l.level}>
              <summary>
                {l.level} · {l.title} · {tasks.filter((t) => d.completed.includes(t.id)).length}/
                {tasks.length}
              </summary>
              <p>{l.objective}</p>
              <h3>Language focus</h3>
              <p>
                {l.tip} Key word · {l.word}
              </p>
              {tasks.map((t) => (
                <div className="line bar" key={t.id}>
                  <span>
                    {t.skill} · {t.type}
                  </span>
                  <Link href={destination(t.id)}>
                    {d.completed.includes(t.id) ? 'Completed · retry' : 'Start'} →
                  </Link>
                </div>
              ))}
              <Link href={destination('cefr' + l.prefix + 'r')}>Reading checkpoint →</Link>
            </details>
          );
        })}
      </>
    );
  }
  if (section === 'words') {
    const { rows } = await db.execute(
      sql`select id,card::text,run,(due<=now())::int as ready,due::date::text as next from dictionary where student_id=${id} order by due,id limit 21 offset ${offset}`,
    );
    const daily = await db.execute(
      sql`select count(distinct r.card) n from recalls r join dictionary d on d.id=r.card where d.student_id=${id} and r.created_at>=current_date`,
    );
    return (
      <>
        <Words
          seen={Number(daily.rows[0].n)}
          target={d.goal.words}
          cards={rows.slice(0, 20).map((t) => ({
            id: Number(t.id),
            card: JSON.parse(String(t.card)),
            run: Number(t.run),
            due: !!Number(t.ready),
            next: String(t.next),
          }))}
        />
        {pager(rows.length)}
      </>
    );
  }
  notFound();
}
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p role="status">Loading learning activities…</p>}>
      <Workspace>
        <Section {...props} />
      </Workspace>
    </Suspense>
  );
}
