import { Suspense } from 'react';
import { redirect } from 'next/navigation';

export const metadata = {
  title: 'Adaptive Placement Check | AECS English Studio',
  robots: { index: false, follow: false },
};
import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { getStudentSession } from '@/lib/auth';
import { threshold } from '@/lib/consent';
import Workspace from '@/components/Workspace';
import StudioHeader from '@/components/StudioHeader';
import PlacementRunner from '@/components/PlacementRunner';
import { LearningLoader } from '@/components/LearningLoader';

async function PlacementView() {
  const s = await getStudentSession();
  if (!s) redirect('/login?next=/placement');

  const row = (
    await getDb().execute(sql`select band from students where id=${s.studentId}`)
  ).rows[0];
  const currentBand = row?.band ? String(row.band) : null;

  return (
    <>
      <StudioHeader label="Level check" title="Placement check">
        Adaptive A1–C2 check with strengths, focus areas and a direct starting point. Unofficial
        practice estimate.
      </StudioHeader>
      <PlacementRunner currentBand={currentBand} micAllowed={s.age >= threshold} />
    </>
  );
}

export default function PlacementPage() {
  return (
    <Workspace>
      <Suspense fallback={<LearningLoader />}>
        <PlacementView />
      </Suspense>
    </Workspace>
  );
}
