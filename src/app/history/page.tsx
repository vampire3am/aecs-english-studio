import { getStudentSession } from '@/lib/auth';
import { getDb } from '@/db';
import { eq, desc, sql } from 'drizzle-orm';
import { writingSubmissions as w, examResults as e, questionHistory as q } from '@/db/schema';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Header, Title, Footer } from '@/components/Site';
import Link from 'next/link';
async function History() {
  const s = await getStudentSession();
  if (!s) redirect('/login');
  const db = getDb();
  const exams = await db
    .select({
      day: sql<string>`to_char(${e.createdAt},'YYYY-MM-DD')`,
      totalScore: e.totalScore,
      grammarScore: e.grammarScore,
      structureScore: e.structureScore,
      vocabScore: e.vocabScore,
      readingScore: e.readingScore,
      examPrepScore: e.examPrepScore,
    })
    .from(e)
    .where(eq(e.studentId, s.studentId))
    .orderBy(desc(e.createdAt))
    .limit(30);
  const writing = await db
    .select()
    .from(w)
    .where(eq(w.studentId, s.studentId))
    .orderBy(desc(w.createdAt))
    .limit(30);
  const questions = await db
    .select()
    .from(q)
    .where(eq(q.studentId, s.studentId))
    .orderBy(desc(q.createdAt))
    .limit(30);
  return (
    <>
      {[
        [
          'Tests',
          exams.map((t) => [
            t.day + ' · ' + t.totalScore + '/20',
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
          writing.map((t) => [t.prompt + ' · ' + t.score + '/100', t.submission, t.aiFeedback]),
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
          {(items as string[][]).map(([label, ...values], i) => (
            <details key={i}>
              <summary>{label}</summary>
              {values.map((v, j) => (
                <p key={j}>{v}</p>
              ))}
            </details>
          ))}
        </section>
      ))}
    </>
  );
}
export default function Page() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Title label="My progress" title="Recent work.">
          Your last 30 entries in each area.{' '}
          <Link href="/learn" className="underline">
            Back to studio
          </Link>
        </Title>
        <Suspense fallback="Loading…">
          <History />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
