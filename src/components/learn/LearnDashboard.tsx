'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookMarked,
  BookOpen,
  Brain,
  ClipboardCheck,
  Flame,
  Gamepad2,
  Headphones,
  Heart,
  Layers,
  LogOut,
  Mic,
  PenTool,
  Play,
  Trophy,
} from 'lucide-react';
import { AecsBrand } from '@/components/AecsBrand';
import {
  DIFFICULTY_META,
  GRAMMAR_TOPICS,
  type Difficulty,
  type GrammarTopic,
} from '@/data/curriculum';
import { ChallengeModal } from './ChallengeModal';
const BookLibraryTab = dynamic(() => import('./BookLibraryTab').then((m) => m.BookLibraryTab), {
  loading: () => <p role="status">Opening activity…</p>,
});
const WritingCoachTab = dynamic(() => import('./WritingCoachTab').then((m) => m.WritingCoachTab), {
  loading: () => <p role="status">Opening activity…</p>,
});
const SpeakingStudioTab = dynamic(
  () => import('./SpeakingStudioTab').then((m) => m.SpeakingStudioTab),
  { loading: () => <p role="status">Opening activity…</p> },
);
const ListeningLabTab = dynamic(() => import('./ListeningLabTab').then((m) => m.ListeningLabTab), {
  loading: () => <p role="status">Opening activity…</p>,
});
const VocabPhonicsTab = dynamic(() => import('./VocabPhonicsTab').then((m) => m.VocabPhonicsTab), {
  loading: () => <p role="status">Opening activity…</p>,
});
const MockExamTab = dynamic(() => import('./MockExamTab').then((m) => m.MockExamTab), {
  loading: () => <p role="status">Opening activity…</p>,
});

interface StudentProfile {
  id: number;
  fullName: string;
  email: string;
  age: number;
  level: string;
  xp: number;
  streak: number;
  hearts: number;
}

interface GrammarProgressItem {
  topicSlug: string;
  masteryScore: number;
  lessonsCompleted: number;
}

interface LearnDashboardProps {
  initialTab?: string;
  initialStudent: StudentProfile;
  initialGrammarProgress: GrammarProgressItem[];
  initialCompletedBookSlugs: string[];
}

