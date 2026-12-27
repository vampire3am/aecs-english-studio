'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { paths } from '@/data/paths';
interface Props {
  goal: number;
  track: string;
  due: { id: number; prompt: string; skill: string }[];
}
export default function Study({ goal, track, due }: Props) {
  const router = useRouter();
  const [busy, wait] = useState(false),
    [message, say] = useState(''),
    [coach, show] = useState<{ lesson: string; steps: string[]; followUp: string }>();
  async function submit(e: React.FormEvent<HTMLFormElement>, action: string, item?: number) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    wait(true);
    say('');
    try {
      const res = await fetch('/api/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...Object.fromEntries(form),
          action,
          item,
          goal: Number(form.get('goal')),
          minutes: Number(form.get('minutes')),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        say(data.error);
        return;
      }
      if (data.lesson) show(data);
      else {
        say(data.message);
        router.refresh();
      }
    } catch {
      say('Could not connect. Try again.');
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <section className="sheet">
        <h2>Study settings</h2>
        <form
          className="grid gap-4 md:grid-cols-3 items-end mt-4"
          onSubmit={(e) => submit(e, 'goal')}
        >
          <label>
            Weekly practice target
            <input
              className="choice"
              name="goal"
              required
              type="number"
              min="1"
              max="50"
              defaultValue={goal}
            />
          </label>
          <label>
            Learning track
            <select name="track" className="choice" defaultValue={track}>
              {Object.keys(paths).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <button disabled={busy} className="primary">
            Save goal
          </button>
        </form>
      </section>
      <p role="status" className="sticky top-20 bg-white font-bold">
        {message}
      </p>
      <section className="sheet">
        <h2>Review queue</h2>
        {!due.length && <p>You’re up to date. Practise a grammar topic to add examples.</p>}
        {due.map((q) => (
          <form className="space-y-3 mt-5" key={q.id} onSubmit={(e) => submit(e, 'review', q.id)}>
            <label>
              {q.skill} · {q.prompt}
              <input
                className="choice"
                name="answer"
                required
                placeholder="Recall the missing word or original answer"
              />
            </label>
            <button className="secondary" disabled={busy}>
              Check recall
            </button>
          </form>
        ))}
      </section>
      <section className="sheet">
        <h2>Ask the tutor</h2>
        <p>Uses your recent practice and available study time. Leave out identifying details.</p>
        <form className="space-y-4 mt-5" onSubmit={(e) => submit(e, 'coach')}>
          <label className="block">
            Focus
            <select name="mode" className="choice">
              {[
                'Weekly plan',
                'Explain my mistakes',
                'Reading passage',
                'Vocabulary',
                'Grammar practice',
                'Listening script',
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block">
            Minutes per day
            <input
              className="choice"
              name="minutes"
              type="number"
              required
              min={5}
              max={120}
              defaultValue={20}
            />
          </label>
          <label className="block">
            Your question
            <textarea className="choice" name="question" maxLength={600} />
          </label>
          <button disabled={busy} className="primary">
            {busy ? 'Working…' : 'Ask Gemini'}
          </button>
        </form>
        {coach && (
          <article aria-live="polite" className="mt-6 space-y-4">
            <h3>AI guidance</h3>
            <p className="whitespace-pre-line">{coach.lesson}</p>
            <ol className="list-decimal pl-6">
              {coach.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <strong>{coach.followUp}</strong>
          </article>
        )}
      </section>
    </>
  );
}
