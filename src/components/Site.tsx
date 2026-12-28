import Link from 'next/link';
import { AecsBrand } from './AecsBrand';
import { PublicMenu } from './PublicMenu';
import { ArrowRight } from 'lucide-react';
import { Suspense } from 'react';
import { getStudentSession } from '@/lib/auth';
const links = (
  <>
    <Link href="/pathways">Learn English</Link>
    <Link href="/exam-preparation">Exam preparation</Link>
    <Link href="/learn/tutor">AI tutor</Link>
    <Link href="/#sample">Try a lesson</Link>
    <Link href="/#faq">FAQ</Link>
  </>
);
async function Actions() {
  const session = await getStudentSession();
  return session ? (
    <Link className="primary" href="/learn">
      Dashboard <ArrowRight />
    </Link>
  ) : (
    <Guest />
  );
}
function Guest() {
  return (
    <>
      <Link className="login-link" href="/login">
        Sign in
      </Link>
      <Link className="primary" href="/register">
        Get started <ArrowRight />
      </Link>
    </>
  );
}
export function Header() {
  return (
    <header className="top">
      <div className="wrap">
        <AecsBrand />
        <nav>{links}</nav>
        <div className="actions">
          <Suspense fallback={<Guest />}>
            <Actions />
          </Suspense>
          <PublicMenu>
            {links}
            <Link href="/login">Sign in</Link>
          </PublicMenu>
        </div>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <AecsBrand />
        <Link href="/pathways">Courses</Link>
        <Link href="/exam-preparation">Exams</Link>
        <Link href="/learn/tutor">AI tutor</Link>
        <Link href="/courses">Skills</Link>
        <Link href="/#faq">FAQ</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/account">Account</Link>
        <small>Abroad Education Consultancy Services</small>
      </div>
    </footer>
  );
}
export function Title({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="heading">
      <p className="kicker">{label}</p>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}