export function LearnDashboard({
  initialTab,
  initialStudent,
  initialGrammarProgress,
  initialCompletedBookSlugs,
}: LearnDashboardProps) {
  const router = useRouter();
  const [student, setStudent] = useState<StudentProfile>(initialStudent);
  const [grammarProg, setGrammarProg] = useState<GrammarProgressItem[]>(initialGrammarProgress);
  const [completedBooks, setCompletedBooks] = useState<string[]>(initialCompletedBookSlugs);
  const [activeTab, setActiveTab] = useState<
    'reading' | 'writing' | 'speaking' | 'listening' | 'arena' | 'vocab' | 'exam' | 'mastery'
  >(() => {
    const tabs = [
      'reading',
      'writing',
      'speaking',
      'listening',
      'arena',
      'vocab',
      'exam',
      'mastery',
    ] as const;
    return tabs.find((t) => t === initialTab) ?? 'reading';
  });
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | 'present' | 'past' | 'future' | 'grammar' | 'vocabulary'
  >('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | Difficulty>('all');
  const [activeTopic, setActiveTopic] = useState<GrammarTopic | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const isKid = student.age < 13;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      if (!(await fetch('/api/auth/logout', { method: 'POST' })).ok) throw Error();
    } catch {
      setLoggingOut(false);
      alert('Unable to sign out. Retry.');
      return;
    }
    router.push('/');
    router.refresh();
  };

  const handleStatsUpdate = (stats: { xp?: number; hearts?: number; streak?: number }) => {
    setStudent((prev) => ({
      ...prev,
      xp: stats.xp ?? prev.xp,
      hearts: stats.hearts ?? prev.hearts,
      streak: stats.streak ?? prev.streak,
    }));
  };

  const filteredTopics = GRAMMAR_TOPICS.filter((t) => {
    if (isKid && t.difficulty === 'hard') return false;
    if (difficultyFilter !== 'all' && t.difficulty !== difficultyFilter) {
      return false;
    }
    if (categoryFilter === 'all') return true;
    if (categoryFilter === 'present' || categoryFilter === 'past' || categoryFilter === 'future') {
      return t.tenseGroup === categoryFilter;
    }
    return t.category === categoryFilter;
  });

  const getMastery = (slug: string) =>
    grammarProg.find((g) => g.topicSlug === slug)?.masteryScore ?? 0;

  const recommendedTopic =
    GRAMMAR_TOPICS.filter((t) => !isKid || t.difficulty !== 'hard')
      .slice()
      .sort((a, b) => getMastery(a.slug) - getMastery(b.slug))[0] ?? GRAMMAR_TOPICS[0];

  const navItems = [
    { id: 'reading', label: 'Reading Studio', icon: BookOpen, group: 'Core Modules' },
    { id: 'writing', label: 'Writing Studio', icon: PenTool, group: 'Core Modules' },
    { id: 'speaking', label: 'Speaking & Roleplay', icon: Mic, group: 'Core Modules' },
    { id: 'listening', label: 'Listening Lab', icon: Headphones, group: 'Core Modules' },
    { id: 'arena', label: 'Grammar Section', icon: BookMarked, group: 'Supporting Tools' },
    { id: 'vocab', label: 'Vocab & Phonetics', icon: Layers, group: 'Supporting Tools' },
    { id: 'exam', label: 'Practice test', icon: ClipboardCheck, group: 'Assessment' },
    { id: 'mastery', label: 'My Progress', icon: Trophy, group: 'Assessment' },
  ] as const;

  return (
    <div className="studio min-h-screen flex flex-col bg-[#f2f7fc] text-[#141926]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#d8e4f0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <AecsBrand href="/" size="sm" />
            <div className="hidden md:block border-l border-[#d8e4f0] pl-4">
              <p className="text-sm font-extrabold text-[#141926]">{student.fullName}</p>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                {isKid ? (
                  <>
                    <Gamepad2 className="h-3.5 w-3.5 text-[#1754d8]" /> Youth Track (&lt;13)
                  </>
                ) : (
                  <>
                    <Brain className="h-3.5 w-3.5 text-[#1754d8]" /> English practice ({student.age}{' '}
                    yrs)
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 tabular-nums">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2f7fc] border border-[#d8e4f0] px-3 py-1.5 text-xs font-extrabold text-[#141926]">
              <Flame className="h-4 w-4 text-[#1754d8]" />
              <span>{student.streak}d</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2f7fc] border border-[#d8e4f0] px-3 py-1.5 text-xs font-extrabold text-[#1754d8]">
              <Trophy className="h-4 w-4 text-[#1754d8]" />
              <span>{student.xp} XP</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2f7fc] border border-[#d8e4f0] px-3 py-1.5 text-xs font-extrabold text-rose-700">
              <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
              <span>{student.hearts}</span>
            </div>
            <Link className="text-sm font-bold" href="/account">
              Account
            </Link>
            <button
              type="button"
              aria-label="Sign out"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8e4f0] bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Studio Layout: Sidebar + Main Workspace */}
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-12">
        {/* Left Studio Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <label className="block lg:hidden font-bold">
            Activity
            <select
              className="choice"
              value={activeTab}
              onChange={(e) => {
                setActiveTab(e.target.value as typeof activeTab);
                history.replaceState(null, '', '?tab=' + e.target.value);
              }}
            >
              {navItems.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <div className="hidden lg:block rounded-2xl border border-[#d8e4f0] bg-white p-4 folio-shadow space-y-4">
            {(['Core Modules', 'Supporting Tools', 'Assessment'] as const).map((group) => (
              <div key={group} className="space-y-1">
                <p className="px-3 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  {group}
                </p>
                {navItems
                  .filter((item) => item.group === group)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        aria-pressed={active}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          history.replaceState(null, '', '?tab=' + item.id);
                        }}
                        className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition ${
                          active ? 'bg-[#122c59] text-white' : 'text-slate-700 hover:bg-[#f2f7fc]'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${active ? 'text-blue-100' : 'text-slate-500'}`}
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
              </div>
            ))}

            <div className="pt-3 border-t border-[#d8e4f0]">
              <Link
                href="/grammar"
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#1754d8]/40 bg-blue-50 px-3 py-2.5 text-xs font-extrabold text-[#1245ad] hover:bg-orange-100 transition"
              >
                <BookMarked className="h-4 w-4" /> Full Grammar Reference
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          <section className="banner">
            <p className="kicker">Welcome, {student.fullName.split(' ')[0]}</p>
            <h1>{navItems.find((t) => t.id === activeTab)?.label}</h1>
          </section>
          <nav className="flex flex-wrap gap-4 text-sm font-bold text-blue-800">
            <Link href="/learn">Dashboard</Link>
            <Link href="/learn/plan">Study plan</Link>
            <Link href="/classes">Classes</Link>
            <Link href="/lab">Skills assessment</Link>
            <Link href="/history">Review work</Link>
          </nav>
          {activeTab === 'reading' && (
            <BookLibraryTab
              age={student.age}
              completedBookSlugs={completedBooks}
              onStatsUpdate={handleStatsUpdate}
              onBookRead={(slug) =>
                setCompletedBooks((prev) => (prev.includes(slug) ? prev : [...prev, slug]))
              }
            />
          )}
          {activeTab === 'writing' && (
            <WritingCoachTab age={student.age} onStatsUpdate={handleStatsUpdate} />
          )}
          {activeTab === 'speaking' && (
            <SpeakingStudioTab age={student.age} onStatsUpdate={handleStatsUpdate} />
          )}
          {activeTab === 'listening' && (
            <ListeningLabTab age={student.age} onStatsUpdate={handleStatsUpdate} />
          )}
          {activeTab === 'vocab' && (
            <VocabPhonicsTab age={student.age} onStatsUpdate={handleStatsUpdate} />
          )}
          {activeTab === 'exam' && <MockExamTab onStatsUpdate={handleStatsUpdate} />}
          {activeTab === 'arena' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d8e4f0] bg-white p-5 folio-shadow">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#1754d8]">
                    Recommended 5-Question Round
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold text-[#141926]">
                    {recommendedTopic.title}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Lowest mastery ({getMastery(recommendedTopic.slug)}%) · Unlimited AI questions checked server-side
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTopic(recommendedTopic)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1754d8] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#11399d] transition"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  Quick Start Round
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: 'All Topics' },
                    { id: 'present', label: 'Present Tenses' },
                    { id: 'past', label: 'Past Tenses' },
                    { id: 'future', label: 'Future Tenses' },
                    { id: 'grammar', label: 'Core Grammar' },
                    { id: 'vocabulary', label: 'Vocabulary' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setCategoryFilter(
                          c.id as 'all' | 'present' | 'past' | 'future' | 'grammar' | 'vocabulary',
                        )
                      }
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                        categoryFilter === c.id
                          ? 'bg-[#1754d8] text-white'
                          : 'bg-white border border-[#d8e4f0] text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'beginner', 'easy', 'intermediate', 'hard'] as const)
                    .filter((d) => !isKid || d !== 'hard')
                    .map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDifficultyFilter(d)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-extrabold capitalize transition ${
                          difficultyFilter === d
                            ? 'bg-[#122c59] text-white'
                            : 'bg-[#f2ede4] text-slate-700 hover:bg-[#d8e4f0]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {filteredTopics.map((topic) => {
                  const meta = DIFFICULTY_META[topic.difficulty];
                  const mastery = getMastery(topic.slug);
                  return (
                    <article
                      key={topic.slug}
                      className="acs-card flex flex-col justify-between rounded-2xl border border-[#d8e4f0] bg-white p-5 folio-shadow"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${meta.colorClass}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-xs font-extrabold text-emerald-700 tabular-nums">
                            {mastery}% Mastery
                          </span>
                        </div>

                        <h3 className="mt-3 text-lg font-extrabold text-[#141926]">
                          {topic.title}
                        </h3>
                        <p className="mt-1.5 text-xs font-mono text-[#1754d8] bg-blue-50 rounded-lg px-2.5 py-1.5">
                          {topic.formula}
                        </p>
                        <p className="mt-2.5 text-sm text-slate-600">
                          {isKid ? topic.kidTip : topic.shortRule}
                        </p>

                        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#f2ede4]">
                          <div
                            className="h-full rounded-full bg-[#1754d8] transition-all"
                            style={{ width: `${mastery}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTopic(topic)}
                        className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#122c59] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#192b6b] transition"
                      >
                        <Play className="h-3.5 w-3.5 fill-white" />
                        Practice Module
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
          {activeTab === 'mastery' && (
            <Link className="primary" href="/history">
              Review saved work
            </Link>
          )}{' '}
          {activeTab === 'mastery' && (
            <div className="grid gap-6 md:grid-cols-3 tabular-nums">
              <div className="rounded-2xl border border-[#d8e4f0] bg-white p-6 folio-shadow">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Total Experience
                </p>
                <p className="mt-2 text-4xl font-extrabold text-[#1754d8]">{student.xp} XP</p>
                <p className="mt-1 text-xs text-slate-500">
                  Level {Math.floor(student.xp / 100) + 1} AECS Scholar
                </p>
              </div>
              <div className="rounded-2xl border border-[#d8e4f0] bg-white p-6 folio-shadow">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Readings Completed
                </p>
                <p className="mt-2 text-4xl font-extrabold text-[#1754d8]">
                  {completedBooks.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">Age-calibrated reading library</p>
              </div>
              <div className="rounded-2xl border border-[#d8e4f0] bg-white p-6 folio-shadow">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Daily Streak
                </p>
                <p className="mt-2 text-4xl font-extrabold text-emerald-700">
                  {student.streak} Days
                </p>
                <p className="mt-1 text-xs text-slate-500">Consistent daily practice</p>
              </div>
            </div>
          )}
        </main>
      </div>

      {activeTopic && (
        <ChallengeModal
          topic={activeTopic}
          age={student.age}
          onClose={() => {
            setActiveTopic(null);
            fetch('/api/auth/me')
              .then((r) => r.json())
              .then((d) => {
                if (Array.isArray(d.grammarProgress)) {
                  setGrammarProg(d.grammarProgress);
                }
              })
              .catch(() => {});
          }}
          onStatsUpdate={handleStatsUpdate}
        />
      )}
    </div>
  );
}
