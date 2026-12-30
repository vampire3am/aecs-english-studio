'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useState, useSyncExternalStore } from 'react';
import { AecsBrand } from './AecsBrand';
import {
  House,
  CircleHelp,
  PanelLeft,
  Bell,
  UserRound,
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
} from 'lucide-react';
const links = [
  ['', 'Home', House],
  ['/plan', 'My Journey', CalendarDays],
  ['/practice', 'Practice Centre', Shapes],
  ['/course', 'Learn English', BookOpen],
  ['/exams', 'Exam Preparation', GraduationCap],
  ['/tutor', 'AI Tutor', MessagesSquare],
  ['/progress', 'Progress', ChartNoAxesCombined],
  ['/notebook', 'Revision', NotebookPen],
  ['/words', 'Vocabulary', Layers],
  ['/resources', 'Resources', Folder],
] as const;
function Navigation({ path }: { path?: string }) {
  const [intent, setIntent] = useState<string>();
  return (
    <>
      {links.map(([to, label, Icon]) => (
        <span className="navItem" key={to}>
          {['', '/progress'].includes(to) && (
            <span className="navGroup">{to === '' ? 'Learning' : 'My space'}</span>
          )}
          <Link
            title={label}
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
      {[links[0], links[1], links[2], links[5], links[6]].map(([to, , Icon], i) => (
        <Link
          key={to}
          aria-current={path === '/learn' + to ? 'page' : undefined}
          href={'/learn' + to}
        >
          <Icon />
          {['Home', 'Journey', 'Practice', 'Tutor', 'Progress'][i]}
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
function Location() {
  const path = usePathname();
  const name =
    links.find(([to]) => '/learn' + to === path)?.[1] ||
    (
      {
        '/account': 'Profile',
        '/learn/help': 'Help',
        '/learn/updates': 'Notifications',
        '/learn/centre': 'My Centre',
        '/learn/rehearsal': 'Timed rehearsal',
      } as Record<string, string>
    )[path] ||
    'Workspace';
  return (
    <>
      <strong>{name}</strong>
      {(path === '/learn/plan' || path === '/learn/course') && (
        <Link href={path === '/learn/plan' ? '/learn/course' : '/learn/plan'}>
          {path === '/learn/plan' ? 'Course map' : 'Weekly plan'} →
        </Link>
      )}
      {(path === '/learn/words' || path === '/learn/notebook') && (
        <Link href={path === '/learn/words' ? '/learn/notebook' : '/learn/words'}>
          {path === '/learn/words' ? 'Mistake notebook' : 'Vocabulary'} →
        </Link>
      )}
    </>
  );
}
export default function WorkspaceShell({
  children,
  membership,
}: {
  children: React.ReactNode;
  membership: React.ReactNode;
}) {
  const [compact, collapse] = useState(false);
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
      className="desk cabin studioShell"
      data-night={dark}
      data-compact={compact}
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
          {membership}
          <Link title="Settings" href="/account">
            <Settings />
            Settings
          </Link>
          <Link title="Help" href="/learn/help">
            <CircleHelp />
            Help
          </Link>
        </nav>
      </aside>
      <div className="studentBody">
        <header className="studentBar">
          <button
            type="button"
            className="railControl"
            aria-label="Collapse sidebar"
            aria-pressed={compact}
            onClick={() => collapse(!compact)}
          >
            <PanelLeft />
          </button>
          <span className="crumb">Student space　/</span>
          <Suspense fallback={null}>
            <Location />
          </Suspense>
          <button
            type="button"
            aria-label="Dark mode"
            aria-pressed={dark}
            className="modeSwitch"
            onClick={switchTheme}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <Link aria-label="Notifications" href="/learn/updates">
            <Bell />
          </Link>
          <Link aria-label="Student profile" href="/account">
            <UserRound />
          </Link>
        </header>
        <main className="work">{children}</main>
      </div>
      <Suspense fallback={null}>
        <Pocket />
      </Suspense>
    </div>
  );
}
