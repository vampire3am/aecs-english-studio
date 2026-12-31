import { getStudentSession } from '@/lib/auth';
import { students } from '@/db/schema';

export const metadata = {
  title: 'Account & Profile | AECS English Studio',
  robots: { index: false, follow: false },
};
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { redirect } from 'next/navigation';
import Workspace from '@/components/Workspace';
import { Suspense } from 'react';
import Link from 'next/link';
import Access from '@/components/Access';
import { readDeleteReauth } from '@/lib/googleAuth';

async function Profile() {
  const s = await getStudentSession();
  if (!s) redirect('/login?next=%2Faccount');
  const [row] = await getDb()
    .select({ verified: students.verified, version: students.version })
    .from(students)
    .where(eq(students.id, s.studentId));
  const reauth = await readDeleteReauth();
  const deleteReauthReady = Boolean(reauth && reauth.studentId === s.studentId && reauth.version === row?.version);

  return (
    <>
      {row?.verified &&
        process.env.STAFF_EMAILS?.toLowerCase()
          .split(',')
          .map((x) => x.trim())
          .includes(s.email) && (
          <Link className="primary" href="/admin">
            Staff reports
          </Link>
        )}
      <div className="actionStrip">
        <Link href="/learn/plan">Learning goals</Link>
        <Link href="/learn/centre">Centre and sharing</Link>
        <Link href="/learn/help">Help</Link>
      </div>
      <Access
        mode="account"
        profile={{
          fullName: s.fullName,
          age: s.age,
          ageConfirmed: s.ageConfirmed,
          email: s.email,
          level: s.level,
          verified: Boolean(row?.verified),
          deleteReauthReady,
        }}
      />
    </>
  );
}
export default function Page() {
  return (
    <>
      <Workspace>
        <div className="profilePage">
          <Suspense fallback="Loading…">
            <Profile />
          </Suspense>
        </div>
      </Workspace>
    </>
  );
}
