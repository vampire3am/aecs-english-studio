'use client';

import { useState } from 'react';
import {
  Cpu,
  Atom,
  ChartNoAxesCombined,
  MountainSnow,
  MessagesSquare,
  Trees,
  PencilLine,
  Rabbit,
  BookOpen,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { BOOKS_LIBRARY, type BookItem } from '@/data/books';
import { DIFFICULTY_META, GRAMMAR_TOPICS, type Difficulty } from '@/data/curriculum';
import { ChallengeModal } from './ChallengeModal';

interface BookLibraryTabProps {
  age: number;
  completedBookSlugs: string[];
  onStatsUpdate: (stats: { xp?: number }) => void;
  onBookRead: (bookSlug: string) => void;
}

export function BookLibraryTab({
  age,
  completedBookSlugs,
  onStatsUpdate,
  onBookRead,
}: BookLibraryTabProps) {
  const [message, notify] = useState('');
  const [filter, setFilter] = useState<'all' | Difficulty>('all');
  const [activeBook, setActiveBook] = useState<BookItem | null>(null);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [quizBook, setQuizBook] = useState<BookItem | null>(null);
  const [savingChapter, setSavingChapter] = useState(false);

  const ageAppropriateBooks = BOOKS_LIBRARY.filter((b) => b.minAge <= age);

  const filteredBooks =
    filter === 'all'
      ? ageAppropriateBooks
      : ageAppropriateBooks.filter((b) => b.difficulty === filter);

  const markChapterRead = async (book: BookItem) => {
    setSavingChapter(true);
    try {
      const res = await fetch('/api/books/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookSlug: book.slug,
          difficulty: book.difficulty,
          chaptersCompleted: chapterIndex + 1,
          quizPassed: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error);
        return;
      }
      notify(data.xpEarned ? 'Chapter saved · +15 XP' : 'Chapter already saved');
      if (data.student) onStatsUpdate(data.student);
      else if (typeof data.xp === 'number') {
        onStatsUpdate({ xp: data.xp });
      }
      if (data.complete) onBookRead(book.slug);
    } catch {
      notify('Unable to save. Retry.');
    } finally {
      setSavingChapter(false);
    }
  };

  if (activeBook) {
    const chapter = activeBook.chapters[chapterIndex];
    return (
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <button
            type="button"
            onClick={() => {
              setActiveBook(null);
              notify('');
              setChapterIndex(0);
            }}
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Book Library
          </button>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-extrabold ${
              DIFFICULTY_META[activeBook.difficulty].colorClass
            }`}
          >
            {DIFFICULTY_META[activeBook.difficulty].label} • {activeBook.ageTag}
          </span>
        </div>

        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">{activeBook.title}</h2>
          <p className="text-sm text-slate-500">
            By {activeBook.author} • Chapter {chapter.number}: {chapter.title}
          </p>
        </div>

        <div className="rounded-2xl bg-[#faf8f5] border border-slate-200 p-6 text-base sm:text-lg leading-relaxed text-slate-800">
          {chapter.content}
        </div>

        {/* Vocabulary Highlights */}
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
            Key Vocabulary in This Chapter
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {chapter.vocabulary.map((v) => (
              <div key={v.word} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-sm font-extrabold text-blue-700">{v.word}</p>
                <p className="text-xs text-slate-600 mt-0.5">{v.meaning}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Chapter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <div className="flex gap-2">
            {activeBook.chapters.map((ch, idx) => (
              <button
                key={ch.number}
                type="button"
                onClick={() => {
                  notify('');
                  setChapterIndex(idx);
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  idx === chapterIndex
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Chapter {ch.number}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={savingChapter}
              onClick={() => markChapterRead(activeBook)}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-emerald-500 bg-emerald-50 px-4 py-2.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-100 transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              {message || (savingChapter ? 'Saving...' : 'Mark Chapter Read (+15 XP)')}
            </button>

            <button
              type="button"
              onClick={() => setQuizBook(activeBook)}
              className="inline-flex items-center gap-2 rounded-xl border-blue-800 bg-blue-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700 active:translate-y-1 transition"
            >
              <Sparkles className="h-4 w-4" />
              Chapter quiz (+20 XP)
            </button>
          </div>
        </div>

        {quizBook && (
          <ChallengeModal
            topic={{
              ...GRAMMAR_TOPICS[0],
              difficulty: quizBook.difficulty,
              title: quizBook.title,
            }}
            age={age}
            bookSlug={quizBook.slug}
            chapter={chapterIndex}
            bookTitle={quizBook.title}
            onClose={() => setQuizBook(null)}
            onStatsUpdate={onStatsUpdate}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Difficulty Category Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'beginner', 'easy', 'intermediate', 'hard'] as const)
          .filter((t) => t === 'all' || ageAppropriateBooks.some((b) => b.difficulty === t))
          .map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setFilter(tier)}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold capitalize transition ${
                filter === tier
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tier === 'all' ? 'All Books' : DIFFICULTY_META[tier].label}
            </button>
          ))}
      </div>

      {/* Book Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {!filteredBooks.length && <p>No books at this level yet. Choose All Books.</p>}
        {filteredBooks.map((book) => {
          const meta = DIFFICULTY_META[book.difficulty];
          const Art =
            [
              Cpu,
              Atom,
              ChartNoAxesCombined,
              MountainSnow,
              MessagesSquare,
              Trees,
              PencilLine,
              Rabbit,
            ][BOOKS_LIBRARY.indexOf(book)] ?? BookOpen;
          const isRead = completedBookSlugs.includes(book.slug);
          return (
            <article
              key={book.slug}
              className="acs-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition"
            >
              <div>
                <div className="cover h-24 p-4 flex items-end justify-between text-white">
                  <Art aria-hidden size={84} strokeWidth={1.2} />
                  <span className="rounded-lg bg-[#112d58]/90 backdrop-blur-sm px-2.5 py-1 text-xs font-extrabold">
                    {meta.label}
                  </span>
                  {isRead && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Read
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {book.genre} • {book.ageTag}
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold text-slate-900">{book.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-3">{book.summary}</p>
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveBook(book);
                    notify('');
                    setChapterIndex(0);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 active:translate-y-1 transition"
                >
                  <BookOpen className="h-4 w-4" /> Read &amp; Play Quiz
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
