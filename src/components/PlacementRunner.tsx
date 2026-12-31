'use client';

import { useState } from 'react';
import Link from 'next/link';
import Dictate from './Dictate';

interface PlacementQuestion {
  id: string;
  band: string;
  area: string;
  prompt: string;
  options: string[];
}

interface PlacementResult {
  band: string;
  strengths: string[];
  gaps: string[];
  writingNote: string;
  correct: number;
  total: number;
}

export default function PlacementRunner({
  currentBand,
  micAllowed,
}: {
  currentBand?: string | null;
  micAllowed: boolean;
}) {
  const [key, setKey] = useState('');
  const [phase, setPhase] = useState<'intro' | 'questions' | 'optional' | 'done'>('intro');
  const [step, setStep] = useState(0);
  const [totalSteps, setTotalSteps] = useState(15);
  const [question, setQuestion] = useState<PlacementQuestion | null>(null);
  const [selected, setSelected] = useState('');
  const [feedback, setFeedback] = useState<{ correct: boolean; tip: string } | null>(null);
  const [writing, setWriting] = useState('');
  const [speaking, setSpeaking] = useState('');
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function startTest() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/placement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || 'Could not start placement test.');
      setKey(data.key);
      setPhase(data.phase);
      setStep(data.step);
      setTotalSteps(data.totalSteps);
      setQuestion(data.question);
      setSelected('');
      setFeedback(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to start.');
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer() {
    if (!selected || !key) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/placement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'answer', key, answer: selected }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || 'Could not save answer.');
      setFeedback(data.lastFeedback || null);
      setPhase(data.phase);
      setStep(data.step);
      setTotalSteps(data.totalSteps);
      setQuestion(data.question || null);
      setSelected('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connection interrupted.');
    } finally {
      setBusy(false);
    }
  }

  async function finishTest() {
    if (!key) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/placement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'finish',
          key,
          writingResponse: writing,
          speakingTranscript: speaking,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || 'Could not complete placement test.');
      setResult(data);
      setPhase('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connection interrupted.');
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'intro') {
    return (
      <section className="box space-y-4">
        <span className="levelTag">15 minutes · Adaptive</span>
        <h2>Find your starting level</h2>
        <p>
          Answer 15 adaptive questions spanning A1 to C2 across grammar, vocabulary, usage and reading,
          followed by an optional short writing and speaking check.
        </p>
        {currentBand && (
          <p>
            Current recorded band: <b>{currentBand}</b>. Retaking keeps previous attempts in your history
            and gives a fresh set of questions.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <button type="button" className="btn" disabled={busy} onClick={startTest}>
          {busy ? 'Opening questions…' : 'Start placement test'}
        </button>
      </section>
    );
  }

  if (phase === 'questions' && question) {
    return (
      <section className="box space-y-4">
        <div className="bar">
          <span className="levelTag">
            Question {step} of {totalSteps} · {question.area} ({question.band})
          </span>
          <progress value={step} max={totalSteps} aria-label="Placement progress" />
        </div>
        {feedback && (
          <p role="status">
            <b>{feedback.correct ? 'Correct.' : 'Not quite.'}</b> {feedback.tip}
          </p>
        )}
        <fieldset className="space-y-3">
          <legend className="font-bold">{question.prompt}</legend>
          {question.options.map((opt) => (
            <label key={opt} className="line answerChoice">
              <input
                type="radio"
                name="placement-opt"
                checked={selected === opt}
                onChange={() => setSelected(opt)}
              />{' '}
              {opt}
            </label>
          ))}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <button type="button" className="btn" disabled={busy || !selected} onClick={submitAnswer}>
          {busy ? 'Checking…' : 'Next question →'}
        </button>
      </section>
    );
  }

  if (phase === 'optional') {
    return (
      <section className="box space-y-4">
        <span className="levelTag">Optional writing & speaking</span>
        <h2>Add a quick writing or speaking check (optional)</h2>
        {feedback && (
          <p role="status">
            Last question: <b>{feedback.correct ? 'Correct.' : 'Note:'}</b> {feedback.tip}
          </p>
        )}
        <label className="block space-y-1">
          <span>
            <b>Short writing (3–5 sentences):</b> Describe one skill you want to improve in English and how
            you plan to use it this year.
          </span>
          <textarea
            rows={4}
            maxLength={3000}
            value={writing}
            onChange={(e) => setWriting(e.target.value)}
            placeholder="Write a short paragraph, or leave blank to skip..."
          />
        </label>
        <div className="space-y-2">
          <label className="block">
            <b>Short speaking note (optional):</b> Introduce yourself and your study goals in 30 seconds.
            <textarea
              rows={3}
              maxLength={3000}
              value={speaking}
              onChange={(e) => setSpeaking(e.target.value)}
              placeholder="Dictate or type what you say, or leave blank to skip..."
            />
          </label>
          {micAllowed && (
            <Dictate
              busy={busy}
              insert={(txt) => setSpeaking((prev) => (prev + ' ' + txt).trim())}
            />
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="en-row" style={{ gap: 12 }}>
          <button type="button" className="btn" disabled={busy} onClick={finishTest}>
            {busy ? 'Calculating level…' : 'See my placement result →'}
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'done' && result) {
    return (
      <section className="box space-y-4">
        <span className="levelTag">Provisional level · Unofficial practice estimate</span>
        <h2>Suggested starting level: {result.band}</h2>
        <p>
          You answered <b>{result.correct}</b> out of <b>{result.total}</b> adaptive questions accurately.{' '}
          {result.writingNote}
        </p>
        <div className="en-split">
          <div className="box">
            <h3>Strengths</h3>
            <ul>
              {result.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="box">
            <h3>Focus areas</h3>
            <ul>
              {result.gaps.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="en-row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <Link className="btn" href={'/learn/course?level=' + encodeURIComponent(result.band)}>
            Start here · {result.band} course →
          </Link>
          <Link className="quiet" href="/learn/plan">
            Update my study plan →
          </Link>
        </div>
      </section>
    );
  }

  return null;
}
