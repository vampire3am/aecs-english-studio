import { classFeed } from '@/lib/centre';
import { PageReady } from '@/components/LearningSession';
import LoadingWorkspace from '@/components/LearningLoader';
import Workspace from '@/components/Workspace';
import Overview from '@/components/Overview';
import { panel } from '@/lib/activity';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { students, grammarProgress } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';
import { LearnDashboard } from '@/components/learn/LearnDashboard';
import { BOOKS_LIBRARY } from '@/data/books';
type Props = { searchParams: Promise<{ tab?: string }> };
async function Studio(props: Props) {
  const content = await renderPage(props);
  return (
    <>
      <PageReady />
      {content}
    </>
  );
}
async function renderPage({ searchParams }: Props) {
  const { tab } = await searchParams;
  const s = await getStudentSession();
  if (!s) redirect('/login' + (tab ? '?tab=' + encodeURIComponent(tab) : ''));
  if (!tab) {
    const [data, groups] = await Promise.all([panel(s.studentId), classFeed(s.studentId)]);
    return (
      <Workspace>
        <Overview data={data} groups={groups} />
      </Workspace>
    );
  }
  const db = getDb();
  const [[row], gp, { rows }] = await Promise.all([
    db
      .select({
        id: students.id,
        email: students.email,
        age: students.age,
        fullName: students.fullName,
        level: students.level,
        xp: students.xp,
        hearts: students.hearts,
        streak: students.streak,
      })
      .from(students)
      .where(eq(students.id, s.studentId)),
    db.select().from(grammarProgress).where(eq(grammarProgress.studentId, s.studentId)),
    db.execute(
      sql`select key from events where student_id=${s.studentId} and kind='chapter' and used`,
    ),
  ]);
  if (!row) redirect('/login');
  const completed = BOOKS_LIBRARY.filter((b) =>
    b.chapters.every((_, i) =>
      rows.some((r) => r.key === ['chapter', row.id, b.slug, i + 1].join(':')),
    ),
  );
  return (
    <Workspace>
      <LearnDashboard
        initialTab={tab}
        initialStudent={row}
        initialGrammarProgress={gp}
        initialCompletedBookSlugs={completed.map((b) => b.slug)}
      />
    </Workspace>
  );
}
export default function Learn(props: Props) {
  return (
    <Suspense fallback={<LoadingWorkspace />}>
      <Studio {...props} />
    </Suspense>
  );
}
