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
async function Studio({ searchParams }: Props) {
  const { tab } = await searchParams;
  const s = await getStudentSession();
  if (!s) redirect('/login' + (tab ? '?tab=' + encodeURIComponent(tab) : ''));
  if (!tab)
    return (
      <Workspace>
        <Overview data={await panel(s.studentId)} />
      </Workspace>
    );
  const db = getDb();
  const [row] = await db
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
    .where(eq(students.id, s.studentId));
  if (!row) redirect('/login');
  const gp = await db.select().from(grammarProgress).where(eq(grammarProgress.studentId, row.id));
  const { rows } = await db.execute(
    sql`select key from events where student_id=${row.id} and kind='chapter' and used`,
  );
  const completed = BOOKS_LIBRARY.filter((b) =>
    b.chapters.every((_, i) =>
      rows.some((r) => r.key === ['chapter', row.id, b.slug, i + 1].join(':')),
    ),
  );
  return (
    <LearnDashboard
      initialTab={tab}
      initialStudent={row}
      initialGrammarProgress={gp}
      initialCompletedBookSlugs={completed.map((b) => b.slug)}
    />
  );
}
export default function Learn(props: Props) {
  return (
    <Suspense fallback={<LoadingWorkspace />}>
      <Studio {...props} />
    </Suspense>
  );
}
