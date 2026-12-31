'use client';

import { useState } from 'react';
import Link from 'next/link';
import Dictate from './Dictate';

const STAGES = [
  'goal',
  'warmup',
  'explanation',
  'example',
  'guided',
  'production',
  'unit_test',
  'review',
] as const;

type Stage = (typeof STAGES)[number];

const STAGE_LABEL: Record<Stage, string> = {
  goal: '1. Goal',
  warmup: '2. Warm-up',
  explanation: '3. Explanation',
  example: '4. Worked example',
  guided: '5. Guided practice',
  production: '6. Speaking / writing',
  unit_test: '7. Unit test (80%)',
  review: '8. Spaced review',
};

export interface LessonDetailPayload {
  unit: { id: number; slug: string; level: string; track: string; title: string };
  lesson: {
    id: number;
    slug: string;
    title: string;
    goal: string;
    warmup: string;
    explanation: string;
    explanationNepali: string;
    workedExample: string;
    speakingWritingPrompt: string;
    grammarSlugs: string[];
  };
  guidedPractice: { id: number; sortOrder: number; prompt: string; options: string[] }[];
  unitTest: { id: number; sortOrder: number; prompt: string; options: string[] }[];
  progress: {
    stage: string;
    guidedScore: number;
    unitTestScore: number;
    passed: boolean;
    productionResponse: string;
    spacedReviewDue: string | null;
  } | null;
}

interface GradedItem {
  id: number;
  correct: boolean;
  tip: string;
  expected?: string;
}

interface GradeResult {
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  passThreshold: number;
  spacedReviewDue: string;
  results: GradedItem[];
}

