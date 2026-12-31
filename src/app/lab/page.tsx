import { Header, Footer, Title } from '@/components/Site';
import Lab from '@/components/Lab';

export const metadata = {
  title: 'Skills Assessment Lab | AECS English Studio',
  robots: { index: false, follow: false },
};
import { getStudentSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
async function Start() {
  const s = await getStudentSession();
  if (!s) redirect('/login');
  return <Lab mic={s.age >= 13} />;
}
export default function Page() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Title label="Assessment studio" title="Test a skill.">
          Short, original practice tasks. These are not official examinations or certified level
          results.
        </Title>
        <Suspense fallback="Opening…">
          <Start />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
