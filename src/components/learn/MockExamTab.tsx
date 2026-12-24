'use client';
import { useState } from 'react';
import type { ExamQuestion } from '@/app/api/exam/generate/route';
export function MockExamTab({ onStatsUpdate }: { onStatsUpdate: (s: { xp: number }) => void }) {
  const [items, setItems] = useState<ExamQuestion[]>([]),
    [key, setKey] = useState(''),
    [answers, setAnswers] = useState<string[]>([]),
    [i, index] = useState(0),
    [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [result, finish] = useState<{ total: number; sections: Record<string, number> } | null>(null);
  async function run(submit = false) {
    wait(true);
    warn('');
    try {
      const res = await fetch('/api/exam/' + (submit ? 'submit' : 'generate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submit ? { key, answers } : {}),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || 'Try again later.');
      setItems(data.questions);
      if (submit) {
        finish(data);
        if (data.student) onStatsUpdate(data.student);
      } else {
        setAnswers([]);
        setKey(data.key);
        index(0);
        finish(null);
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      wait(false);
    }
  }
  const q = items[i];
  return (
    <section className="sheet space-y-5">
      {error && (
        <p role="alert">
          {error} <button onClick={() => run()}>Restart</button>
        </p>
      )}
      {result ? (
        <>
          <p className="kicker">Practice result</p>
          <h2>{result.total} / 20</h2>
          {Object.entries(result.sections).map(([d, n]) => (
            <div key={d} className="flex justify-between capitalize">
              <span>{d.replace('_', ' ')}</span>
              <strong>{n} / 4</strong>
            </div>
          ))}
          <h3>Review your answers</h3>
          {items.map((a, j) => (
            <details key={j}>
              <summary>
                {answers[j] === a.correctAnswer ? 'Correct' : 'Review'} · {a.prompt}
              </summary>
              <p>Your answer — {answers[j]}</p>
              <p>Answer — {a.correctAnswer}</p>
              {a.explanation}
            </details>
          ))}
          <button className="primary" disabled={busy} onClick={() => run()}>
            Practice again
          </button>
        </>
      ) : q ? (
        <>
          <p className="kicker">
            {i + 1} / 20 · {q.domainLabel}
          </p>
          <h2>{q.prompt}</h2>
          {q.options.map((o) => (
            <button
              key={o}
              className="choice"
              aria-pressed={answers[i] === o}
              disabled={busy}
              onClick={() => {
                const next = answers.slice();
                next[i] = o;
                setAnswers(next);
              }}
            >
              {o}
            </button>
          ))}
          <div className="flex justify-between">
            <button disabled={!i || busy} onClick={() => index(i - 1)}>
              Back
            </button>
            <button
              disabled={!answers[i] || busy}
              className="primary"
              onClick={() => (i === 19 ? run(true) : index(i + 1))}
            >
              {busy ? 'Saving…' : i === 19 ? 'See results' : 'Next question'}
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>English practice test</h2>
          <p>
            Answer 20 multiple-choice questions across five areas. Review each answer and earn 5 XP
            per correct response. This exercise does not predict an official exam score.
          </p>
          <button className="primary" disabled={busy} onClick={() => run()}>
            {busy ? 'Preparing…' : 'Start practice'}
          </button>
        </>
      )}
    </section>
  );
}
