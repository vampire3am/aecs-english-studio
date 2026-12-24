'use client';

import { useState } from 'react';
import { Eye, EyeOff, Headphones, Sparkles, Square, Volume2 } from 'lucide-react';
import { BOOKS_LIBRARY, type BookItem } from '@/data/books';
import { DIFFICULTY_META, GRAMMAR_TOPICS, type Difficulty } from '@/data/curriculum';
import { ChallengeModal } from './ChallengeModal';

interface ListeningLabTabProps {
  age: number;
  onStatsUpdate: (stats: { xp?: number }) => void;
}

export function ListeningLabTab({ age, onStatsUpdate }: ListeningLabTabProps) {
  const ageBooks =
    age >= 13
      ? BOOKS_LIBRARY.filter((b) => b.minAge >= 13)
      : BOOKS_LIBRARY.filter((b) => b.minAge < 13);

  const [tier, setTier] = useState<'all' | Difficulty>('all');
  const [accent, setAccent] = useState<'en-US' | 'en-GB' | 'en-AU'>('en-GB');
  const [selectedBook, setSelectedBook] = useState<BookItem>(ageBooks[0] ?? BOOKS_LIBRARY[0]);
  const [showTranscript, setShowTranscript] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [quizBook, setQuizBook] = useState<BookItem | null>(null);

  const filtered =
    tier === 'all'
      ? ageBooks
      : ageBooks.filter((b) => b.difficulty === tier);

  const chapter = selectedBook.chapters[0];

  const playAudio = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `${selectedBook.title}. ${chapter.title}. ${chapter.content}`
    );
    utter.lang = accent;
    utter.rate = rate;
    window.speechSynthesis.speak(utter);
  };

  const stopAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(['all', 'beginner', 'easy', 'intermediate', 'hard'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTier(t)}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold capitalize transition ${
              tier === t
                ? 'bg-[#2546b0] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Track List */}
        <div className="lg:col-span-5 space-y-3">
          {filtered.map((b) => {
            const active = b.slug === selectedBook.slug;
            return (
              <button
                key={b.slug}
                type="button"
                onClick={() => {
                  stopAudio();
                  setSelectedBook(b);
                }}
                className={`w-full text-left rounded-2xl border-2 p-4 transition ${
                  active
                    ? 'border-[#2546b0] bg-blue-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    {b.title}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                      DIFFICULTY_META[b.difficulty].colorClass
                    }`}
                  >
                    {DIFFICULTY_META[b.difficulty].label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{b.summary}</p>
              </button>
            );
          })}
        </div>

        {/* Audio Player & Comprehension */}
        <div className="lg:col-span-7 rounded-3xl border-2 border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#ea6a1b]">
            <Headphones className="h-4 w-4" /> Audio Listening Lab
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {selectedBook.title}
            </h2>
            <p className="text-sm text-slate-500">
              Track 1: {chapter.title} • {selectedBook.ageTag}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-4">
            <button
              type="button"
              onClick={playAudio}
              className="inline-flex items-center gap-2 rounded-xl border-b-4 border-[#1a3385] bg-[#2546b0] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#1e3a96] active:border-b-0 active:translate-y-1 transition"
            >
              <Volume2 className="h-4 w-4" /> Listen Now
            </button>

            <button
              type="button"
              onClick={stopAudio}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Square className="h-3.5 w-3.5" /> Stop
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <select
                value={accent}
                onChange={(e) => setAccent(e.target.value as 'en-US' | 'en-GB' | 'en-AU')}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700"
              >
                <option value="en-GB">UK Accent</option>
                <option value="en-US">US Accent</option>
                <option value="en-AU">AU Accent</option>
              </select>
              {[0.75, 1.0, 1.2].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setRate(spd)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                    rate === spd
                      ? 'bg-[#ea6a1b] text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowTranscript((s) => !s)}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2546b0] hover:underline"
            >
              {showTranscript ? (
                <>
                  <EyeOff className="h-4 w-4" /> Hide Transcript (Challenge Mode)
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" /> Reveal Audio Transcript
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setQuizBook(selectedBook)}
              className="inline-flex items-center gap-2 rounded-xl border-b-4 border-[#c4520d] bg-[#ea6a1b] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#d65c12] active:border-b-0 active:translate-y-1 transition"
            >
              <Sparkles className="h-4 w-4" /> Take AI Listening Quiz
            </button>
          </div>

          {showTranscript && (
            <div className="rounded-2xl bg-[#f8fafc] border border-slate-200 p-5 text-sm leading-relaxed text-slate-700">
              {chapter.content}
            </div>
          )}
        </div>
      </div>

      {quizBook && (
        <ChallengeModal
          topic={{
            ...GRAMMAR_TOPICS[0],
            difficulty: quizBook.difficulty,
            title: `Listening Quiz: ${quizBook.title}`,
          }}
          age={age}
          bookSlug={quizBook.slug}
          bookTitle={quizBook.title}
          onClose={() => setQuizBook(null)}
          onStatsUpdate={onStatsUpdate}
        />
      )}
    </div>
  );
}
