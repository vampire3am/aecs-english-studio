'use client';

import { useState, useEffect } from 'react';
import { Eye, EyeOff, Headphones, Sparkles, Square, Volume2 } from 'lucide-react';
import { BOOKS_LIBRARY, type BookItem } from '@/data/books';
import { DIFFICULTY_META, GRAMMAR_TOPICS, type Difficulty } from '@/data/curriculum';
import { speakBrowser, stopSpeaking } from '@/lib/speech';
import { ChallengeModal } from './ChallengeModal';

interface ListeningLabTabProps {
  age: number;
  onStatsUpdate: (stats: { xp?: number }) => void;
}

export function ListeningLabTab({ age, onStatsUpdate }: ListeningLabTabProps) {
  useEffect(() => () => stopSpeaking(), []);
  const ageBooks = BOOKS_LIBRARY.filter((b) => b.minAge <= age);

  const [tier, setTier] = useState<'all' | Difficulty>('all');
  const [accent, setAccent] = useState<'en-US' | 'en-GB' | 'en-AU'>('en-GB');
  const [selectedBook, setSelectedBook] = useState<BookItem>(ageBooks[0] ?? BOOKS_LIBRARY[0]);
  const [showTranscript, setShowTranscript] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hasListened, setHasListened] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [quizBook, setQuizBook] = useState<BookItem | null>(null);

  const filtered = tier === 'all' ? ageBooks : ageBooks.filter((b) => b.difficulty === tier);

  const [track, setTrack] = useState(0);
  const chapter = selectedBook.chapters[track] ?? selectedBook.chapters[0];

  const playAudio = () => {
    const paragraphs = chapter.content.split(/\n+/).filter((line) => line.trim());
    const narration = paragraphs
      .map((line, i) => (i % 2 ? 'Sarah: ' : 'James: ') + line)
      .join('\n');
    speakBrowser(`Sarah: ${selectedBook.title}. ${chapter.title}.\n${narration}`, {
      accent,
      rate,
      dialogue: true,
      onStart: () => setPlaying(true),
      onEnd: () => {
        setPlaying(false);
        setHasListened(true);
      },
      onError: () => {
        setPlaying(false);
        setShowTranscript(true);
      },
    });
  };

  const stopAudio = () => {
    stopSpeaking();
    setPlaying(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(['all', 'beginner', 'easy', 'intermediate', 'hard'] as const)
          .filter((t) => t === 'all' || ageBooks.some((b) => b.difficulty === t))
          .map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                stopAudio();
                setTier(t);
                setTrack(0);
                setShowTranscript(false);
                setSelectedBook(
                  ageBooks.find((b) => t === 'all' || b.difficulty === t) ?? selectedBook,
                );
              }}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold capitalize transition ${
                tier === t
                  ? 'bg-[#1754d8] text-white'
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
                  setTrack(0);
                  setHasListened(false);
                  setShowTranscript(false);
                  setSelectedBook(b);
                }}
                className={`w-full text-left rounded-2xl border-2 p-4 transition ${
                  active
                    ? 'border-[#1754d8] bg-blue-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900">{b.title}</span>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-extrabold ${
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
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1754d8]">
            <Headphones className="h-4 w-4" /> Audio Listening Lab
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">{selectedBook.title}</h2>
            <p className="text-sm text-slate-500">
              <select
                className="choice"
                aria-label="Listen to chapter"
                value={track}
                onChange={(e) => {
                  stopAudio();
                  setHasListened(false);
                  setShowTranscript(false);
                  setTrack(Number(e.target.value));
                }}
              >
                {selectedBook.chapters.map((c, i) => (
                  <option key={i} value={i}>
                    {c.title}
                  </option>
                ))}
              </select>{' '}
              Track {track + 1} · {chapter.title} • {selectedBook.ageTag}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-4">
            <button
              type="button"
              onClick={playAudio}
              className="inline-flex items-center gap-2 rounded-xl border-[#1a3385] bg-[#1754d8] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#1e3a96] active:translate-y-1 transition"
            >
              <Volume2 className="h-4 w-4" /> {playing ? 'Restart Audio' : 'Listen Now'}
            </button>

            <button
              type="button"
              onClick={stopAudio}
              disabled={!playing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-45"
            >
              <Square className="h-3.5 w-3.5" /> Stop
            </button>
            {playing && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800">
                Playing…
              </span>
            )}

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
                      ? 'bg-[#1754d8] text-white'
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
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1754d8] hover:underline"
            >
              {showTranscript ? (
                <>
                  <EyeOff className="h-4 w-4" /> Hide Transcript (Challenge Mode)
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" />{' '}
                  {hasListened
                    ? 'Review Audio Transcript'
                    : 'Reveal Transcript (Skip Blind Listen)'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setQuizBook(selectedBook)}
              className="inline-flex items-center gap-2 rounded-xl border-[#1245ad] bg-[#1754d8] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#11399d] active:translate-y-1 transition"
            >
              <Sparkles className="h-4 w-4" /> Check comprehension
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
          mode="listening"
          chapter={track}
          bookTitle={quizBook.title}
          onClose={() => setQuizBook(null)}
          onStatsUpdate={onStatsUpdate}
        />
      )}
    </div>
  );
}
