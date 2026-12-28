'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AecsBrand } from './AecsBrand';
import {
  LayoutDashboard,
  CalendarDays,
  Shapes,
  BookOpen,
  GraduationCap,
  MessagesSquare,
  ChartNoAxesCombined,
  NotebookPen,
  Layers,
  Folder,
  Settings,
  Menu,
  X,
} from 'lucide-react';
const links = [
  ['', 'Dashboard', LayoutDashboard],
  ['/plan', 'My Study Plan', CalendarDays],
  ['/practice', 'Practice Centre', Shapes],
  ['/course', 'Learn English', BookOpen],
  ['/exams', 'Exam Preparation', GraduationCap],
  ['/tutor', 'AI English Tutor', MessagesSquare],
  ['/progress', 'My Progress', ChartNoAxesCombined],
  ['/notebook', 'Mistake Notebook', NotebookPen],
  ['/words', 'Vocabulary', Layers],
  ['/resources', 'Resources', Folder],
] as const;
function Navigation({ path }: { path?: string }) {
  return (
    <>
      {links.map(([to, label, Icon]) => (
        <span className="navItem" key={to}>
          {(to === '' || to === '/practice' || to === '/progress') && (
            <span className="navGroup">
              {to === '' ? 'Overview' : to === '/practice' ? 'Learn' : 'Review'}
            </span>
          )}
          <Link href={'/learn' + to} aria-current={path === '/learn' + to ? 'page' : undefined}>
            <Icon />
            {label}
          </Link>
        </span>
      ))}
    </>
  );
}
function ActiveNavigation() {
  return <Navigation path={usePathname()} />;
}
export default function Workspace({ children }: { children: React.ReactNode }) {
  const [show, set] = useState(false);
  return (
    <div
      className="desk"
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false);
      }}
    >
      <aside>
        <AecsBrand href="/" />
        <button
          className="toggle"
          aria-label="Navigation"
          aria-expanded={show}
          onClick={() => set(!show)}
        >
          {show ? <X /> : <Menu />}
        </button>
        <nav className={show ? 'expanded' : ''} onClick={() => set(false)}>
          <Suspense fallback={<Navigation />}>
            <ActiveNavigation />
          </Suspense>
          <Link href="/account">
            <Settings />
            Account settings
          </Link>
        </nav>
      </aside>
      <main className="work">{children}</main>
    </div>
  );
}
