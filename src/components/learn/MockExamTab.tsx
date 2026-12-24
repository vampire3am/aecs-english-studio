'use client';

import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { ExamDomain, ExamQuestion } from '@/app/api/exam/generate/route';

interface ScoreCardData {
  totalScore: number;
  maxScore: number;
  percentage: number;
  sections: {
    grammarScore: number;
    structureScore: number;
    vocabScore: number;
    readingScore: number;
    examPrepScore: number;
  };
  ieltsEstimate: string;
  pteEstimate: number;
  detEstimate: number;
  cefrLevel: string;
  xpEarned: number;
}

interface MockExamTabProps {
  studentName: string;
  onXpEarned: (delta: number) => void;
}

export function MockExamTab({ studentName, onXpEarned }: MockExamTabProps) {
  const [phase, setPhase] = useState<'intro' | 'loading' | 'active' | 'submitting' | 'card'>(
    'intro'
  );
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState('');
  const [answered, setAnswered] = useState<boolean | null>(null);
  const [scores, setScores] = useState<Record<ExamDomain, number>>({
    grammar: 0,
    structure: 0,
    vocab: 0,
    reading: 0,
    exam_prep: 0,
  });
  const [scoreCard, setScoreCard] = useState<ScoreCardData | null>(null);

  const startExam = async () => {
    setPhase('loading');
    setCurrentIdx(0);
    setSelectedOpt('');
    setAnswered(null);
    setScores({ grammar: 0, structure: 0, vocab: 0, reading: 0, exam_prep: 0 });
    setScoreCard(null);

    try {
      const res = await fetch('/api/exam/generate', { method: 'POST' });
      const data = await res.json();
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setQuestions(data.questions);
        setPhase('active');
      } else {
        setPhase('intro');
      }
    } catch {
      setPhase('intro');
    }
  };

  const confirmAnswer = () => {
    const q = questions[currentIdx];
    if (!q || !selectedOpt) return;
    const isRight = selectedOpt.trim() === q.correctAnswer.trim();
    setAnswered(isRight);
    if (isRight) {
      setScores((prev) => ({ ...prev, [q.domain]: prev[q.domain] + 1 }));
    }
  };

  const nextOrFinish = async () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedOpt('');
      setAnswered(null);
      return;
    }

    setPhase('submitting');
    try {
      const res = await fetch('/api/exam/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grammarScore: scores.grammar,
          structureScore: scores.structure,
          vocabScore: scores.vocab,
          readingScore: scores.reading,
          examPrepScore: scores.exam_prep,
        }),
      });
      const data = await res.json();
      if (data.scoreCard) {
        setScoreCard(data.scoreCard);
        onXpEarned(data.scoreCard.xpEarned || 50);
        setPhase('card');
      } else {
        setPhase('intro');
      }
    } catch {
      setPhase('intro');
    }
  };

  if (phase === 'intro') {
    return (
      <div className="rounded-3xl border border-[#e4ded3] bg-white p-8 sm:p-10 folio-shadow space-y-6">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-lg bg-[#2546b0]/10 px-3 py-1 text-xs font-extrabold text-[#2546b0]">
            <ClipboardCheck className="h-4 w-4" /> 20-Question Final English Assessment
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-[-0.02em] text-[#141926]">
            Official Proficiency Check &amp; Score Card
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Answer 20 targeted questions across the 5 core English proficiency metrics. When finished, receive your Official AECS Score Card with exact section scores and IELTS, PTE, Duolingo, and CEFR estimates.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-5">
          {[
            { name: 'Grammatical Range & Accuracy', count: '4 Qs' },
            { name: 'Cohesion & Coherence', count: '4 Qs' },
            { name: 'Task Response & Achievement', count: '4 Qs' },
            { name: 'Fluency', count: '4 Qs' },
            { name: 'Pronunciation', count: '4 Qs' },
          ].map((d) => (
            <div
              key={d.name}
              className="rounded-2xl border border-[#e4ded3] bg-[#faf7f2] p-4"
            >
              <p className="text-xs font-extrabold text-[#2546b0] tabular-nums">{d.count}</p>
              <p className="mt-1 text-xs font-bold text-[#141926]">{d.name}</p>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={startExam}
          className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-[#c4520d] bg-[#ea6a1b] px-7 py-3.5 text-sm font-extrabold text-white hover:bg-[#d65c12] active:border-b-0 active:translate-y-1 transition"
        >
          <Sparkles className="h-4 w-4" /> Start 20-Question Assessment
        </button>
      </div>
    );
  }

  if (phase === 'loading' || phase === 'submitting') {
    return (
      <div className="rounded-3xl border border-[#e4ded3] bg-white p-16 flex flex-col items-center justify-center gap-3 text-slate-600 folio-shadow">
        <Loader2 className="h-8 w-8 animate-spin text-[#2546b0]" />
        <p className="text-sm font-bold">
          {phase === 'loading'
            ? 'Preparing your 20-question proficiency assessment...'
            : 'Computing your Official AECS Score Card...'}
        </p>
      </div>
    );
  }

  if (phase === 'card' && scoreCard) {
    const domainRows = [
      { label: 'Grammatical Range & Accuracy', score: scoreCard.sections.grammarScore },
      { label: 'Cohesion & Coherence', score: scoreCard.sections.structureScore },
      { label: 'Task Response & Achievement', score: scoreCard.sections.vocabScore },
      { label: 'Fluency', score: scoreCard.sections.readingScore },
      { label: 'Pronunciation', score: scoreCard.sections.examPrepScore },
    ];

    const weakest = [...domainRows].sort((a, b) => a.score - b.score)[0];

    return (
      <div className="rounded-3xl border border-[#e4ded3] bg-white p-7 sm:p-10 folio-shadow space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e4ded3] pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#ea6a1b]">
              <Award className="h-4 w-4" /> Official AECS Proficiency Score Card
            </div>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-[#141926]">
              {studentName}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              CEFR Level: <strong className="text-[#2546b0]">{scoreCard.cefrLevel}</strong> • +{scoreCard.xpEarned} XP Earned
            </p>
          </div>

          <div className="rounded-2xl bg-[#192b6b] px-6 py-4 text-white text-center tabular-nums">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-200">
              Overall Score
            </p>
            <p className="text-3xl font-extrabold mt-0.5">
              {scoreCard.totalScore} / {scoreCard.maxScore}
            </p>
            <p className="text-xs font-bold text-[#ea6a1b]">{scoreCard.percentage}%</p>
          </div>
        </div>

        {/* Global Exam Equivalencies */}
        <div className="grid gap-4 sm:grid-cols-3 tabular-nums">
          <div className="rounded-2xl border border-[#e4ded3] bg-[#faf7f2] p-5">
            <p className="text-xs font-bold text-slate-500">Estimated IELTS Academic</p>
            <p className="mt-1 text-3xl font-extrabold text-[#2546b0]">
              Band {scoreCard.ieltsEstimate}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4ded3] bg-[#faf7f2] p-5">
            <p className="text-xs font-bold text-slate-500">Estimated PTE Academic</p>
            <p className="mt-1 text-3xl font-extrabold text-[#ea6a1b]">
              {scoreCard.pteEstimate} / 90
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4ded3] bg-[#faf7f2] p-5">
            <p className="text-xs font-bold text-slate-500">Estimated Duolingo (DET)</p>
            <p className="mt-1 text-3xl font-extrabold text-emerald-700">
              {scoreCard.detEstimate} / 160
            </p>
          </div>
        </div>

        {/* 5 Official Metrics Breakdown */}
        <div className="space-y-4">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
            5 Official Proficiency Metrics
          </h3>
          <div className="space-y-3">
            {domainRows.map((row) => {
              const pct = Math.round((row.score / 4) * 100);
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span className="text-[#141926]">{row.label}</span>
                    <span className="tabular-nums text-[#2546b0]">
                      {row.score} / 4 ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f2ede4]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct >= 75
                          ? 'bg-emerald-600'
                          : pct >= 50
                          ? 'bg-[#2546b0]'
                          : 'bg-[#ea6a1b]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 space-y-1.5">
          <p className="text-sm font-extrabold text-[#192b6b]">
            AECS Study Recommendation
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            {scoreCard.totalScore >= 15
              ? 'Strong global readiness across all 5 metrics! Your score aligns with competitive IELTS 7.5+, PTE 70+, and Duolingo 125+ benchmarks.'
              : `Good progress! To boost your overall band, focus your next practice sessions on "${weakest.label}" across Reading, Writing, Speaking, and Listening.`}
          </p>
        </div>

        <button
          type="button"
          onClick={startExam}
          className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-[#1a3385] bg-[#2546b0] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#1e3a96] active:border-b-0 active:translate-y-1 transition"
        >
          <RefreshCw className="h-4 w-4" /> Retake 20-Question Assessment
        </button>
      </div>
    );
  }

  const q = questions[currentIdx];
  const progressPct = Math.round(((currentIdx + 1) / questions.length) * 100);

  return (
    <div className="rounded-3xl border border-[#e4ded3] bg-white p-6 sm:p-8 folio-shadow space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4ded3] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-[#2546b0] px-3 py-1 text-xs font-extrabold text-white tabular-nums">
            Question {currentIdx + 1} / {questions.length}
          </span>
          <span className="rounded-lg bg-[#f2ede4] px-3 py-1 text-xs font-bold text-[#141926]">
            {q.domainLabel}
          </span>
        </div>
        <span className="text-xs font-bold text-slate-500 tabular-nums">
          {progressPct}% Complete
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[#f2ede4]">
        <div
          className="h-full rounded-full bg-[#ea6a1b] transition-all"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <h3 className="text-lg sm:text-xl font-bold text-[#141926] leading-snug">
        {q.prompt}
      </h3>

      <div className="grid gap-3">
        {q.options.map((opt) => (
          <label
            key={opt}
            className="choice-card cursor-pointer rounded-2xl p-4 flex items-center gap-3 bg-white"
          >
            <input
              type="radio"
              name={`exam-q-${q.id}`}
              value={opt}
              disabled={answered !== null}
              checked={selectedOpt === opt}
              onChange={() => setSelectedOpt(opt)}
              className="h-4 w-4 accent-[#2546b0]"
            />
            <span className="text-sm font-semibold text-[#141926]">{opt}</span>
          </label>
        ))}
      </div>

      {answered === true && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <div className="flex items-center gap-2 font-extrabold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Correct!
          </div>
          <p className="mt-1">{q.explanation}</p>
        </div>
      )}

      {answered === false && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <div className="flex items-center gap-2 font-extrabold">
            <XCircle className="h-4 w-4 text-rose-600" /> Correct Answer: {q.correctAnswer}
          </div>
          <p className="mt-1">{q.explanation}</p>
        </div>
      )}

      <div className="flex justify-end pt-2 border-t border-[#f2ede4]">
        {answered === null ? (
          <button
            type="button"
            disabled={!selectedOpt}
            onClick={confirmAnswer}
            className="rounded-2xl border-b-4 border-[#1a3385] bg-[#2546b0] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#1e3a96] disabled:opacity-40 active:border-b-0 active:translate-y-1 transition"
          >
            Confirm Answer
          </button>
        ) : (
          <button
            type="button"
            onClick={nextOrFinish}
            className="rounded-2xl border-b-4 border-[#c4520d] bg-[#ea6a1b] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#d65c12] active:border-b-0 active:translate-y-1 transition"
          >
            {currentIdx + 1 < questions.length
              ? 'Next Question'
              : 'Finish & View Score Card'}
          </button>
        )}
      </div>
    </div>
  );
}
