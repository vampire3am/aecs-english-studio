import Link from 'next/link';
import { AecsBrand } from './AecsBrand';
import { ArrowRight, Menu } from 'lucide-react';
import { Suspense } from 'react';
import { getStudentSession } from '@/lib/auth';
const links = (
  <>
    <Link href="/courses">Explore skills</Link>
    <Link href="/grammar">Grammar</Link>
    <Link href="/library">Library</Link>
    <Link href="/practice">Practice test</Link>
  </>
);
async function Actions() {
  const session = await getStudentSession();
  return session ? (
    <Link className="primary" href="/learn">
      My studio <ArrowRight />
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
          <details className="menu">
            <summary aria-label="Menu">
              <Menu />
            </summary>
            <nav>
              {links}
              <Link href="/login">Sign in</Link>
            </nav>
          </details>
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
        <Link href="/courses">Skills</Link>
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
