import { getStudentSession } from '@/lib/auth';
import { getDb } from '@/db';

export const metadata = {
  title: 'Attempt History | AECS English Studio',
  robots: { index: false, follow: false },
};
import { eq, desc, sql } from 'drizzle-orm';
import { writingSubmissions as w, examResults as e, questionHistory as q } from '@/db/schema';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Header, Title, Footer } from '@/components/Site';
import Link from 'next/link';
type Props = { searchParams: Promise<{ page?: string }> };
function describe(v: unknown): string {
  if (v == null) return '';
  if (typeof v !== 'object') return String(v);
  return Object.entries(v)
    .map(
      ([key, val]) =>
        (Number.isNaN(Number(key))
          ? key.replace(/[A-Z]/g, (c) => ' ' + c.toLowerCase())
          : Number(key) + 1) +
        ' · ' +
        describe(val),
    )
    .join('\n');
}
async function History({ searchParams }: Props) {
  const page = Math.max(1, Math.min(100000, Math.floor(Number((await searchParams).page) || 1))),
    offset = (page - 1) * 30;
  const s = await getStudentSession();
  if (!s) redirect('/login');
  const db = getDb();
  const tasks = await db.execute(
    sql`select kind,result::text as report,spec->>'prompt' as prompt,to_char(submitted,'YYYY-MM-DD') as day from assessments where student_id=${s.studentId} and submitted is not null order by submitted desc,key limit 31 offset ${offset}`,
  );
  const exams = await db
    .select({
      day: sql<string>`to_char(${e.createdAt},'YYYY-MM-DD')`,
      totalScore: e.totalScore,
      max: e.maxScore,
      details: e.details,
      grammarScore: e.grammarScore,
      structureScore: e.structureScore,
      vocabScore: e.vocabScore,
      readingScore: e.readingScore,
      examPrepScore: e.examPrepScore,
    })
    .from(e)
    .where(eq(e.studentId, s.studentId))
    .orderBy(desc(e.createdAt))
    .limit(31)
    .offset(offset);
  const writing = await db
    .select()
    .from(w)
    .where(eq(w.studentId, s.studentId))
    .orderBy(desc(w.createdAt))
    .limit(31)
    .offset(offset);
  const questions = await db
    .select()
    .from(q)
    .where(eq(q.studentId, s.studentId))
    .orderBy(desc(q.createdAt))
    .limit(31)
    .offset(offset);
  return (
    <>
      <nav className="flex gap-6">
        {page > 1 && <Link href={'/history?page=' + (page - 1)}>Newer</Link>}Page {page}
        {[tasks.rows, exams, questions, writing].some((list) => list.length > 30) && (
          <Link href={'/history?page=' + (page + 1)}>Older</Link>
        )}
      </nav>
      {[
        [
          'Skills lab',
          tasks.rows.map((t) => [
            String(t.day) + ' · ' + String(t.kind),
            String(t.prompt || ''),
            describe(JSON.parse(String(t.report))),
          ]),
        ],
        [
          'Tests',
          exams.map((t) => [
            t.day + ' · ' + t.totalScore + '/' + t.max,
            describe(t.details),
            'Grammar ' +
              t.grammarScore +
              ' · Structure ' +
              t.structureScore +
              ' · Vocabulary ' +
              t.vocabScore +
              ' · Reading ' +
              t.readingScore +
              ' · Exam prep ' +
              t.examPrepScore,
          ]),
        ],
        [
          'Writing',
          writing.map((t) => [
            t.prompt + ' · ' + t.score + '/100',
            t.submission,
            t.aiFeedback,
            describe(t.analysis),
          ]),
        ],
        [
          'Practice',
          questions.map((t) => [
            t.topicSlug + ' · ' + (t.isCorrect ? 'Correct' : 'Review'),
            t.questionText,
          ]),
        ],
      ].map(([title, items]) => (
        <section className="sheet" key={String(title)}>
          <h2>{String(title)}</h2>
          {!items.length && <p>No entries yet.</p>}
          {(items as string[][]).slice(0, 30).map(([label, ...values], i) => (
            <details key={i}>
              <summary>{label}</summary>
              {values.map((v, j) => (
                <p className="whitespace-pre-wrap break-words" key={j}>
                  {v}
                </p>
              ))}
            </details>
          ))}
        </section>
      ))}
    </>
  );
}
export default function Page(props: Props) {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Title label="My progress" title="Recent work.">
          Up to 30 entries per area on each page.{' '}
          <Link href="/learn" className="underline">
            Back to studio
          </Link>
        </Title>
        <Suspense fallback="Loading…">
          <History {...props} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
