import { classFeed } from '@/lib/centre';
import { PageReady } from '@/components/LearningSession';
import LoadingWorkspace from '@/components/LearningLoader';
import Workspace from '@/components/Workspace';
import Overview from '@/components/Overview';
import { panel } from '@/lib/activity';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getStudentSession } from '@/lib/auth';

type Props = { searchParams: Promise<{ tab?: string; book?: string }> };

const LEGACY_TAB_MAP: Record<string, string> = {
  reading: '/learn/practice?skill=Reading',
  writing: '/learn/practice?skill=Writing',
  speaking: '/learn/practice?skill=Speaking',
  listening: '/learn/practice?skill=Listening',
  arena: '/grammar',
  grammar: '/grammar',
  vocab: '/learn/words',
  exam: '/learn/exams',
  mastery: '/learn/progress',
  books: '/learn/resources',
  library: '/learn/resources',
  plan: '/learn/plan',
  journey: '/learn/plan',
  tutor: '/learn/tutor',
  placement: '/placement',
};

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
  const { tab, book } = await searchParams;
  const s = await getStudentSession();
  if (!s) {
    const dest = tab ? LEGACY_TAB_MAP[tab] || '/learn' : '/learn';
    redirect('/login?next=' + encodeURIComponent(dest));
  }
  if (tab) {
    const target = LEGACY_TAB_MAP[tab] || '/learn';
    if (book && target === '/learn/resources') {
      redirect('/learn/resources?book=' + encodeURIComponent(book));
    }
    redirect(target);
  }
  const [data, groups] = await Promise.all([panel(s.studentId), classFeed(s.studentId)]);
  return (
    <Workspace>
      <Overview data={data} groups={groups} />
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
