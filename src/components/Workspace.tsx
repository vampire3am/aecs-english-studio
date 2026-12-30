import { Suspense } from 'react';
import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { getStudentSession } from '@/lib/auth';
import { enrolmentsFor } from '@/lib/centre';
import Shell from './WorkspaceShell';

async function Membership() {
  const student = await getStudentSession();
  if (!student || !(await enrolmentsFor(student.studentId)).length) return null;
  return (
    <span className="navItem">
      <Link href="/learn/centre">
        <Building2 />
        My Centre
      </Link>
    </span>
  );
}
export default function Workspace({ children }: { children: React.ReactNode }) {
  return (
    <Shell
      membership={
        <Suspense fallback={null}>
          <Membership />
        </Suspense>
      }
    >
      {children}
    </Shell>
  );
}
