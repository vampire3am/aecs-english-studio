'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';

const TRACKS = {
  master: {
    title: 'IELTS Band 8+ • Negative Inversion',
    subtitle: 'Academic & Master’s Track (18+)',
    instruction: 'Assemble the formal inverted sentence:',
    tiles: ['also', 'but', 'did', 'reshaped', 'Not only', 'the study', 'it', 'reveal', 'policy', 'new data'],
    target: 'Not only did the study reveal new data but it also reshaped policy',
    successMsg:
      'Band 8.5 Precision — "Not only" at the start triggers auxiliary inversion ("did the study reveal").',
    hintMsg:
      'Begin with "Not only", invert with "did the study reveal new data", then "but it also reshaped policy".',
  },
  youth: {
    title: 'Past Simple • Sentence Builder',
    subtitle: 'Youth Foundation Track (<13)',
    instruction: 'Tap the words in order to build the sentence:',
    tiles: ['yesterday', 'discovered', 'a', 'Leo', 'map', 'hidden'],
    target: 'Leo discovered a hidden map yesterday',
    successMsg:
      'Exact match — "discovered" is the Past Simple verb for a completed action yesterday.',
    hintMsg:
      'Start with "Leo", then the action "discovered", and end with "yesterday".',
  },
} as const;

export function LandingDemo() {
  const [mode, setMode] = useState<'master' | 'youth'>('master');
  const track = TRACKS[mode];

  const [selected, setSelected] = useState<string[]>([]);
  const [available, setAvailable] = useState<string[]>([...track.tiles]);
  const [checked, setChecked] = useState<boolean | null>(null);

  const runTransition = (fn: () => void) => {
    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(fn);
    } else {
      fn();
    }
  };

  const switchMode = (nextMode: 'master' | 'youth') => {
    runTransition(() => {
      setMode(nextMode);
      setSelected([]);
      setAvailable([...TRACKS[nextMode].tiles]);
      setChecked(null);
    });
  };

  const pickTile = (word: string, idx: number) => {
    runTransition(() => {
      setChecked(null);
      setAvailable((prev) => prev.filter((_, i) => i !== idx));
      setSelected((prev) => [...prev, word]);
    });
  };

  const unpickTile = (word: string, idx: number) => {
    runTransition(() => {
      setChecked(null);
      setSelected((prev) => prev.filter((_, i) => i !== idx));
      setAvailable((prev) => [...prev, word]);
    });
  };

  const reset = () => {
    runTransition(() => {
      setSelected([]);
      setAvailable([...track.tiles]);
      setChecked(null);
    });
  };

  const checkAnswer = () => {
    setChecked(selected.join(' ') === track.target);
  };

  return (
    <div className="glass-surface soft-elevation rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">{track.title}</p>
            <p className="text-xs text-slate-500">{track.subtitle}</p>
          </div>
        </div>

        <div className="inline-flex rounded-full bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => switchMode('master')}
            className={`rounded-full px-3 py-1 transition ${
              mode === 'master'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            18+ / Master’s
          </button>
          <button
            type="button"
            onClick={() => switchMode('youth')}
            className={`rounded-full px-3 py-1 transition ${
              mode === 'youth'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Under 13
          </button>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {track.instruction}
        </p>

        <div
          className={`mt-3 min-h-[76px] rounded-2xl border p-4 flex flex-wrap gap-2 items-center transition ${
            checked === true
              ? 'border-emerald-300 bg-emerald-50/60'
              : checked === false
              ? 'border-rose-300 bg-rose-50/60'
              : 'border-slate-200/80 bg-slate-50/70'
          }`}
        >
          {selected.length === 0 && (
            <span className="text-xs text-slate-400">
              Select tokens below to construct your response...
            </span>
          )}
          {selected.map((word, idx) => (
            <button
              key={`sel-${word}-${idx}`}
              type="button"
              onClick={() => unpickTile(word, idx)}
              style={{ viewTransitionName: `demo-sel-${idx}` }}
              className="word-tile-item rounded-full border border-blue-200 bg-white px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-slate-900 shadow-xs hover:bg-blue-50 transition"
            >
              {word}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {available.map((word, idx) => (
            <button
              key={`avail-${word}-${idx}`}
              type="button"
              onClick={() => pickTile(word, idx)}
              style={{ viewTransitionName: `demo-avail-${idx}` }}
              className="word-tile-item rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:border-[#2546b0] hover:text-[#2546b0] transition"
            >
              {word}
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>

          <button
            type="button"
            onClick={checkAnswer}
            disabled={selected.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#2546b0] disabled:opacity-35 transition"
          >
            Evaluate <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {checked === true && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200/80 p-3.5 text-xs sm:text-sm font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{track.successMsg}</span>
          </div>
        )}
        {checked === false && (
          <div className="mt-4 rounded-2xl bg-rose-50 border border-rose-200/80 p-3.5 text-xs sm:text-sm font-medium text-rose-900">
            {track.hintMsg}
          </div>
        )}
      </div>
    </div>
  );
}
