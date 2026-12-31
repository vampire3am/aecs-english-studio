import { Suspense } from 'react';
import StudentAccess from '@/components/StudentAccess';
import { readGooglePendingIdentity } from '@/lib/googleAuth';

export const metadata = { title: 'Create an account | AECS English Studio' };

async function RegisterContent() {
  const googlePending = await readGooglePendingIdentity();
  return (
    <StudentAccess
      mode="register"
      googlePending={
        googlePending
          ? { email: googlePending.email, fullName: googlePending.fullName }
          : undefined
      }
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<StudentAccess mode="register" />}>
      <RegisterContent />
    </Suspense>
  );
}
