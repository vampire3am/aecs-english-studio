import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Header, Footer } from './Site';
import { KineticText } from './KineticText';
export function PublicPage({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="atlas">
        {children}
        <section className="takeoff">
          <div className="wrap">
            <div>
              <span className="stamp">Your next lesson</span>
              <KineticText as="h2" text="Ready to get started?" />
              <p>Choose a goal and turn it into a week of practice.</p>
            </div>
            <Link className="primary" href="/learn/plan">
              Build my plan <ArrowUpRight />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
export function Intro({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="altitude">
      <div className="wrap">
        <span className="stamp">{label}</span>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </section>
  );
}
export function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="more" href={href}>
      {children} <ArrowRight size={18} />
    </Link>
  );
}
