import { PageReady } from '@/components/LearningSession';
import CourseMap from '@/components/CourseMap';
import { ResourceIcon } from '@/components/SkillIcon';
import StudioHeader from '@/components/StudioHeader';
import { LearningLoader } from '@/components/LearningLoader';
import Rehearsal from '@/components/Rehearsal';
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
import { listings, lessons, modules } from '@/lib/catalog';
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
async function Section(props: Props) {
  const content = await renderPage(props);
  return (
    <>
      <PageReady />
      {content}
    </>
  );
}
async function renderPage({ params, searchParams }: Props) {
  const u = await getStudentSession();
  if (!u)
    redirect(
      '/login?next=' +
        encodeURIComponent(
          '/learn/' + (await params).section + '?' + new URLSearchParams(await searchParams),
        ),
    );
  const id = u.studentId,
    db = getDb(),
    { section } = await params,
    q = Object.fromEntries(
      Object.entries(await searchParams).filter(
        ([, v]) => typeof v === 'string' && v.length <= 200,
      ),
    ),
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
        <StudioHeader label="Study library" title="Resources">
          Choose a workshop, look up a rule or revisit your previous work.
        </StudioHeader>
        <div className="actionStrip">
          <Link href="/learn/tutor">Ask about a topic →</Link>
          <Link href="/learn/notebook">Review mistakes →</Link>
          <Link href="/learn/plan">Today’s plan →</Link>
        </div>
        <div className="en-split resourceLinks">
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
          ].map(([title, to], i) => (
            <Link className="box" href={to} key={to}>
              <span>
                <ResourceIcon index={i} />
              </span>
              {title} <b>↗</b>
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
    const [data, { rows }] = await Promise.all([
      panel(id),
      db.execute(
        sql`select question,answer::text from dialogue where student_id=${id} and answer is not null order by id desc limit 12`,
      ),
    ]);
    const due = data.plan.filter(
      (t) => t.day <= new Date().toISOString().slice(0, 10) && t.state === 'Planned',
    );
    const next = due.find((t) => data.weak && t.skill.endsWith(data.weak)) || due[0];
    return (
      <Tutor
        voice={u.age >= threshold}
        next={data.errors ? { ref: 'notebook', name: 'Review mistakes' } : next}
        prompt={q.next ? 'What should I practise next and why?' : ''}
        turns={rows
          .reverse()
          .map((t) => ({ question: String(t.question), answer: JSON.parse(String(t.answer)) }))}
      />
    );
  }
  if (section === 'rehearsal') return <Rehearsal id={id} mic={u.age >= threshold} query={q} />;
  if (section === 'exams') {
    const history = await db.execute(
      sql`select spec->>'path' path,count(*) n from assessments where student_id=${id} and submitted is not null group by spec->>'path'`,
    );
    return (
      <>
        <StudioHeader label="Exam pathways" title="Exam preparation">
          Get fresh Gemini questions each round or rehearse under exam conditions. Scores are
          unofficial.
        </StudioHeader>
        <Link href="/learn/rehearsal">Resume or review timed rehearsals →</Link>
        <div className="en-split examGrid">
          {exams.slice(1).map((e, i) => (
            <section className="box examPath" key={e}>
              <div className="bar">
                <span className="levelTag">{e.split(' ')[0]}</span>
                <small>
                  {String(history.rows.find((r) => r.path === e)?.n || 0)} submitted activities
                </small>
              </div>
              <h2>{e}</h2>

              <p>{guides[i + 1]}</p>
              <p>
                <Link className="go" href={'/learn/rehearsal?path=' + encodeURIComponent(e)}>
                  Timed rehearsal →
                </Link>
              </p>
              <div className="en-row">
                <Link href={'/learn/practice?path=' + encodeURIComponent(e)}>
                  Start adaptive practice →
                </Link>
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
                <summary>Focus on a specific task</summary>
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
  }
  if (section === 'words') {
    const [{ rows }, daily] = await Promise.all([
      db.execute(
        sql`select id,card::text,run,(due<=now())::int as ready,due::date::text as next from dictionary where student_id=${id} order by due,id limit 21 offset ${offset}`,
      ),
      db.execute(
        sql`select (select preferences->>'words' from learning_goals where student_id=${id}) target,count(distinct r.card) n from recalls r join dictionary d on d.id=r.card where d.student_id=${id} and r.created_at>=current_date`,
      ),
    ]);
    return (
      <>
        <Words
          seen={Number(daily.rows[0].n)}
          target={Number(daily.rows[0].target || 5)}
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
  if (section === 'practice') {
    const direct =
      exams.find((e) => e === q.path) ||
      listings.find((t) => t.id === q.item)?.path ||
      (q.skill ? exams[0] : undefined);
    const goals = q.item
      ? undefined
      : (
          await db.execute(
            sql`select preferences->>'path' as path, preferences->>'level' as level from learning_goals where student_id=${id}`,
          )
        ).rows[0];
    const target = direct || String(goals?.path || exams[0]);
    const preferred =
      q.level || (target === exams[0] || target === 'CEFR' ? goals?.level : undefined);
    return (
      <Centre
        pronunciation={
          u.age >= 18 && !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY)
        }
        key={JSON.stringify(q)}
        catalog={listings}
        mic={u.age >= threshold}
        initial={q.item}
        preset={q.preset === 'timed'}
        path={target}
        level={
          listings.find(
            (t) => t.path === target && t.level === preferred && (!q.skill || q.skill === t.skill),
          )?.level
        }
        skill={listings.find((t) => t.path === target && t.skill === q.skill)?.skill}
      />
    );
  }
  const d = await panel(id);
  if (section === 'plan') return <Plan data={d} />;
  if (section === 'progress')
    return (
      <>
        <Overview data={d} progress />
        <div className="bar">
          <Link href="/learn/notebook">{d.errors} outstanding corrections →</Link>
          <Link href="/learn/rehearsal">Timed results →</Link>
          <Link href="/classes">Class assignments →</Link>
          <Link href="/study">Topic accuracy and XP →</Link>
        </div>
      </>
    );
  if (section === 'course') {
    const units = lessons.flatMap((l) => [
      { name: l.title, meaning: '', ...l },
      ...modules.filter((m) => m.level === l.level),
    ]);
    const all = units.flatMap((m) => listings.filter((q) => q.id.startsWith(m.prefix)));
    const first = all.findIndex((t) => t.level === d.goal.level);
    const next = all.slice(first).find((t) => !d.passed.includes(t.id));
    return (
      <>
        <StudioHeader label="CEFR course · Gemini practice" title="Learn English">
          {units.length} lessons across {lessons.length} levels ·{' '}
          {all.filter((t) => d.passed.includes(t.id)).length} of {all.length} milestones met
        </StudioHeader>
        <details className="courseHelp">
          <summary>How milestones work</summary>
          <p>
            Each objective question needs a correct response. For speaking and writing, aim for at
            least 2 out of 4 in each language criterion. Ungraded responses remain available for
            review. These are internal practice milestones.
          </p>
        </details>
        {next ? (
          <section className="spot dailyPick">
            <h2>
              Continue · {next.level} · {next.name}
            </h2>
            <Link className="go" href={destination(next.id)}>
              {next.type} →
            </Link>
          </section>
        ) : (
          <p>All practice milestones from your starting level are complete.</p>
        )}
        <Link href="/lab">Check your starting level →</Link>
        <CourseMap next={next?.level} />
        {lessons.map((l) => {
          const group = all.filter((q) => q.level === l.level);
          return (
            <details
              id={'course-' + l.level}
              key={l.level}
              className="box courseLevel"
              open={next?.level === l.level}
            >
              <summary>
                <span className="levelTag">{l.level}</span> {l.title} ·{' '}
                {group.filter((t) => d.passed.includes(t.id)).length}/{group.length} milestones{' '}
                <progress
                  aria-label={l.level + ' milestones'}
                  value={group.filter((t) => d.passed.includes(t.id)).length}
                  max={group.length}
                />
              </summary>
              {units
                .filter((m) => m.level === l.level)
                .map((m, i) => (
                  <article className="learnUnit" key={m.prefix}>
                    <h2>
                      Lesson {i + 1} · {m.name}
                    </h2>
                    <p>{m.objective}</p>
                    <h3>Language focus</h3>
                    <p>{m.tip}</p>
                    <p>
                      <b>{m.word}</b> {m.meaning}
                    </p>
                    {group
                      .filter((q) => q.id.startsWith(m.prefix))
                      .map((t) => (
                        <div className="line bar" key={t.id}>
                          <span>
                            {t.skill} · {t.type}
                          </span>
                          <Link href={destination(t.id)}>
                            {d.passed.includes(t.id)
                              ? 'Met · retry'
                              : d.completed.includes(t.id)
                                ? 'Review and retry'
                                : 'Start'}{' '}
                            →
                          </Link>
                        </div>
                      ))}
                  </article>
                ))}
              <Link href={'/learn/rehearsal?path=CEFR&level=' + l.level}>
                Four-skill checkpoint →
              </Link>
            </details>
          );
        })}
      </>
    );
  }
  notFound();
}
export default function Page(props: Props) {
  return (
    <Workspace>
      <Suspense fallback={<LearningLoader />}>
        <Section {...props} />
      </Suspense>
    </Workspace>
  );
}
