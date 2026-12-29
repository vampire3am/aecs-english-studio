'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Sparkles, Trash2 } from 'lucide-react';

interface WritingCoachTabProps {
  age: number;
  onStatsUpdate: (stats: { xp: number }) => void;
}

const KID_PROMPTS = [
  'Write 3-5 sentences about your favorite animal and what it did yesterday (Past Simple).',
  'Imagine you have a flying bicycle! Describe where you will go tomorrow (Future Simple).',
  'Describe what your family is doing right now at home (Present Continuous).',
];

const MASTER_PROMPTS = [
  'IELTS Task 2: To what extent do you agree that international higher education drives domestic economic innovation?',
  'PTE Essay: Discuss the trade-offs between rapid urban automation and workforce retraining programs.',
  'Master’s Statement: Articulate how your undergraduate foundation prepares you for specialized graduate research.',
];

export function WritingCoachTab({ age, onStatsUpdate }: WritingCoachTabProps) {
  const isKid = age < 13;
  const prompts = isKid ? KID_PROMPTS : MASTER_PROMPTS;
  const [selectedPrompt, setSelectedPrompt] = useState(prompts[0]);
  const draftKey = 'aecs:writing:' + selectedPrompt.slice(0, 48);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(draftKey);
        if (saved) setText(saved);
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, [draftKey]);

  const updateDraft = (value: string) => {
    setText(value);
    try {
      localStorage.setItem(draftKey, value);
    } catch {}
  };

  const selectPrompt = (nextPrompt: string) => {
    setSelectedPrompt(nextPrompt);
    setResult(null);
    setError('');
    try {
      setText(localStorage.getItem('aecs:writing:' + nextPrompt.slice(0, 48)) || '');
    } catch {
      setText('');
    }
  };
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    score: number;

    metrics: {
      taskResponse: number;
      cohesionCoherence: number;
      grammaticalRange: number;
      lexicalFluency: number;
    };
    feedback: string;
    correctedVersion: string;
    strengths: string[];
    tips: string[];
    xpEarned: number;
  } | null>(null);

  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const targetWords = isKid ? 40 : selectedPrompt.includes('Master') ? 200 : 250;
  const paragraphCount = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/ai/writing-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: selectedPrompt, submission: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to evaluate writing.');
        return;
      }
      setResult(data);
      if (data.student) {
        onStatsUpdate(data.student);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-[#d8e4f0] bg-white p-6 folio-shadow space-y-5">
        <div>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[#141926]">
            {isKid ? 'Write a short story' : 'Academic writing practice'}
          </h2>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Select Prompt
          </label>
          <div className="space-y-2">
            {prompts.map((p) => (
              <label
                key={p}
                className="choice-card cursor-pointer rounded-xl p-3 flex items-start gap-3"
              >
                <input
                  type="radio"
                  name="writing-prompt"
                  checked={selectedPrompt === p}
                  onChange={() => selectPrompt(p)}
                  className="mt-1 accent-[#1754d8]"
                />
                <span className="text-xs sm:text-sm font-semibold text-[#141926]">{p}</span>
              </label>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="draft"
                className="text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Your Response
              </label>
              <div className="flex items-center gap-3 text-xs font-bold text-slate-500 tabular-nums">
                <span>
                  {wordCount} / {targetWords}+ words
                </span>
                <span>{paragraphCount} para</span>
                {text.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      updateDraft('');
                      setResult(null);
                    }}
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600 transition"
                    title="Clear saved draft"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                )}
              </div>
            </div>
            <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-[#d8e4f0]">
              <div
                className={`h-full rounded-full transition-all ${
                  wordCount >= targetWords ? 'bg-emerald-600' : 'bg-[#1754d8]'
                }`}
                style={{ width: `${Math.min(100, Math.round((wordCount / targetWords) * 100))}%` }}
              />
            </div>
            <textarea
              id="draft"
              maxLength={10000}
              rows={7}
              required
              minLength={10}
              value={text}
              onChange={(e) => updateDraft(e.target.value)}
              placeholder="Write your response using varied sentence structures (Simple, Compound, Complex)..."
              className="w-full rounded-xl border border-[#d8e4f0] bg-[#f2f7fc] p-4 text-sm font-medium text-[#141926] outline-none focus:border-[#1754d8] focus:bg-white transition"
            />
          </div>

          {error && <p className="text-sm font-semibold text-rose-600">{error}</p>}

          <button
            type="button"
            className="text-blue-800 font-bold mr-4"
            disabled={!text.trim()}
            onClick={() => {
              const file = URL.createObjectURL(
                new Blob([selectedPrompt, '\n\n', text], { type: 'text/plain' }),
              );
              const link = document.createElement('a');
              link.href = file;
              link.download = 'my-draft.txt';
              link.click();
              setTimeout(() => URL.revokeObjectURL(file), 500);
            }}
          >
            Download draft
          </button>
          {!isKid && (
            <button
              type="submit"
              disabled={loading || text.trim().length < 10}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1754d8] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#11399d] disabled:opacity-40 transition"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Evaluating 4 Writing Metrics...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Request AI feedback
                </>
              )}
            </button>
          )}
        </form>
      </div>

      {/* Detailed 4-Metric Feedback Panel */}
      <div className="lg:col-span-6 rounded-2xl border border-[#d8e4f0] bg-white p-6 folio-shadow">
        {!result ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 text-slate-400">
            <Sparkles className="h-10 w-10 mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-600">Check your draft</p>
            <p className="text-sm mt-2 max-w-xs">
              Read it aloud. Does each sentence add a detail? Check your verbs, punctuation and
              spelling.{' '}
              {isKid
                ? 'Download your story to share with your guardian.'
                : 'If AI is available, request feedback before revising.'}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#d8e4f0] pb-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1754d8]">
                  AI practice feedback
                </p>
                <p className="text-lg font-extrabold text-[#141926] tabular-nums">
                  Overall: {result.score}/100 (+{result.xpEarned} XP)
                </p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#122c59] text-white text-xl font-extrabold tabular-nums">
                {result.score}
              </div>
            </div>

            {/* 4 Sub-Score Bars */}
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Task Response & Achievement', val: result.metrics.taskResponse },
                { label: 'Cohesion & Coherence', val: result.metrics.cohesionCoherence },
                { label: 'Grammatical Range & Accuracy', val: result.metrics.grammaticalRange },
                { label: 'Lexical Resource & Fluency', val: result.metrics.lexicalFluency },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-[#d8e4f0] bg-[#f2f7fc] p-3 space-y-1.5"
                >
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-[#141926]">{m.label}</span>
                    <span className="tabular-nums text-[#1754d8]">{m.val}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#d8e4f0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1754d8]"
                      style={{ width: `${m.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="text-sm font-medium text-slate-700 leading-relaxed">{result.feedback}</p>

            <div className="rounded-xl bg-blue-50 border border-blue-200 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#1754d8] mb-1">
                Suggested revision
              </p>
              <p className="text-sm font-semibold text-[#141926]">{result.correctedVersion}</p>
            </div>

            {result.strengths.length > 0 && (
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 mb-1.5">
                  Strengths
                </p>
                <ul className="space-y-1">
                  {result.strengths.map((s, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs font-semibold text-slate-700"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.tips.length > 0 && (
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1754d8] mb-1.5">
                  Actionable Next Steps
                </p>
                <ul className="space-y-1 list-disc list-inside text-xs font-medium text-slate-600">
                  {result.tips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
