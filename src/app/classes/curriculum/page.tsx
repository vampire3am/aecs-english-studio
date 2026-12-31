import { Suspense } from 'react';
import { redirect } from 'next/navigation';

export const metadata = {
  title: 'Curriculum Draft Approval | AECS English Studio',
  robots: { index: false, follow: false },
};
import { Header, Footer, Title } from '@/components/Site';
import { getStudentSession } from '@/lib/auth';
import { getDb } from '@/db';
import { isTeacherOrStaff, listCurriculum } from '@/lib/curriculumService';
import CurriculumReviewer from '@/components/CurriculumReviewer';

async function ReviewBody() {
  const s = await getStudentSession();
  if (!s) redirect('/login?next=/classes/curriculum');

  const db = getDb();
  const allowed = await isTeacherOrStaff(db, s.studentId, s.email);
  if (!allowed) {
    return (
      <section className="box">
        <h2>Teacher approval required</h2>
        <p>Only verified AECS teachers or staff can preview, edit, approve or reject draft lessons and Nepali translations.</p>
      </section>
    );
  }

  const data = await listCurriculum(db, s.studentId, true);
  return <CurriculumReviewer initialUnits={data.units} initialLessons={data.lessons} />;
}

export default function CurriculumReviewPage() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Title label="Curriculum approval" title="Review draft units & lessons.">
          Learners only see lessons once both the unit and lesson are approved and published here.
        </Title>
        <Suspense fallback="Loading drafts…">
          <ReviewBody />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
