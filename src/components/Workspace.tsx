'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useState, useSyncExternalStore } from 'react';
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
  Moon,
  Sun,
  Menu,
  X,
  Target,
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
  const [intent, setIntent] = useState<string>();
  return (
    <>
      {links.map(([to, label, Icon]) => (
        <span className="navItem" key={to}>
          {to === '/progress' && <span className="navDivider" aria-hidden="true" />}
          <Link
            onPointerEnter={() => setIntent(to)}
            onFocus={() => setIntent(to)}
            onTouchStart={() => setIntent(to)}
            prefetch={
              path &&
              path !== '/learn' + to &&
              (intent === to ||
                (path === '/learn' && (to === '/plan' || to === '/practice')) ||
                (path === '/learn/plan' && to === '/practice') ||
                (path === '/learn/practice' && to === '/progress'))
                ? true
                : null
            }
            href={'/learn' + to}
            aria-current={path === '/learn' + to ? 'page' : undefined}
          >
            <Icon />
            {label}
          </Link>
        </span>
      ))}
    </>
  );
}
function Pocket() {
  const path = usePathname();
  return (
    <div className="pocket">
      {[links[0], links[2], links[5], links[6]].map(([to, , Icon], i) => (
        <Link
          key={to}
          aria-current={path === '/learn' + to ? 'page' : undefined}
          href={'/learn' + to}
        >
          <Icon />
          {['Home', 'Practice', 'Tutor', 'Progress'][i]}
        </Link>
      ))}
    </div>
  );
}
function ActiveNavigation() {
  return <Navigation path={usePathname()} />;
}
function observe(update: () => void) {
  window.addEventListener('storage', update);
  return () => window.removeEventListener('storage', update);
}
function readNight() {
  try {
    return localStorage.getItem('aecs:night') === 'yes';
  } catch {
    return false;
  }
}
export default function Workspace({ children }: { children: React.ReactNode }) {
  const [show, set] = useState(false);
  const dark = useSyncExternalStore(observe, readNight, () => false);
  const switchTheme = () => {
    try {
      localStorage.setItem('aecs:night', dark ? 'no' : 'yes');
      window.dispatchEvent(new Event('storage'));
    } catch {}
  };
  return (
    <div
      className="desk cabin"
      data-night={dark}
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false);
      }}
    >
      <aside>
        <AecsBrand href="/" />
        <button
          type="button"
          aria-label="Dark mode"
          aria-pressed={dark}
          className="modeSwitch"
          onClick={switchTheme}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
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
            Account Settings
          </Link>
          <Link href="/learn/plan" className="asideGoalCard">
            <span className="asideGoalIcon">
              <Target />
            </span>
            <strong>Your Goal. Our Support.</strong>
            <small>Achieve your English &amp; exam goals with confidence!</small>
          </Link>
        </nav>
        <svg className="asideSkyline" viewBox="0 0 240 68" aria-hidden="true">
          <path
            fill="currentColor"
            d="M0 68V52h16v-8h10v8h12V34h12v18h10V26l6-14 6 14v26h10V38h18v14h10V22h14v30h8V32h12v20h10V18l7-12 7 12v34h10V40h16v12h12v-6h14v22H0Z"
          />
        </svg>
      </aside>
      <main className="work">{children}</main>
      <Suspense fallback={null}>
        <Pocket />
      </Suspense>
    </div>
  );
}
