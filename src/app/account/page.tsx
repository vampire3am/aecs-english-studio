import { getStudentSession } from '@/lib/auth';
import { students } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { redirect } from 'next/navigation';
import { Header, Footer } from '@/components/Site';
import { Suspense } from 'react';
import Link from 'next/link';
import Access from '@/components/Access';
async function Profile() {
  const s = await getStudentSession();
  if (!s) redirect('/login?next=%2Faccount');
  const [row] = await getDb()
    .select({ verified: students.verified })
    .from(students)
    .where(eq(students.id, s.studentId));
  return (
    <>
      {row.verified &&
        process.env.STAFF_EMAILS?.toLowerCase()
          .split(',')
          .map((x) => x.trim())
          .includes(s.email) && (
          <Link className="primary" href="/admin">
            Staff reports
          </Link>
        )}
      <Access
        mode="account"
        profile={{
          fullName: s.fullName,
          age: s.age,
          email: s.email,
          level: s.level,
          verified: row.verified,
        }}
      />
    </>
  );
}
export default function Page() {
  return (
    <>
      <Header />
      <main className="auth-bg">
        <Suspense fallback="Loading…">
          <Profile />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
