'use client';

import { useState } from 'react';
import {
  BookMarked,
  Brain,
  Gamepad2,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  DIFFICULTY_META,
  GRAMMAR_TOPICS,
  type Difficulty,
  type GrammarTopic,
} from '@/data/curriculum';
import { GRAMMAR_TO_LESSON } from '@/lib/lessons';
import Link from 'next/link';
import { ChallengeModal } from './learn/ChallengeModal';

const SUBGROUP_TABS = [
  { id: 'all', label: 'Complete Grammar (All)' },
  { id: 'present-tenses', label: 'Present Tenses' },
  { id: 'past-tenses', label: 'Past Tenses' },
  { id: 'future-tenses', label: 'Future Tenses' },
  { id: 'parts-of-speech', label: 'Parts of Speech' },
  { id: 'sentence-mechanics', label: 'Articles, Modals & Rules' },
  { id: 'advanced-syntax', label: 'Voice, Conditionals & Speech' },
  { id: 'vocabulary-fluency', label: 'Phrasal Verbs & IELTS' },
] as const;

export function GrammarExplorer({ defaultAge = 14 }: { defaultAge?: number }) {
  const [subGroup, setSubGroup] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'kid' | 'master'>(
    defaultAge < 13 ? 'kid' : 'master'
  );
  const [activeTopic, setActiveTopic] = useState<GrammarTopic | null>(null);

  const filtered = GRAMMAR_TOPICS.filter((t) => {
    if (subGroup !== 'all' && t.subGroup !== subGroup) return false;
    if (difficulty !== 'all' && t.difficulty !== difficulty) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.formula.toLowerCase().includes(q) ||
        t.shortRule.toLowerCase().includes(q) ||
        t.examples.some((e) => e.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Search + Mode Controls */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
            <input aria-label="Search grammar"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any tense, rule, formula, or example (e.g. Past Perfect, Conditionals, Articles)..."
              className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 outline-none focus:border-[#1754d8] focus:bg-white transition"
            />
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setViewMode('kid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 transition ${
                viewMode === 'kid'
                  ? 'bg-[#1754d8] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Gamepad2 className="h-3.5 w-3.5" /> Kids Mode (&lt;13)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('master')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 transition ${
                viewMode === 'master'
                  ? 'bg-[#1754d8] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Brain className="h-3.5 w-3.5" /> Mastery Mode (13+)
            </button>
          </div>
        </div>

        {/* SubGroup Tabs */}
        <div className="flex flex-wrap gap-2">
          {SUBGROUP_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubGroup(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                subGroup === tab.id
                  ? 'bg-[#1754d8] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Difficulty Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mr-1">
            Level:
          </span>
          {(['all', 'beginner', 'easy', 'intermediate', 'hard'] as const).map(
            (lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`rounded-lg px-3 py-1 text-xs font-extrabold capitalize transition ${
                  difficulty === lvl
                    ? 'bg-[#1754d8] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {lvl}
              </button>
            )
          )}
          <span className="ml-auto text-xs font-bold text-slate-400">
            Showing {filtered.length} of {GRAMMAR_TOPICS.length} modules
          </span>
        </div>
      </div>

      {/* Complete Grammar Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((topic) => {
          const meta = DIFFICULTY_META[topic.difficulty];
          return (
            <article
              key={topic.slug}
              className="acs-card flex flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-sm hover:border-[#1754d8]/40 hover:shadow-md transition"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1754d8]">
                    <BookMarked className="h-3.5 w-3.5 text-[#1754d8]" />
                    {topic.category}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${meta.colorClass}`}
                  >
                    {meta.label}
                  </span>
                </div>

                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {topic.title}
                  </h2>
                  <p className="mt-2 rounded-xl bg-blue-50/90 border border-blue-100 px-3 py-2 text-xs font-mono font-semibold text-[#1754d8]">
                    {topic.formula}
                  </p>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {viewMode === 'kid' ? topic.kidTip : topic.shortRule}
                </p>

                {/* Affirmative / Negative / Question */}
                {topic.structures && (
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-xs">
                    <p>
                      <span className="font-extrabold text-emerald-700">(+) Affirmative: </span>
                      <span className="text-slate-700">{topic.structures.affirmative}</span>
                    </p>
                    <p>
                      <span className="font-extrabold text-rose-700">(−) Negative: </span>
                      <span className="text-slate-700">{topic.structures.negative}</span>
                    </p>
                    <p>
                      <span className="font-extrabold text-[#1754d8]">(?) Question: </span>
                      <span className="text-slate-700">{topic.structures.question}</span>
                    </p>
                  </div>
                )}

                {/* Signal Words */}
                {topic.signalWords && topic.signalWords.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mr-1">
                      Clue Words:
                    </span>
                    {topic.signalWords.map((w) => (
                      <span
                        key={w}
                        className="rounded-lg bg-blue-50 border border-orange-200/80 px-2 py-0.5 text-xs font-bold text-[#1245ad]"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                )}

                {/* Examples */}
                <div className="space-y-1">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Examples
                  </p>
                  <ul className="space-y-1 text-xs font-medium text-slate-700">
                    {topic.examples.map((ex, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1754d8] mt-0.5" />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTopic(topic)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border-[#1a3385] bg-[#1754d8] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#1e3a96] active:translate-y-1 transition"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Practice {topic.title}
                </button>
                {GRAMMAR_TO_LESSON[topic.slug] && (
                  <Link
                    href={'/learn/course?lesson=' + encodeURIComponent(GRAMMAR_TO_LESSON[topic.slug])}
                    className="inline-flex items-center justify-center rounded-2xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-[#1754d8] hover:bg-blue-50 transition"
                  >
                    Lesson →
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {activeTopic && (
        <ChallengeModal preview
          topic={activeTopic}
          age={viewMode === 'kid' ? 10 : 16}
          onClose={() => setActiveTopic(null)}
          onStatsUpdate={() => {}}
        />
      )}
    </div>
  );
}
