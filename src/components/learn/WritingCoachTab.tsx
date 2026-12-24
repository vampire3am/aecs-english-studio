'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, PenTool, Sparkles } from 'lucide-react';

interface WritingCoachTabProps {
  age: number;
  onXpEarned: (xpDelta: number) => void;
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

export function WritingCoachTab({ age, onXpEarned }: WritingCoachTabProps) {
  const isKid = age < 13;
  const prompts = isKid ? KID_PROMPTS : MASTER_PROMPTS;
  const [selectedPrompt, setSelectedPrompt] = useState(prompts[0]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    score: number;
    ieltsBand: string;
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
      if (data.xpEarned) {
        onXpEarned(data.xpEarned);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-[#e4ded3] bg-white p-6 folio-shadow space-y-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2546b0]">
            <PenTool className="h-4 w-4 text-[#ea6a1b]" /> AECS Writing Studio
          </span>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[#141926]">
            {isKid
              ? 'Write a Short Story & Get Feedback'
              : 'Academic & IELTS/PTE Writing Evaluation'}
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
                  onChange={() => setSelectedPrompt(p)}
                  className="mt-1 accent-[#2546b0]"
                />
                <span className="text-xs sm:text-sm font-semibold text-[#141926]">
                  {p}
                </span>
              </label>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Your Response
              </label>
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                {wordCount} words
              </span>
            </div>
            <textarea
              rows={7}
              required
              minLength={10}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write your response using varied sentence structures (Simple, Compound, Complex)..."
              className="w-full rounded-xl border border-[#e4ded3] bg-[#faf7f2] p-4 text-sm font-medium text-[#141926] outline-none focus:border-[#2546b0] focus:bg-white transition"
            />
          </div>

          {error && <p className="text-sm font-semibold text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading || text.trim().length < 10}
            className="inline-flex items-center gap-2 rounded-xl bg-[#ea6a1b] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#d65c12] disabled:opacity-40 transition"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Evaluating 4 Writing Metrics...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Evaluate My Writing
              </>
            )}
          </button>
        </form>
      </div>

      {/* Detailed 4-Metric Feedback Panel */}
      <div className="lg:col-span-6 rounded-2xl border border-[#e4ded3] bg-white p-6 folio-shadow">
        {!result ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 text-slate-400">
            <Sparkles className="h-10 w-10 mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-600">
              4-Metric Evaluation Appears Here
            </p>
            <p className="text-xs mt-1 max-w-xs">
              Get scored on Task Response, Cohesion &amp; Coherence, Grammatical Range &amp; Accuracy, and Lexical Fluency.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#e4ded3] pb-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#2546b0]">
                  Estimated Band {result.ieltsBand}
                </p>
                <p className="text-lg font-extrabold text-[#141926] tabular-nums">
                  Overall: {result.score}/100 (+{result.xpEarned} XP)
                </p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#0b1536] text-white text-xl font-extrabold tabular-nums">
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
                  className="rounded-xl border border-[#e4ded3] bg-[#faf7f2] p-3 space-y-1.5"
                >
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-[#141926]">{m.label}</span>
                    <span className="tabular-nums text-[#2546b0]">{m.val}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#e4ded3] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2546b0]"
                      style={{ width: `${m.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="text-sm font-medium text-slate-700 leading-relaxed">
              {result.feedback}
            </p>

            <div className="rounded-xl bg-blue-50 border border-blue-200 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#2546b0] mb-1">
                Polished Band 8+ Version
              </p>
              <p className="text-sm font-semibold text-[#141926]">
                {result.correctedVersion}
              </p>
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
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#ea6a1b] mb-1.5">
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
