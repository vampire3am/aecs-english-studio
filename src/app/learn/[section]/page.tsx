import { firstSheet } from '@/lib/academicBank';
import { Help, MyCentre, Updates, Guides } from '@/components/StudentSpace';
import { PageReady } from '@/components/LearningSession';
import ExamRoom from '@/components/ExamRoom';
import Mock from '@/components/Mock';
import { SkillIcon } from '@/components/SkillIcon';
import { ResourceIcon } from '@/components/SkillIcon';
import StudioHeader from '@/components/StudioHeader';
import { LearningLoader } from '@/components/LearningLoader';
import Rehearsal from '@/components/Rehearsal';
import { Suspense } from 'react';
import { getStudentSession } from '@/lib/auth';
import { threshold } from '@/lib/consent';
import { notFound, redirect } from 'next/navigation';
import Workspace from '@/components/Workspace';
import Overview from '@/components/Overview';
import { Plan, Words, Notebook, Tutor } from '@/components/Tools';
import Centre from '@/components/Centre';
import { panel } from '@/lib/activity';
import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { listings } from '@/lib/catalog';
import { BOOKS_LIBRARY } from '@/data/books';
import BookReader from '@/components/BookReader';
import LessonPlayer from '@/components/LessonPlayer';
import ExamMockRunner from '@/components/ExamMockRunner';
import { buildExamMockPaper, type ExamName } from '@/data/examBlueprints';
import { getLessonForView, isTeacherOrStaff, listCurriculum } from '@/lib/curriculumService';
import { exams, bands, skills, today } from '@/data/journey';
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
  if (section === 'centre') return <MyCentre id={id} age={u.age} />;
  if (section === 'help') return <Help />;
  if (section === 'updates') return <Updates id={id} />;
  if (section === 'resources') {
    const selectedBook = q.book
      ? BOOKS_LIBRARY.find((b) => b.slug === q.book && b.minAge <= u.age)
      : undefined;
    if (selectedBook) {
      const doneRows = await db.execute(
        sql`select key from events where student_id=${id} and kind='chapter' and used and key like ${'chapter:' + id + ':' + selectedBook.slug + ':%'}`,
      );
      const completedChapters = doneRows.rows
        .map((r) => Number(String(r.key).split(':').pop()))
        .filter(Number.isFinite);
      return (
        <>
          <StudioHeader label="Reading studio" title={selectedBook.title}>
            By {selectedBook.author} · {selectedBook.genre}
          </StudioHeader>
          <BookReader book={selectedBook} completedChapters={completedChapters} />
        </>
      );
    }
    const groups = [
      {
        heading: 'Core workshops',
        items: [
          ['Reading workshop', '/learn/practice?skill=Reading'],
          ['Writing coach', '/learn/practice?skill=Writing'],
          ['Speaking and roleplay', '/learn/practice?skill=Speaking'],
          ['Listening workshop', '/learn/practice?skill=Listening'],
        ],
      },
      {
        heading: 'Language & books',
        items: [
          ['Grammar reference', '/grammar'],
          ['Vocabulary cards', '/learn/words'],
          ['Reading library', '/library'],
          ['Revision notebook', '/learn/notebook'],
        ],
      },
      {
        heading: 'Assessments & classes',
        items: [
          ['Adaptive placement test', '/placement'],
          ['Skills & assessment lab', '/lab'],
          ['Scheduled reviews', '/study'],
          ['Classroom & teachers', '/classes'],
          ['Attempt history', '/history'],
        ],
      },
    ];
    let iconIdx = 0;
    return (
      <>
        <StudioHeader label="Study library" title="Resources">
          Choose a workshop, language reference or assessment tool.
        </StudioHeader>
        <div className="actionStrip">
          <Link href="/learn/tutor">Ask tutor about a topic →</Link>
          <Link href="/learn/notebook">Review mistakes →</Link>
          <Link href="/learn/plan">Today’s plan →</Link>
        </div>
        <Guides />
        <div className="space-y-6">
          {groups.map((grp) => (
            <section key={grp.heading} className="space-y-3">
              <h2>{grp.heading}</h2>
              <div className="en-split resourceLinks">
                {grp.items.map(([title, to]) => {
                  const idx = iconIdx++;
                  return (
                    <Link className="box" href={to} key={to}>
                      <span>
                        <ResourceIcon index={idx} />
                      </span>
                      {title} <b>↗</b>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </>
    );
  }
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
      (t) => t.day <= today(data.timeZone) && t.state === 'Planned',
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
    const suitePaths: ExamName[] = [
      'Duolingo English Test',
      'PTE Academic',
      'IELTS General Training',
      'TOEFL iBT',
    ];
    if (
      q.path &&
      suitePaths.includes(q.path as ExamName) &&
      (q.preset === 'full' || q.task)
    ) {
      const targetExam = q.path as ExamName;
      const paper = buildExamMockPaper(targetExam, q.task);
      return (
        <>
          <div className="examTrail">
            <Link href="/learn/exams">← Exams</Link>
            <Link href={'/learn/exams?path=' + encodeURIComponent(targetExam)}>
              {targetExam} modules
            </Link>
          </div>
          <StudioHeader label="Practice simulation" title={paper.title}>
            {paper.scaleLabel} · Instructions, strategy, worked examples and audio recording included.
          </StudioHeader>
          <ExamMockRunner
            initialPaper={paper}
            mode={q.task ? 'task' : 'mock'}
            taskId={q.task}
            micAllowed={u.age >= threshold}
          />
        </>
      );
    }
    if (q.path === 'IELTS Academic' && q.preset === 'full') {
      const [available, rows] = await Promise.all([
        u.age >= threshold ? firstSheet(id) : null,
        db.execute(
          sql`select key,created_at::date::text as day,jsonb_array_length(spec->'reviews') as done from assessments where student_id=${id} and kind='Academic mock' order by created_at desc limit 20`,
        ),
      ]);
      return (
        <Mock
          ready={available}
          attempts={rows.rows.map((r) => ({
            key: String(r.key),
            day: String(r.day),
            done: Number(r.done),
          }))}
        />
      );
    }
    if (q.path) return <ExamRoom query={q} mic={u.age >= threshold} />;
    const history = await db.execute(
      sql`select spec->>'path' path,count(*) n from assessments where student_id=${id} and submitted is not null group by spec->>'path'`,
    );
    return (
      <>
        <StudioHeader label="Exam pathways" title="Exam preparation">
          Get fresh Gemini questions each round or rehearse under exam conditions. Scores are
          unofficial.
        </StudioHeader>
        <div className="actionStrip" style={{ flexWrap: 'wrap', gap: 8 }}>
          <Link href="/learn/exams?path=Duolingo%20English%20Test&preset=full">
            DET · Full mock (13 types) →
          </Link>
          <Link href="/learn/exams?path=PTE%20Academic&preset=full">
            PTE Academic · Full mock (22 types) →
          </Link>
          <Link href="/learn/exams?path=IELTS%20Academic&preset=full">
            IELTS Academic · Full mock →
          </Link>
          <Link href="/learn/exams?path=IELTS%20General%20Training&preset=full">
            IELTS General Training · Full mock →
          </Link>
          <Link href="/learn/exams?path=TOEFL%20iBT&preset=full">
            TOEFL iBT · Practice mock →
          </Link>
          <Link href="/learn/rehearsal">Resume or review timed rehearsals →</Link>
        </div>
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
              <div className="examActions">
                <Link className="btn" href={'/learn/exams?path=' + encodeURIComponent(e)}>
                  Choose module →
                </Link>
                <Link href={'/learn/rehearsal?path=' + encodeURIComponent(e)}>
                  Timed rehearsal →
                </Link>
              </div>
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
    const tzSql = sql`coalesce((select time_zone from students where id=${id}), 'Asia/Kathmandu')`;
    const [{ rows }, daily] = await Promise.all([
      db.execute(
        sql`select id,card::text,run,(due<=now())::int as ready,(due AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date::text as next from dictionary where student_id=${id} order by due,id limit 21 offset ${offset}`,
      ),
      db.execute(
        sql`select (select preferences->>'words' from learning_goals where student_id=${id}) target,count(distinct r.card) n from recalls r join dictionary d on d.id=r.card where d.student_id=${id} and (r.created_at AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date >= (now() AT TIME ZONE ${tzSql})::date`,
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
          <Link href="/learn/centre">Class assignments →</Link>
          <Link href="/study">Topic accuracy and XP →</Link>
        </div>
      </>
    );
  if (section === 'course') {
    const canReview = await isTeacherOrStaff(db, id, u.email);
    if (q.lesson) {
      const detail = await getLessonForView(
        db,
        q.lesson,
        id,
        canReview && q.preview === 'draft',
      );
      if (!detail) {
        return (
          <>
            <Link href="/learn/course">← Back to courses</Link>
            <section className="box space-y-2">
              <h2>Lesson pending teacher publication</h2>
              <p>
                Structured lessons and Nepali notes remain in draft until an AECS teacher reviews
                and approves them.
              </p>
              {canReview && (
                <Link className="btn" href="/classes/curriculum">
                  Open teacher approval console →
                </Link>
              )}
            </section>
          </>
        );
      }
      return (
        <>
          <StudioHeader label={detail.unit.track + ' · ' + detail.unit.level} title={detail.lesson.title}>
            {detail.lesson.goal}
          </StudioHeader>
          <LessonPlayer data={detail} micAllowed={u.age >= threshold} />
        </>
      );
    }

    const curriculum = await listCurriculum(db, id, false);
    const level = bands.find((b) => b === q.level);
    const pool = listings.filter(
      (t) =>
        t.path === 'General English' &&
        /^(unit\d|module\d)/.test(t.id) &&
        skills.some((s) => s === t.skill),
    );
    const names = [
      'First steps',
      'Everyday exchanges',
      'Independent communication',
      'Arguments and viewpoints',
      'Nuance and register',
      'Precision and synthesis',
    ];
    if (!level)
      return (
        <>
          <StudioHeader title="Learn English" label="Guided lessons & CEFR">
            Follow teacher-published units lesson by lesson, or practise individual CEFR skills.
          </StudioHeader>
          <section className="box space-y-4">
            <div className="bar">
              <div>
                <span className="levelTag">Structured curriculum</span>
                <h2>Guided units &amp; 10-day booster</h2>
              </div>
              {canReview && (
                <Link className="quiet" href="/classes/curriculum">
                  Teacher review drafts →
                </Link>
              )}
            </div>
            {curriculum.units.length === 0 ? (
              <p>
                Structured lessons (including the A1 Daily routines unit and 10-day booster) are in
                teacher draft review. Once a teacher publishes a lesson, it appears here automatically.
              </p>
            ) : (
              <div className="space-y-4">
                {curriculum.units.map((unit) => {
                  const unitLessons = curriculum.lessons.filter((l) => l.unitId === unit.id);
                  return (
                    <div key={unit.id} className="box space-y-3">
                      <div className="bar">
                        <b>
                          {unit.level} · {unit.title}
                        </b>
                        <small>{unit.track}</small>
                      </div>
                      <p>{unit.description}</p>
                      <div className="actionStrip" style={{ flexWrap: 'wrap', gap: 8 }}>
                        {unitLessons.map((lesson) => {
                          const prog = curriculum.progress.find(
                            (p) => p.lessonSlug === lesson.slug,
                          );
                          return (
                            <Link
                              key={lesson.id}
                              className={prog?.passed ? 'quiet' : 'btn'}
                              href={'/learn/course?lesson=' + encodeURIComponent(lesson.slug)}
                            >
                              {lesson.sortOrder}. {lesson.title}
                              {prog?.passed ? ' ✓' : ' →'}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          <div className="levelGrid">
            {bands.map((band, j) => {
              const tasks = pool.filter((t) => t.level === band);
              const done = tasks.filter((t) => d.passed.includes(t.id)).length;
              return (
                <Link key={band} className="box levelChoice" href={'/learn/course?level=' + band}>
                  <b>{band}</b>
                  <h2>{names[j]}</h2>
                  <small>
                    {done} of {tasks.length} task formats mastered
                  </small>
                  <progress
                    aria-label={band + ' course progress'}
                    value={done}
                    max={tasks.length}
                  />
                  <span>Start {band} →</span>
                </Link>
              );
            })}
          </div>
          <Link href="/placement">Check your starting level →</Link>
        </>
      );
    const url = '/learn/course?level=' + level;
    const skill = skills.find((s) => s === q.skill);
    const group = pool.filter((t) => t.level === level && (!skill || t.skill === skill));
    return (
      <>
        <Link href="/learn/course">← All levels</Link>
        <StudioHeader title={level + ' · ' + names[bands.indexOf(level)]} label="Learn English">
          {skill || q.skill === 'All'
            ? 'Choose your session length and timing.'
            : 'Choose one skill or practise all four in rotation.'}
        </StudioHeader>
        {skill || q.skill === 'All' ? (
          <Centre
            key={url + q.skill}
            examRoom={url}
            course
            path="General English"
            level={level}
            skill={skill}
            catalog={group}
            mic={u.age >= threshold}
          />
        ) : (
          <div className="skillMenu">
            {[...skills, 'All'].map((s) => (
              <Link className="box" key={s} href={url + '&skill=' + s}>
                <SkillIcon name={s} />
                <b>{s === 'All' ? 'All modules' : s}</b>
                <span>→</span>
              </Link>
            ))}
          </div>
        )}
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
