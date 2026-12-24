import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { bookProgress, grammarProgress, students } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';
import { LearnDashboard } from '@/components/learn/LearnDashboard';

async function LearnContent() {
  const session = await getStudentSession();
  if (!session) {
    redirect('/login');
  }

  let studentData = {
    id: session.studentId,
    fullName: session.fullName,
    email: session.email,
    age: session.age,
    level: session.level,
    xp: 50,
    streak: 1,
    hearts: 5,
  };
  let gp: { topicSlug: string; masteryScore: number; lessonsCompleted: number }[] =
    [];
  let completedBooks: string[] = [];

  if (isDatabaseConfigured()) {
    try {
      const db = getDb();
      const [row] = await db
        .select({
          id: students.id,
          fullName: students.fullName,
          email: students.email,
          age: students.age,
          level: students.level,
          xp: students.xp,
          streak: students.streak,
          hearts: students.hearts,
        })
        .from(students)
        .where(eq(students.id, session.studentId))
        .limit(1);

      if (!row) {
        redirect('/login');
      }
      studentData = row;

      gp = await db
        .select({
          topicSlug: grammarProgress.topicSlug,
          masteryScore: grammarProgress.masteryScore,
          lessonsCompleted: grammarProgress.lessonsCompleted,
        })
        .from(grammarProgress)
        .where(eq(grammarProgress.studentId, row.id));

      const bp = await db
        .select({ bookSlug: bookProgress.bookSlug })
        .from(bookProgress)
        .where(eq(bookProgress.studentId, row.id));

      completedBooks = bp.map((b) => b.bookSlug);
    } catch (err) {
      console.error('LearnPage DB load error:', err);
    }
  }

  return (
    <LearnDashboard
      initialStudent={studentData}
      initialGrammarProgress={gp}
      initialCompletedBookSlugs={completedBooks}
    />
  );
}

export default function LearnPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf8f5] text-sm font-bold text-slate-500">
          Loading ACS Learning Arena...
        </div>
      }
    >
      <LearnContent />
    </Suspense>
  );
}
