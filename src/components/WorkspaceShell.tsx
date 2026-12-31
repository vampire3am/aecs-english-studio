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
  ['/learn', 'Home', House, 'Learning'],
  ['/learn/course', 'Learn', BookOpen, ''],
  ['/learn/practice', 'Practice', Shapes, ''],
  ['/learn/exams', 'Exams', GraduationCap, ''],
  ['/learn/tutor', 'Tutor', MessagesSquare, ''],
  ['/learn/progress', 'Progress', ChartNoAxesCombined, 'My space'],
  ['/learn/plan', 'My Journey', CalendarDays, ''],
  ['/learn/notebook', 'Revision', NotebookPen, ''],
  ['/learn/words', 'Vocabulary', Layers, ''],
  ['/learn/resources', 'Resources', Folder, ''],
  ['/placement', 'Placement', GraduationCap, ''],
] as const;
function Navigation({ path }: { path?: string }) {
  const [intent, setIntent] = useState<string>();
  return (
    <>
      {links.map(([href, label, Icon, group]) => (
        <span className="navItem" key={href}>
          {group && <span className="navGroup">{group}</span>}
          <Link
            title={label}
            onPointerEnter={() => setIntent(href)}
            onFocus={() => setIntent(href)}
            onTouchStart={() => setIntent(href)}
            prefetch={
              path &&
              path !== href &&
              (intent === href ||
                (path === '/learn' && (href === '/learn/course' || href === '/learn/practice')) ||
                (path === '/learn/plan' && href === '/learn/practice') ||
                (path === '/learn/practice' && href === '/learn/progress'))
                ? true
                : null
            }
            href={href}
            aria-current={path === href ? 'page' : undefined}
          >
            <Icon />
            {label}
          </Link>
        </span>
      ))}
    </>
  );
}
function Pocket({ onMore }: { onMore: () => void }) {
  const path = usePathname();
  return (
    <div className="pocket">
      {[
        ['/learn', 'Home', House],
        ['/learn/course', 'Learn', BookOpen],
        ['/learn/practice', 'Practice', Shapes],
        ['/learn/exams', 'Exams', GraduationCap],
      ].map(([href, label, Icon]) => {
        const ItemIcon = Icon as typeof House;
        const target = String(href);
        return (
          <Link key={target} aria-current={path === target ? 'page' : undefined} href={target}>
            <ItemIcon />
            {String(label)}
          </Link>
        );
      })}
      <button type="button" onClick={onMore} aria-label="More studio tools">
        <Menu />
        More
      </button>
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
    links.find(([href]) => href === path)?.[1] ||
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
        <Pocket onMore={() => set((prev) => !prev)} />
      </Suspense>
    </div>
  );
}