export default function LessonPlayer({
  data,
  micAllowed,
}: {
  data: LessonDetailPayload;
  micAllowed: boolean;
}) {
  const initialStage = STAGES.includes(data.progress?.stage as Stage)
    ? (data.progress?.stage as Stage)
    : 'goal';

  const [stage, setStage] = useState<Stage>(initialStage);
  const [warmupNote, setWarmupNote] = useState('');
  const [showNepali, setShowNepali] = useState(false);
  const [guidedAns, setGuidedAns] = useState<string[]>(() =>
    data.guidedPractice.map(() => ''),
  );
  const [guidedFeedback, setGuidedFeedback] = useState<GradeResult | null>(null);
  const [production, setProduction] = useState(data.progress?.productionResponse || '');
  const [testAns, setTestAns] = useState<string[]>(() => data.unitTest.map(() => ''));
  const [testResult, setTestResult] = useState<GradeResult | null>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioBusy, setAudioBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function advanceTo(nextStage: Stage) {
    setStage(nextStage);
    setError('');
    await fetch('/api/curriculum', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'saveStage',
        lessonSlug: data.lesson.slug,
        stage: nextStage,
      }),
    }).catch(() => null);
  }

  async function playExplanationAudio() {
    if (audioUrl || audioBusy) return;
    setAudioBusy(true);
    setError('');
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: data.lesson.explanation + ' Example: ' + data.lesson.workedExample,
          voice: 'female',
        }),
      });
      if (!res.ok) throw Error('Audio preview unavailable.');
      const blob = await res.blob();
      setAudioUrl(URL.createObjectURL(blob));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Audio unavailable right now.');
    } finally {
      setAudioBusy(false);
    }
  }

  async function submitGuided() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/curriculum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'checkGuided',
          lessonSlug: data.lesson.slug,
          answers: guidedAns,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw Error(json.error || 'Could not check answers.');
      setGuidedFeedback(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Retry checking answers.');
    } finally {
      setBusy(false);
    }
  }

  async function saveProductionWork() {
    if (production.trim().length < 5) {
      setError('Write or dictate at least a short sentence first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/curriculum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'saveProduction',
          lessonSlug: data.lesson.slug,
          response: production,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw Error(json.error || 'Could not save your work.');
      setStage('unit_test');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Retry saving.');
    } finally {
      setBusy(false);
    }
  }

  async function submitUnitTest() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/curriculum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submitUnitTest',
          lessonSlug: data.lesson.slug,
          answers: testAns,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw Error(json.error || 'Could not submit unit test.');
      setTestResult(json);
      if (json.passed) setStage('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Retry unit test submission.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="box space-y-5">
      <div className="bar">
        <Link href="/learn/course">← All lessons</Link>
        <span className="levelTag">
          {data.unit.level} · {data.unit.title}
        </span>
      </div>

      <div>
        <h2>{data.lesson.title}</h2>
        <div className="actionStrip" style={{ flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {STAGES.map((st) => (
            <button
              key={st}
              type="button"
              className={stage === st ? 'btn' : 'quiet'}
              onClick={() => void advanceTo(st)}
            >
              {STAGE_LABEL[st]}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert">{error}</p>}

      {stage === 'goal' && (
        <div className="space-y-3">
          <h3>Lesson goal</h3>
          <p>{data.lesson.goal}</p>
          {data.lesson.grammarSlugs.length > 0 && (
            <p>
              Linked grammar modules:{' '}
              {data.lesson.grammarSlugs.map((g, idx) => (
                <span key={g}>
                  {idx > 0 ? ' · ' : ''}
                  <Link href={'/grammar?topic=' + encodeURIComponent(g)}>{g}</Link>
                </span>
              ))}
            </p>
          )}
          <button type="button" className="btn" onClick={() => void advanceTo('warmup')}>
            Begin warm-up →
          </button>
        </div>
      )}

      {stage === 'warmup' && (
        <div className="space-y-3">
          <h3>Warm-up</h3>
          <p>{data.lesson.warmup}</p>
          <textarea
            rows={3}
            value={warmupNote}
            onChange={(e) => setWarmupNote(e.target.value)}
            placeholder="Jot down your first thoughts..."
          />
          <button type="button" className="btn" onClick={() => void advanceTo('explanation')}>
            See explanation →
          </button>
        </div>
      )}

      {stage === 'explanation' && (
        <div className="space-y-4">
          <h3>Explanation</h3>
          <p className="whitespace-pre-line">{data.lesson.explanation}</p>
          <div className="en-row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="quiet" disabled={audioBusy} onClick={playExplanationAudio}>
              {audioBusy ? 'Preparing audio…' : audioUrl ? 'Audio ready below' : 'Listen with voice'}
            </button>
            {data.lesson.explanationNepali && (
              <button
                type="button"
                className="quiet"
                onClick={() => setShowNepali((prev) => !prev)}
              >
                {showNepali ? 'Hide Nepali note' : 'Read summary in Nepali'}
              </button>
            )}
          </div>
          {audioUrl && <audio controls src={audioUrl} className="w-full" />}
          {showNepali && data.lesson.explanationNepali && (
            <p className="box" lang="ne">
              {data.lesson.explanationNepali}
            </p>
          )}
          <button type="button" className="btn" onClick={() => void advanceTo('example')}>
            Worked example →
          </button>
        </div>
      )}

      {stage === 'example' && (
        <div className="space-y-3">
          <h3>Worked example</h3>
          <p className="passage whitespace-pre-line">{data.lesson.workedExample}</p>
          <button type="button" className="btn" onClick={() => void advanceTo('guided')}>
            Start guided practice ({data.guidedPractice.length} questions) →
          </button>
        </div>
      )}

      {stage === 'guided' && (
        <div className="space-y-4">
          <h3>Guided practice</h3>
          {data.guidedPractice.map((item, idx) => {
            const fb = guidedFeedback?.results.find((r) => r.id === item.id);
            return (
              <fieldset key={item.id} className="box space-y-2">
                <legend className="font-bold">
                  {idx + 1}. {item.prompt}
                </legend>
                {item.options.map((opt) => (
                  <label key={opt} className="line answerChoice">
                    <input
                      type="radio"
                      name={'guided-' + item.id}
                      checked={guidedAns[idx] === opt}
                      onChange={() =>
                        setGuidedAns((prev) => prev.map((v, j) => (j === idx ? opt : v)))
                      }
                    />{' '}
                    {opt}
                  </label>
                ))}
                {fb && (
                  <small role="status">
                    {fb.correct ? '✓ Correct.' : `Answer: ${fb.expected}.`} {fb.tip}
                  </small>
                )}
              </fieldset>
            );
          })}
          <div className="en-row" style={{ gap: 12 }}>
            <button
              type="button"
              className="btn"
              disabled={busy || guidedAns.some((a) => !a)}
              onClick={submitGuided}
            >
              {busy ? 'Checking…' : 'Check guided answers'}
            </button>
            <button type="button" className="quiet" onClick={() => void advanceTo('production')}>
              Continue to speaking / writing →
            </button>
          </div>
          {guidedFeedback && (
            <p role="status">
              Score: <b>{guidedFeedback.score}</b> / {guidedFeedback.total} ({guidedFeedback.percent}%)
            </p>
          )}
        </div>
      )}

      {stage === 'production' && (
        <div className="space-y-3">
          <h3>Speaking &amp; writing task</h3>
          <p>{data.lesson.speakingWritingPrompt}</p>
          <textarea
            rows={5}
            maxLength={4000}
            value={production}
            onChange={(e) => setProduction(e.target.value)}
            placeholder="Write your response or use Dictate below..."
          />
          {micAllowed && (
            <Dictate
              busy={busy}
              insert={(txt) => setProduction((prev) => (prev + ' ' + txt).trim())}
            />
          )}
          <div>
            <button type="button" className="btn" disabled={busy} onClick={saveProductionWork}>
              {busy ? 'Saving…' : 'Save work & open unit test →'}
            </button>
          </div>
        </div>
      )}

      {stage === 'unit_test' && (
        <div className="space-y-4">
          <h3>Unit test ({data.unitTest.length} questions · 80% required to pass)</h3>
          {data.unitTest.map((item, idx) => {
            const fb = testResult?.results.find((r) => r.id === item.id);
            return (
              <fieldset key={item.id} className="box space-y-2">
                <legend className="font-bold">
                  {idx + 1}. {item.prompt}
                </legend>
                {item.options.map((opt) => (
                  <label key={opt} className="line answerChoice">
                    <input
                      type="radio"
                      name={'utest-' + item.id}
                      checked={testAns[idx] === opt}
                      onChange={() =>
                        setTestAns((prev) => prev.map((v, j) => (j === idx ? opt : v)))
                      }
                    />{' '}
                    {opt}
                  </label>
                ))}
                {fb && (
                  <small role="status">
                    {fb.correct ? '✓ Correct.' : '✗ Review rule:'} {fb.tip}
                  </small>
                )}
              </fieldset>
            );
          })}
          <button
            type="button"
            className="btn"
            disabled={busy || testAns.some((a) => !a)}
            onClick={submitUnitTest}
          >
            {busy ? 'Marking unit test…' : 'Submit unit test'}
          </button>
          {testResult && !testResult.passed && (
            <p role="alert">
              You scored {testResult.score}/{testResult.total} ({testResult.percent}%). At least{' '}
              {testResult.passThreshold}% is needed to pass — review the tips above and retry!
            </p>
          )}
        </div>
      )}

      {stage === 'review' && (
        <div className="space-y-3">
          <span className="levelTag">Unit completed</span>
          <h3>Spaced review scheduled</h3>
          <p>
            {testResult
              ? `You passed with ${testResult.score}/${testResult.total} (${testResult.percent}%). Next spaced review scheduled for ${testResult.spacedReviewDue}.`
              : `Your best unit test score is ${data.progress?.unitTestScore ?? 80}%.`}
          </p>
          <div className="en-row" style={{ gap: 12 }}>
            <Link className="btn" href="/learn/course">
              Back to course lessons →
            </Link>
            <Link className="quiet" href="/study">
              Open spaced reviews →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
