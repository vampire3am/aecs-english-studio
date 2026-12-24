'use client';

import { localQuestion } from '@/lib/exercise';
import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { GRAMMAR_TOPICS, type GrammarTopic } from '@/data/curriculum';
import type { GeneratedQuestion } from '@/lib/gemini';

interface ChallengeModalProps {
  preview?: boolean;
  topic: GrammarTopic;
  age: number;
  chapter?: number;
  mode?: 'reading' | 'listening';
  bookSlug?: string;
  bookTitle?: string;
  onClose: () => void;
  onStatsUpdate: (stats: { xp?: number; hearts?: number; streak?: number }) => void;
}

export function ChallengeModal({
  topic,
  preview = false,
  age,
  chapter = 0,
  mode = 'reading',
  bookSlug,
  bookTitle,
  onClose,
  onStatsUpdate,
}: ChallengeModalProps) {
  const isKid = age < 13;
  const [message, notify] = useState('');
  const [question, setQuestion] = useState<GeneratedQuestion | null>(null);
  const [loading, setLoading] = useState(true);
  const [avoidPrompts, setAvoidPrompts] = useState<string[]>([]);

  // Answer state
  const [selectedOption, setSelectedOption] = useState('');
  const [blankInput, setBlankInput] = useState('');
  const [selectedTiles, setSelectedTiles] = useState<string[]>([]);
  const [availableTiles, setAvailableTiles] = useState<string[]>([]);

  // Result state
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const runTransition = (fn: () => void) => {
    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      (
        document as Document & { startViewTransition: (cb: () => void) => void }
      ).startViewTransition(fn);
    } else {
      fn();
    }
  };

  const fetchFreshQuestion = useCallback(
    async (historyToAvoid: string[]) => {
      setQuestion(null);
      notify('');
      if (preview) {
        const q = localQuestion(
          GRAMMAR_TOPICS.find((t) => t.slug === topic.slug) ?? GRAMMAR_TOPICS[0],
          historyToAvoid.length,
          'tile_builder',
        );
        setAvailableTiles(q.tiles ?? []);
        setQuestion(q);
        setSelectedTiles([]);
        setResult(null);
        setAvoidPrompts([...historyToAvoid, q.prompt]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setResult(null);
      setSelectedOption('');
      setBlankInput('');
      setSelectedTiles([]);
      setAvailableTiles([]);

      try {
        const res = await fetch('/api/ai/generate-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topicSlug: topic.slug,
            difficulty: topic.difficulty,
            avoidPrompts: historyToAvoid.slice(-20),
            bookSlug,
            chapter,
            mode,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data.error);
          return;
        }
        if (data.question) {
          const q: GeneratedQuestion = data.question;
          setQuestion(q);
          setAvoidPrompts((prev) => [...prev, q.prompt]);
          if (q.type === 'tile_builder' && q.tiles) {
            setAvailableTiles(q.tiles);
          }
        }
      } catch (err) {
        console.error('Question fetch error:', err);
      } finally {
        setLoading(false);
      }
    },
    [topic.slug, topic.difficulty, preview, bookSlug, chapter, mode],
  );

  useEffect(() => {
    const timer = setTimeout(() => fetchFreshQuestion([]), 0);
    return () => clearTimeout(timer);
  }, [fetchFreshQuestion]);

  const pickTile = (word: string, idx: number) => {
    if (result !== null) return;
    runTransition(() => {
      setAvailableTiles((prev) => prev.filter((_, i) => i !== idx));
      setSelectedTiles((prev) => [...prev, word]);
    });
  };

  const unpickTile = (word: string, idx: number) => {
    if (result !== null) return;
    runTransition(() => {
      setSelectedTiles((prev) => prev.filter((_, i) => i !== idx));
      setAvailableTiles((prev) => [...prev, word]);
    });
  };

  const resetTiles = () => {
    if (!question?.tiles || result !== null) return;
    runTransition(() => {
      setSelectedTiles([]);
      setAvailableTiles(question.tiles ?? []);
    });
  };

  const checkAnswer = async () => {
    if (!question) return;
    let userAnswer = '';
    if (question.type === 'tile_builder') {
      userAnswer = selectedTiles.join(' ').trim();
    } else if (question.type === 'fill_blank') {
      userAnswer = blankInput.trim();
    } else {
      userAnswer = selectedOption.trim();
    }

    if (preview) {
      setResult(userAnswer === question.correctAnswer ? 'correct' : 'wrong');
      return;
    }
    setSubmitting(true);
    notify('');
    try {
      const res = await fetch('/api/progress/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: (question as GeneratedQuestion & { key: string }).key,
          answer: userAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error);
        return;
      }
      setQuestion({
        ...question,
        correctAnswer: data.correctAnswer,
        explanation: data.explanation,
      });
      setResult(data.isCorrect ? 'correct' : 'wrong');
      if (data.student) onStatsUpdate(data.student);
    } catch {
      notify('Connection interrupted. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const canCheck =
    question?.type === 'tile_builder'
      ? selectedTiles.length > 0
      : question?.type === 'fill_blank'
        ? blankInput.trim().length > 0
        : selectedOption.length > 0;

  return (
    <dialog
      aria-label="Practice question"
      onCancel={onClose}
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      className="w-screen h-dvh max-w-none max-h-none fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-2xl rounded-3xl border-2 border-slate-200 bg-white p-6 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto">
        {message && <p role="alert">{message}</p>}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                  isKid ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {bookTitle ? `Book Quiz: ${bookTitle}` : topic.title}
              </span>
              {question && !question.aiPowered && (
                <small>{preview ? 'Preview · no XP' : 'Offline practice'}</small>
              )}
              {question?.aiPowered && (
                <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-700">
                  AI question
                </span>
              )}
            </div>
            {!bookSlug && (
              <p className="mt-1.5 text-xs font-mono text-slate-500">{topic.formula}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            aria-label="Close challenge"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!bookSlug && (
          <div
            className={`mt-4 rounded-2xl p-3.5 text-xs font-semibold ${
              isKid
                ? 'bg-amber-50 text-amber-900 border border-amber-200'
                : 'bg-slate-50 text-slate-700 border border-slate-200'
            }`}
          >
            <span className="font-extrabold">{isKid ? '🌟 Kid Tip: ' : '📘 Quick Rule: '}</span>
            {isKid ? topic.kidTip : topic.shortRule}
          </div>
        )}
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
            <p className="text-sm font-bold">Preparing your question…</p>
          </div>
        ) : question ? (
          <div className="mt-6 space-y-5">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                {question.instruction}
              </p>
              <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                {question.prompt}
              </h3>
            </div>

            {/* Type 1: Tile Builder */}
            {question.type === 'tile_builder' && (
              <div className="space-y-4">
                <div
                  className={`min-h-[72px] rounded-2xl border-2 border-dashed p-3.5 flex flex-wrap gap-2 items-center ${
                    result === 'correct'
                      ? 'border-emerald-400 bg-emerald-50'
                      : result === 'wrong'
                        ? 'border-rose-400 bg-rose-50'
                        : 'border-slate-300 bg-slate-50'
                  }`}
                >
                  {selectedTiles.length === 0 && (
                    <span className="text-xs font-medium text-slate-400">
                      Tap the word blocks below in the right order...
                    </span>
                  )}
                  {selectedTiles.map((word, idx) => (
                    <button
                      key={`s-${idx}-${word}`}
                      type="button"
                      onClick={() => unpickTile(word, idx)}
                      style={{ viewTransitionName: `modal-sel-${idx}` }}
                      className="word-tile-item rounded-xl border-2 border-blue-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-blue-50 active:translate-y-0.5"
                    >
                      {word}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {availableTiles.map((word, idx) => (
                    <button
                      key={`a-${idx}-${word}`}
                      type="button"
                      onClick={() => pickTile(word, idx)}
                      style={{ viewTransitionName: `modal-avail-${idx}` }}
                      className="word-tile-item rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 active:translate-y-0.5"
                    >
                      {word}
                    </button>
                  ))}
                </div>

                {result === null && (
                  <button
                    type="button"
                    onClick={resetTiles}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Clear tray
                  </button>
                )}
              </div>
            )}

            {/* Type 2: Multiple Choice */}
            {question.type === 'multiple_choice' && question.options && (
              <div className="grid gap-3 sm:grid-cols-2">
                {question.options.map((opt) => (
                  <label
                    key={opt}
                    className="choice-card cursor-pointer rounded-2xl p-4 flex items-center gap-3 bg-white"
                  >
                    <input
                      type="radio"
                      name="mc-option"
                      value={opt}
                      disabled={result !== null}
                      checked={selectedOption === opt}
                      onChange={() => setSelectedOption(opt)}
                      className="h-4 w-4 accent-blue-600"
                    />
                    <span className="text-sm font-bold text-slate-800">{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {/* Type 3: Fill in the blank */}
            {question.type === 'fill_blank' && (
              <div>
                <input
                  type="text"
                  disabled={result !== null}
                  value={blankInput}
                  onChange={(e) => setBlankInput(e.target.value)}
                  placeholder="Type your exact answer here..."
                  className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-base font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
                />
              </div>
            )}

            {/* Feedback Banner */}
            {result === 'correct' && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 space-y-1">
                <div className="flex items-center gap-2 font-extrabold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span>
                    {preview
                      ? 'Correct! Sign in to save studio practice.'
                      : isKid
                        ? 'Woohoo! +20 XP Earned! 🎉'
                        : 'Correct! +20 XP'}
                  </span>
                </div>
                <p className="text-sm">{question.explanation}</p>
              </div>
            )}

            {result === 'wrong' && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 space-y-1">
                <div className="flex items-center gap-2 font-extrabold">
                  <XCircle className="h-5 w-5 text-rose-600" />
                  <span>Not quite! Correct answer: {question.correctAnswer}</span>
                </div>
                <p className="text-sm">{question.explanation}</p>
              </div>
            )}

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              {result === null && (
                <button
                  disabled={submitting}
                  type="button"
                  onClick={() => fetchFreshQuestion(avoidPrompts)}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 transition"
                >
                  <RefreshCw className="h-4 w-4 text-blue-600" />
                  Skip question
                </button>
              )}

              {result === null ? (
                <button
                  type="button"
                  disabled={!canCheck || submitting}
                  onClick={checkAnswer}
                  className="inline-flex items-center gap-2 rounded-2xl border-emerald-700 bg-emerald-700 px-6 py-3 text-sm font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40 active:translate-y-1 transition"
                >
                  Check Answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => fetchFreshQuestion(avoidPrompts)}
                  className="inline-flex items-center gap-2 rounded-2xl border-blue-800 bg-blue-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-blue-700 active:translate-y-1 transition"
                >
                  <Flame className="h-4 w-4" /> Next question
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-rose-600">
            Could not load question.{' '}
            <button className="underline" onClick={() => fetchFreshQuestion(avoidPrompts)}>
              Try again
            </button>
          </p>
        )}
      </div>
    </dialog>
  );
}
