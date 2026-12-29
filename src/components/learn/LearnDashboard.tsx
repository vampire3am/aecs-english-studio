'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import Link from 'next/link';
import {
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Flame,
  Headphones,
  Heart,
  Layers,
  Mic,
  PenTool,
  Play,
  Trophy,
  Zap,
} from 'lucide-react';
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

  const isKid = student.age < 13;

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
    { id: 'reading', label: 'Reading Studio', icon: BookOpen },
    { id: 'writing', label: 'Writing Studio', icon: PenTool },
    { id: 'speaking', label: 'Speaking & Roleplay', icon: Mic },
    { id: 'listening', label: 'Listening Lab', icon: Headphones },
    { id: 'arena', label: 'Grammar Section', icon: BookMarked },
    { id: 'vocab', label: 'Vocab & Phonetics', icon: Layers },
    { id: 'exam', label: 'Practice Test', icon: ClipboardCheck },
    { id: 'mastery', label: 'My Progress', icon: Trophy },
  ] as const;

  const activeItem = navItems.find((t) => t.id === activeTab) ?? navItems[0];

  return (
    <div className="studioWorkspace space-y-6">
      {/* Unified Workspace Header matching Overview.tsx */}
      <header className="helloRow">
        <div>
          <h1>{activeItem.label}</h1>
          <p>
            {student.fullName.split(' ')[0]} <span>·</span>{' '}
            {isKid ? 'Youth Track (<13)' : `English studio (${student.age} yrs)`}
          </p>
        </div>
        <div className="personal">
          <Link href="/learn/progress" title="Consecutive practice days">
            <Flame />
            {student.streak}
            <span>day{student.streak === 1 ? '' : 's'}</span>
          </Link>
          <Link href="/learn/resources" title="Experience earned in workshops">
            <Zap />
            {student.xp} XP
          </Link>
          <Link href="/learn/practice" className="heartPill" title="Daily hearts remaining">
            <Heart />
            {student.hearts}
          </Link>
          <Link href="/account" aria-label="My account">
            {student.fullName.trim().charAt(0).toUpperCase()}
          </Link>
        </div>
      </header>

      {/* Unified Workshop Switcher */}
      <div className="studioTabBar" role="tablist" aria-label="Studio workshops">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                history.replaceState(null, '', '?tab=' + item.id);
              }}
              className="studioTabPill"
              data-active={active}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <Link href="/grammar" className="studioTabRef">
          <BookMarked className="h-4 w-4" />
          <span>Grammar reference</span>
        </Link>
      </div>

      {/* Active Workshop Content */}
      <div className="space-y-6">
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
            <div className="box flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#225be7]">
                  Recommended 5-Question Round
                </p>
                <h2 className="mt-1 text-lg font-extrabold">{recommendedTopic.title}</h2>
                <p className="text-xs text-slate-500">
                  Lowest mastery ({getMastery(recommendedTopic.slug)}%) · Unlimited AI questions
                  checked server-side
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopic(recommendedTopic)}
                className="btn"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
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
                    className="studioFilterPill"
                    data-active={categoryFilter === c.id}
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
                      className="studioFilterPill capitalize"
                      data-active={difficultyFilter === d}
                      data-tone="subtle"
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
                    className="acs-card box flex flex-col justify-between p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${meta.colorClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-xs font-extrabold text-emerald-600 tabular-nums">
                          {mastery}% Mastery
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg font-extrabold">{topic.title}</h3>
                      <p className="studioFormula mt-1.5 text-xs font-mono rounded-lg px-2.5 py-1.5">
                        {topic.formula}
                      </p>
                      <p className="mt-2.5 text-sm text-slate-600">
                        {isKid ? topic.kidTip : topic.shortRule}
                      </p>

                      <div className="studioTrack mt-4 h-2 w-full overflow-hidden rounded-full">
                        <div
                          className="h-full rounded-full bg-[#225be7] transition-all"
                          style={{ width: `${mastery}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTopic(topic)}
                      className="btn mt-5 w-full"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Practice Module
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}
        {activeTab === 'mastery' && (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-3 tabular-nums">
              <div className="box p-6">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Total Experience
                </p>
                <p className="mt-2 text-4xl font-extrabold text-[#225be7]">{student.xp} XP</p>
                <p className="mt-1 text-xs text-slate-500">
                  Level {Math.floor(student.xp / 100) + 1} AECS Scholar
                </p>
              </div>
              <div className="box p-6">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Readings Completed
                </p>
                <p className="mt-2 text-4xl font-extrabold text-[#225be7]">
                  {completedBooks.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">Age-calibrated reading library</p>
              </div>
              <div className="box p-6">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Daily Streak
                </p>
                <p className="mt-2 text-4xl font-extrabold text-emerald-600">
                  {student.streak} Days
                </p>
                <p className="mt-1 text-xs text-slate-500">Consistent daily practice</p>
              </div>
            </div>
            <div>
              <Link className="btn" href="/history">
                Review saved work →
              </Link>
            </div>
          </div>
        )}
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
