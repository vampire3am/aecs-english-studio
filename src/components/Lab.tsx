'use client';
import { useState, useEffect, useRef } from 'react';
import { paths, speaking, genres, type Track, type PublicTask, type Skill } from '@/data/paths';
import Link from 'next/link';
import Image from 'next/image';
import { ACCENT_OPTIONS, readAccent, writeAccent, type AccentCode } from '@/lib/accent';
type Result = {
  seconds: number;
  total: number;
  correct: number;
  answers: string[];
  band?: string;
  priorBand?: string | null;
  suggestPlanUpdate?: boolean;
  transcript?: string;
  wpm?: number;
  items: { text: string; answer: string; reason: string }[];
  rubric?: Record<string, string | number>;
};
type Recognition = {
  start(): void;
  stop(): void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
  lang: string;
};
export default function Lab({ mic }: { mic: boolean }) {
  const [track, pick] = useState<Track>('General'),
    [skill, choose] = useState<Skill>('Reading'),
    [variant, index] = useState(0);
  const [task, set] = useState<PublicTask>(),
    [result, finish] = useState<Result>(),
    [answers, answer] = useState<string[]>([]),
    [response, write] = useState(''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [left, tick] = useState(0);
  const recording = useRef<Recognition | null>(null),
    [active, listening] = useState(false);
  useEffect(() => {
    if (!task || result) return;
    const timer = setInterval(
      () => tick(Math.max(0, Math.ceil((task.ends - Date.now()) / 1000))),
      1000,
    );
    return () => {
      clearInterval(timer);
      recording.current?.stop();
    };
  }, [task, result]);
  function speak() {
    const w = window as Window & {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Engine = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Engine) {
      warn('Speech recognition is unavailable. Type your transcript.');
      return;
    }
    if (
      !confirm(
        'The browser may send your voice to its speech service. Only the transcript is submitted. Continue?',
      )
    )
      return;
    const r = new Engine();
    recording.current = r;
    r.lang = readAccent();
    r.onresult = (e) => write((v) => (v + ' ' + e.results[0][0].transcript).trim());
    r.onerror = () => warn('No audio captured. Try typing instead.');
    r.onend = () => listening(false);
    r.start();
    listening(true);
  }
  async function run() {
    wait(true);
    warn('');
    try {
      const res = await fetch('/api/assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          task
            ? { action: 'submit', key: task.key, answers, response }
            : { action: 'start', track, skill, variant },
        ),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      if (task) finish(data);
      else {
        set(data);
        tick(Math.ceil((data.ends - Date.now()) / 1000));
        answer([]);
        write('');
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Try again.');
    } finally {
      wait(false);
    }
  }
  const choices =
    skill === 'Speaking'
      ? [...speaking, 'Track task']
      : skill === 'Writing'
        ? [...genres, 'Track task']
        : skill === 'Reading'
          ? ['Library notice', 'City trial']
          : skill === 'Listening'
            ? ['Announcement', 'Interview', 'Lecture', 'Conversation']
            : [];
  return (
    <section className="sheet space-y-5">
      <Link href="/learn" className="underline">
        Back to studio
      </Link>
      {!task ? (
        <>
          <label className="block">
            Track
            <select
              className="choice"
              value={track}
              onChange={(e) => pick(e.target.value as Track)}
            >
              {['General', 'CEFR', 'Institution'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="block">
            Skill
            <select
              className="choice"
              value={skill}
              onChange={(e) => {
                choose(e.target.value as Skill);
                index(0);
              }}
            >
              {['Reading', 'Listening', 'Writing', 'Speaking', 'Placement'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {choices.length > 0 && (
            <label className="block">
              Task
              <select
                className="choice"
                value={variant}
                onChange={(e) => index(Number(e.target.value))}
              >
                {choices.map((v, i) => (
                  <option key={i} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p>
            {skill === 'Placement' ? 18 : paths[track].minutes} minutes · {paths[track].criteria}{' '}
            {skill === 'Listening'
              ? 'Synthetic audio requires the configured speech provider.'
              : ''}
          </p>
        </>
      ) : (
        <>
          <h2>{task.title}</h2>
          <p>{task.prompt}</p>
          {task.picture && (
            <Image
              src={task.pictureAsset?.src || '/range.svg'}
              alt={task.pictureAsset?.alt || 'Visual task prompt'}
              width={760}
              height={360}
            />
          )}
          {task.passage && <p className="whitespace-pre-line">{task.passage}</p>}
          {task.audio && (
            <audio controls className="w-full" src={task.audio} aria-label="Listening exercise" />
          )}
          {!result ? (
            <>
              <p role="timer">
                {Math.floor(left / 60)} min {left % 60} sec remaining
              </p>
              {task.questions.map((q, i) => (
                <fieldset key={i}>
                  <legend className="font-bold">
                    {i + 1}. {q.text}
                  </legend>
                  {q.options.map((o) => (
                    <label className="choice" key={o}>
                      <input
                        type="radio"
                        name={'item' + i}
                        onChange={() => {
                          const a = answers.slice();
                          a[i] = o;
                          answer(a);
                        }}
                      />{' '}
                      {o}
                    </label>
                  ))}
                </fieldset>
              ))}
              {!task.questions.length && (
                <>
                  <p>
                    {task.criteria} Feedback considers task fulfilment, organisation, grammar and
                    vocabulary. Only submitted text is evaluated. No pronunciation score.
                  </p>
                  {mic && skill === 'Speaking' && (
                    <div className="en-row" style={{ gap: 8, marginBottom: 8 }}>
                      <select
                        aria-label="Speech recognition accent"
                        defaultValue={readAccent()}
                        onChange={(e) => writeAccent(e.target.value as AccentCode)}
                      >
                        {ACCENT_OPTIONS.map((o) => (
                          <option key={o.code} value={o.code}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => (active ? recording.current?.stop() : speak())}
                      >
                        {active ? 'Stop listening' : 'Dictate a sentence'}
                      </button>
                    </div>
                  )}
                  <label className="block">
                    {skill === 'Speaking' ? 'Review your transcript' : 'Your response'}
                    <textarea
                      className="choice"
                      rows={7}
                      maxLength={6000}
                      value={response}
                      onChange={(e) => write(e.target.value)}
                    />
                  </label>
                </>
              )}
            </>
          ) : (
            <>
              <h3>
                {result.total
                  ? result.correct + ' / ' + result.total + ' · one point per correct answer'
                  : 'Response saved'}{' '}
                · {result.seconds}s
              </h3>
              {result.band && (
                <p>
                  Suggested starting level {result.band}. Both questions in each consecutive pair
                  must be correct to move beyond the starting floor of A1. This is a language sample
                  only.
                </p>
              )}
              {result.wpm && <p>{result.wpm} words per minute including answer time.</p>}
              {result.transcript && <p>Transcript — {result.transcript}</p>}
              {result.items.map((item, i) => (
                <details key={i}>
                  <summary>
                    {item.text} · {result.answers[i]}
                  </summary>
                  {item.answer} — {item.reason}
                </details>
              ))}
              {result.rubric ? (
                <>
                  <p>AI estimates · 0 absent, 1 limited, 2 partial, 3 effective, 4 consistent</p>
                  {Object.entries(result.rubric).map(([k, v]) => (
                    <p key={k}>
                      <strong>{k}</strong> · {v}
                    </p>
                  ))}
                </>
              ) : (
                !result.total && <p>AI feedback unavailable. This response is ungraded.</p>
              )}
            </>
          )}
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              set(undefined);
              finish(undefined);
              warn('');
            }}
          >
            {result ? 'Another task' : 'Leave task'}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {!result && (
        <button className="primary" disabled={busy || active || (!!task && !left)} onClick={run}>
          {busy ? 'Working…' : task ? 'Submit for review' : 'Begin task'}
        </button>
      )}
    </section>
  );
}
