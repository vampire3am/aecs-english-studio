'use client';

import { localQuestion } from '@/lib/exercise';
import { speakRealistic, stopSpeaking } from '@/lib/speech';
import {
  isSoundMuted,
  playCorrectSound,
  playRoundCompleteSound,
  playTileSound,
  playWrongSound,
  toggleSoundMuted,
} from '@/lib/sound';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { GRAMMAR_TOPICS, type GrammarTopic } from '@/data/curriculum';
import type { GeneratedQuestion } from '@/lib/gemini';

const ROUND_SIZE = 5;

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

interface PrefetchEntry {
  avoidKey: string;
  promise: Promise<{ question?: GeneratedQuestion; error?: string } | null>;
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

  // Result & Round state
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [roundComplete, setRoundComplete] = useState(false);
  const [roundStats, setRoundStats] = useState({
    answered: 0,
    correct: 0,
    xp: 0,
    combo: 0,
    bestCombo: 0,
  });

  const prefetchedRef = useRef<PrefetchEntry | null>(null);

  const runTransition = (fn: () => void) => {
    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      (
        document as Document & { startViewTransition: (cb: () => void) => void }
      ).startViewTransition(fn);
    } else {
      fn();
    }
  };

  const speakPrompt = useCallback(
    (text: string) => {
      void speakRealistic(text.replace(/_{2,}/g, 'blank'), {
        accent: 'en-US',
        rate: 0.95,
        allowAi: !preview && age >= 13,
      });
    },
    [preview, age],
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const requestQuestion = useCallback(
    async (historyToAvoid: string[]) => {
      const res = await fetch('/api/ai/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicSlug: topic.slug,
          difficulty: topic.difficulty,
          avoidPrompts: historyToAvoid.slice(-25),
          bookSlug,
          chapter,
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) return { error: String(data.error || 'Could not load question') };
      return { question: data.question as GeneratedQuestion | undefined };
    },
    [topic.slug, topic.difficulty, bookSlug, chapter, mode],
  );

  const applyLoadedQuestion = useCallback((q: GeneratedQuestion) => {
    setQuestion(q);
    setAvoidPrompts((prev) => (prev.includes(q.prompt) ? prev : [...prev, q.prompt]));
    if (q.type === 'tile_builder' && q.tiles) {
      setAvailableTiles(q.tiles);
    }
  }, []);

  const fetchFreshQuestion = useCallback(
    async (historyToAvoid: string[], usePrefetch = true) => {
      stopSpeaking();
      setQuestion(null);
      notify('');
      setResult(null);
      setSelectedOption('');
      setBlankInput('');
      setSelectedTiles([]);
      setAvailableTiles([]);

      if (preview) {
        const q = localQuestion(
          GRAMMAR_TOPICS.find((t) => t.slug === topic.slug) ?? GRAMMAR_TOPICS[0],
          historyToAvoid.length,
          'tile_builder',
        );
        setAvailableTiles(q.tiles ?? []);
        setQuestion(q);
        setAvoidPrompts([...historyToAvoid, q.prompt]);
        setLoading(false);
        return;
      }

      const cached = prefetchedRef.current;
      prefetchedRef.current = null;
      if (usePrefetch && cached) {
        try {
          const prefetched = await cached.promise;
          if (prefetched?.question && !historyToAvoid.includes(prefetched.question.prompt)) {
            applyLoadedQuestion(prefetched.question);
            setLoading(false);
            return;
          }
        } catch {
          // Fall through to live request
        }
      }

      setLoading(true);
      try {
        const data = await requestQuestion(historyToAvoid);
        if (data.error) {
          notify(data.error);
          return;
        }
        if (data.question) {
          applyLoadedQuestion(data.question);
        }
      } catch (err) {
        console.error('Question fetch error:', err);
      } finally {
        setLoading(false);
      }
    },
    [topic.slug, preview, requestQuestion, applyLoadedQuestion],
  );

  useEffect(() => {
    const timer = setTimeout(() => void fetchFreshQuestion([], false), 0);
    return () => clearTimeout(timer);
  }, [fetchFreshQuestion]);

  // Background-prefetch the next question while the student works on the current one
  useEffect(() => {
    if (preview || !question || loading || roundComplete) return;
    if (roundStats.answered >= ROUND_SIZE - (result === null ? 1 : 0)) return;
    const avoidKey = avoidPrompts.join('|');
    if (prefetchedRef.current?.avoidKey === avoidKey) return;

    const timer = setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const promise = requestQuestion(avoidPrompts).catch(() => null);
      prefetchedRef.current = { avoidKey, promise };
    }, 450);

    return () => clearTimeout(timer);
  }, [
    preview,
    question,
    loading,
    roundComplete,
    roundStats.answered,
    result,
    avoidPrompts,
    requestQuestion,
  ]);

  const pickTile = useCallback(
    (word: string, idx: number) => {
      if (result !== null) return;
      playTileSound();
      runTransition(() => {
        setAvailableTiles((prev) => prev.filter((_, i) => i !== idx));
        setSelectedTiles((prev) => [...prev, word]);
      });
    },
    [result],
  );

  const unpickTile = useCallback(
    (word: string, idx: number) => {
      if (result !== null) return;
      playTileSound();
      runTransition(() => {
        setSelectedTiles((prev) => prev.filter((_, i) => i !== idx));
        setAvailableTiles((prev) => [...prev, word]);
      });
    },
    [result],
  );

  const resetTiles = () => {
    if (!question?.tiles || result !== null) return;
    playTileSound();
    runTransition(() => {
      setSelectedTiles([]);
      setAvailableTiles(question.tiles ?? []);
    });
  };

  const canCheck =
    question?.type === 'tile_builder'
      ? selectedTiles.length > 0
      : question?.type === 'fill_blank'
        ? blankInput.trim().length > 0
        : selectedOption.length > 0;

  const checkAnswer = useCallback(async () => {
    if (!question || submitting || result !== null) return;
    let userAnswer = '';
    if (question.type === 'tile_builder') {
      userAnswer = selectedTiles.join(' ').trim();
    } else if (question.type === 'fill_blank') {
      userAnswer = blankInput.trim();
    } else {
      userAnswer = selectedOption.trim();
    }

    const recordOutcome = (isCorrect: boolean, xpEarned: number) => {
      setResult(isCorrect ? 'correct' : 'wrong');
      setRoundStats((prev) => {
        const nextCombo = isCorrect ? prev.combo + 1 : 0;
        const nextBest = Math.max(prev.bestCombo, nextCombo);
        if (isCorrect) playCorrectSound(nextCombo);
        else playWrongSound();
        return {
          answered: prev.answered + 1,
          correct: prev.correct + (isCorrect ? 1 : 0),
          xp: prev.xp + xpEarned,
          combo: nextCombo,
          bestCombo: nextBest,
        };
      });
    };

    if (preview) {
      recordOutcome(userAnswer === question.correctAnswer, 0);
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
      recordOutcome(Boolean(data.isCorrect), Number(data.xpEarned ?? (data.isCorrect ? 20 : 5)));
      if (data.student) onStatsUpdate(data.student);
    } catch {
      notify('Connection interrupted. Please retry.');
    } finally {
      setSubmitting(false);
    }
  }, [
    question,
    submitting,
    result,
    selectedTiles,
    blankInput,
    selectedOption,
    preview,
    onStatsUpdate,
  ]);

  const advanceNext = useCallback(() => {
    if (roundStats.answered >= ROUND_SIZE) {
      playRoundCompleteSound();
      setRoundComplete(true);
      return;
    }
    void fetchFreshQuestion(avoidPrompts, true);
  }, [roundStats.answered, fetchFreshQuestion, avoidPrompts]);

  const restartRound = () => {
    setRoundComplete(false);
    setRoundStats({ answered: 0, correct: 0, xp: 0, combo: 0, bestCombo: 0 });
    void fetchFreshQuestion(avoidPrompts, true);
  };

  // Keyboard shortcuts for fast Duolingo-like flow
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (roundComplete || loading || !question) return;
      const activeTag = document.activeElement?.tagName;
      if (result === null) {
        if (
          question.type === 'multiple_choice' &&
          question.options &&
          activeTag !== 'INPUT' &&
          activeTag !== 'TEXTAREA' &&
          ['1', '2', '3', '4'].includes(e.key)
        ) {
          const opt = question.options[Number(e.key) - 1];
          if (opt) {
            playTileSound();
            setSelectedOption(opt);
          }
        } else if (
          e.key === 'Backspace' &&
          question.type === 'tile_builder' &&
          selectedTiles.length > 0 &&
          activeTag !== 'INPUT'
        ) {
          e.preventDefault();
          const lastIdx = selectedTiles.length - 1;
          unpickTile(selectedTiles[lastIdx], lastIdx);
        } else if (e.key === 'Enter' && canCheck && !submitting) {
          e.preventDefault();
          void checkAnswer();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        advanceNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    roundComplete,
    loading,
    question,
    result,
    selectedTiles,
    canCheck,
    submitting,
    unpickTile,
    checkAnswer,
    advanceNext,
  ]);

  const progressRatio = Math.min(100, Math.round((roundStats.answered / ROUND_SIZE) * 100));

  return (
    <dialog
      aria-labelledby="challenge-modal-title"
      onCancel={onClose}
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      className="w-screen h-dvh max-w-none max-h-none fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-2xl rounded-3xl border-2 border-slate-200 bg-white p-6 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto">
        {message && (
          <p role="alert" className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
            {message}
          </p>
        )}

        {/* Top Bar with Round Progress & Sound Toggle */}
        <div className="flex items-center gap-3 pb-3">
          <div
            className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={roundStats.answered}
            aria-valuemin={0}
            aria-valuemax={ROUND_SIZE}
            aria-label="Round progress"
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressRatio}%` }}
            />
          </div>
          <span className="text-xs font-extrabold text-slate-500 tabular-nums">
            {Math.min(roundStats.answered + (roundComplete ? 0 : 1), ROUND_SIZE)}/{ROUND_SIZE}
          </span>
          {roundStats.combo >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-800">
              <Zap className="h-3 w-3 fill-amber-500 text-amber-600" />
              {roundStats.combo}x
            </span>
          )}
          <button
            type="button"
            onClick={() => setMuted(toggleSoundMuted())}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            aria-label="Close challenge"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1
                id="challenge-modal-title"
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                  isKid ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {bookTitle ? `Book Quiz: ${bookTitle}` : topic.title}
              </h1>
              {question && !question.aiPowered && (
                <small className="text-xs font-semibold text-slate-500">
                  {preview ? 'Preview · no XP' : 'Offline practice'}
                </small>
              )}
              {question?.aiPowered && (
                <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-700">
                  Gemini live question
                </span>
              )}
            </div>
            {!bookSlug && (
              <p className="mt-1.5 text-xs font-mono text-slate-500">{topic.formula}</p>
            )}
          </div>
        </div>

        {roundComplete ? (
          <div className="challenge-enter py-8 text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Award className="h-9 w-9" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Round complete!</h2>
              <p className="mt-1 text-sm font-medium text-slate-600">
                Every question in this round was checked server-side.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Accuracy</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {Math.round((roundStats.correct / ROUND_SIZE) * 100)}%
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">XP Earned</p>
                <p className="mt-1 text-2xl font-extrabold text-blue-700">+{roundStats.xp}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Best Combo</p>
                <p className="mt-1 text-2xl font-extrabold text-amber-700">{roundStats.bestCombo}x</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={restartRound}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3 text-sm font-extrabold text-white hover:bg-emerald-600 transition"
              >
                <Flame className="h-4 w-4" /> Continue another round
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-extrabold text-slate-700 hover:bg-slate-50 transition"
              >
                Back to studio
              </button>
            </div>
          </div>
        ) : (
          <>
            {!bookSlug && (
              <div
                className={`mt-4 rounded-2xl p-3.5 text-xs font-semibold ${
                  isKid
                    ? 'bg-amber-50 text-amber-900 border border-amber-200'
                    : 'bg-slate-50 text-slate-700 border border-slate-200'
                }`}
              >
                <span className="font-extrabold">{isKid ? 'Kid Tip: ' : 'Quick Rule: '}</span>
                {isKid ? topic.kidTip : topic.shortRule}
              </div>
            )}
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
                <p className="text-sm font-bold">Preparing your question…</p>
              </div>
            ) : question ? (
              <div key={question.id} className="challenge-enter mt-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                      {question.instruction}
                    </p>
                    <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                      {question.prompt}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakPrompt(question.prompt)}
                    className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition"
                    aria-label="Listen to question"
                    title="Listen to question"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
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
                          className="word-tile-item rounded-xl border-2 border-blue-200 border-b-4 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-blue-50 active:translate-y-0.5"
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
                          className="word-tile-item rounded-xl border-2 border-slate-200 border-b-4 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 active:translate-y-0.5"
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
                    {question.options.map((opt, idx) => (
                      <label
                        key={opt}
                        className="choice-card cursor-pointer rounded-2xl border-b-4 p-4 flex items-center gap-3 bg-white"
                      >
                        <input
                          type="radio"
                          name="mc-option"
                          value={opt}
                          disabled={result !== null}
                          checked={selectedOption === opt}
                          onChange={() => {
                            playTileSound();
                            setSelectedOption(opt);
                          }}
                          className="sr-only"
                        />
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-500">
                          {idx + 1}
                        </span>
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
                      autoFocus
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
                  <div className="challenge-enter rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 space-y-1">
                    <div className="flex items-center justify-between gap-2 font-extrabold">
                      <span className="inline-flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        {preview
                          ? 'Correct! Sign in to save studio practice.'
                          : isKid
                            ? 'Great job! +20 XP Earned!'
                            : 'Correct! +20 XP'}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakPrompt(question.correctAnswer)}
                        className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
                        aria-label="Hear correct answer"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm">{question.explanation}</p>
                  </div>
                )}

                {result === 'wrong' && (
                  <div className="challenge-enter rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 space-y-1">
                    <div className="flex items-center justify-between gap-2 font-extrabold">
                      <span className="inline-flex items-center gap-2">
                        <XCircle className="h-5 w-5 text-rose-600" />
                        <span>Not quite! Correct answer: {question.correctAnswer}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => speakPrompt(question.correctAnswer)}
                        className="rounded-lg p-1 text-rose-700 hover:bg-rose-100"
                        aria-label="Hear correct answer"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm">{question.explanation}</p>
                  </div>
                )}

                {/* Footer Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  {result === null ? (
                    <button
                      disabled={submitting}
                      type="button"
                      onClick={() => void fetchFreshQuestion(avoidPrompts, false)}
                      className="inline-flex items-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 transition"
                    >
                      <RefreshCw className="h-4 w-4 text-blue-600" />
                      Skip question
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-slate-400">
                      Press Enter to continue
                    </span>
                  )}

                  {result === null ? (
                    <button
                      type="button"
                      disabled={!canCheck || submitting}
                      onClick={() => void checkAnswer()}
                      className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-900 bg-emerald-700 px-6 py-3 text-sm font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40 active:translate-y-0.5 transition"
                    >
                      {submitting ? 'Checking…' : 'Check Answer'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={advanceNext}
                      className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-blue-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-blue-700 active:translate-y-0.5 transition"
                    >
                      <Flame className="h-4 w-4" />
                      {roundStats.answered >= ROUND_SIZE ? 'Finish round' : 'Next question'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-rose-600">
                Could not load question.{' '}
                <button
                  type="button"
                  className="underline"
                  onClick={() => void fetchFreshQuestion(avoidPrompts, false)}
                >
                  Try again
                </button>
              </p>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
