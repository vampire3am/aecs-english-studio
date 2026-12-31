'use client';
import { SkillIcon } from './SkillIcon';
import StudioHeader from '@/components/StudioHeader';
import { AudioResult } from './AudioResult';
import { Playback, Recorder } from './AudioPractice';
import Image from 'next/image';
import { useState, useEffect, useRef, useMemo } from 'react';
import { ACCENT_OPTIONS, readAccent, writeAccent, type AccentCode } from '@/lib/accent';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { exams, type Listing, type Mark, type Question } from '@/data/journey';
import { post } from './request';
type Recognition = {
  start(): void;
  stop(): void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
  lang: string;
};
type Open = Question & {
  focus: string;
  evidence: number;
  speech?: boolean;
  claim?: boolean;
  key: string;
  limit: number;
  order: boolean;
  end: number;
};
type Ticket = Open | { activate: true; key: string } | { deferred: true };
type Step = { pending?: boolean; q: Open; text: string; result?: Mark };
export function Feedback({ r }: { r: Mark }) {
  const [teacherStatus, setTeacherStatus] = useState('');
  const [sendingReview, setSendingReview] = useState(false);

  async function askTeacher() {
    setSendingReview(true);
    setTeacherStatus('');
    try {
      const res = await fetch('/api/classes/review-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: r.prompt || r.name,
          response: r.response,
          aiSummary: r.review?.estimateLabel || r.review?.scoreRange || '',
        }),
      });
      const json = await res.json();
      setTeacherStatus(json.message || json.error || 'Request processed.');
    } catch {
      setTeacherStatus('Could not reach class review service.');
    } finally {
      setSendingReview(false);
    }
  }

  return (
    <section className="box space-y-2">
      <h2>
        {r.total
          ? r.correct === r.total
            ? 'Correct'
            : 'Let’s correct this'
          : r.review
            ? 'Language feedback (beta)'
            : 'Response saved'}
      </h2>
      {r.total > 0 && (
        <b>
          {r.correct} / {r.total} practice points
        </b>
      )}
      <p>Original · {r.response.replaceAll('|', ' → ')}</p>
      {r.solution && (
        <b>
          {r.total ? 'Answer' : 'Improved version'} · {r.solution.replaceAll('|', ' → ')}
        </b>
      )}
      <p>{r.reason}</p>
      {r.acoustic && <AudioResult report={r.acoustic} />}
      {r.review && (
        <div className="space-y-2">
          <small>
            {r.review.estimateLabel ||
              'Unofficial practice estimate (beta) · Transcript/writing evaluation.'}
          </small>
          {r.review.scoreRange && (
            <p>
              <b>Estimated score range ·</b> {r.review.scoreRange}
            </p>
          )}
          {r.review.strengths && (
            <div>
              <b>2 Strengths</b>
              <ul>
                {r.review.strengths.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {r.review.priorityFixes && (
            <div>
              <b>3 Priority fixes</b>
              <ul>
                {r.review.priorityFixes.map((f, idx) => (
                  <li key={idx}>
                    “{f.quote}” — {f.issue} <b>Fix:</b> {f.fix}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {r.review.exercise && (
            <p>
              <b>Recommended exercise ·</b> {r.review.exercise}
            </p>
          )}
          <p>
            <small>
              Criteria · Grammar {r.review.grammar}/4 · Task {r.review.task}/4 · Vocabulary{' '}
              {r.review.vocabulary}/4 · Organisation {r.review.organisation}/4
            </small>
          </p>
          <div className="en-row" style={{ gap: 10 }}>
            <button type="button" className="quiet" disabled={sendingReview} onClick={askTeacher}>
              {sendingReview ? 'Sending to teacher…' : 'Ask a teacher to review'}
            </button>
            {teacherStatus && <small role="status">{teacherStatus}</small>}
          </div>
        </div>
      )}
    </section>
  );
}
export default function Centre({
  course = false,
  examRoom,
  pronunciation = false,
  catalog,
  initial,
  level = '',
  skill = '',
  path,
  mic,
  series,
  preset = false,
}: {
  course?: boolean;
  examRoom?: string;
  pronunciation?: boolean;
  catalog: Listing[];
  initial?: string;
  level?: string;
  skill?: string;
  path: string;
  mic: boolean;
  series?: string;
  preset?: boolean;
}) {
  const chosen = catalog.find((q) => q.id === initial);
  const [filters, change] = useState<Record<string, string>>({
      path: chosen?.path || path,
      skill: chosen?.skill || skill,
      level,
    }),
    [term, find] = useState(''),
    [timed, time] = useState(preset),
    [count, size] = useState(course && !skill ? 4 : preset ? 2 : chosen || examRoom ? 5 : 10),
    [guided, guide] = useState(!preset);
  const continuous = count === 0 && !series && !preset;
  const [offset, setOffset] = useState(0);
  const [queue, setQueue] = useState<Listing[]>([]),
    [steps, save] = useState<Step[]>([]),
    [index, move] = useState(0),
    [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [left, tick] = useState(0);
  const router = useRouter();
  const ahead = useRef<{ after: string; task: Promise<Ticket | null> } | null>(null);
  const first = useRef<{
    id: string;
    timed: boolean;
    expires: number;
    task: Promise<Ticket | null>;
  } | null>(null);
  const [intent, setIntent] = useState(Boolean(!course && (chosen || preset || skill || examRoom)));
  const activation = useRef<{ key: string; task: Promise<boolean> } | null>(null);
  function claim(key: string) {
    const task = post({ action: 'activate', key }, 'session').then(
      () => true,
      () => false,
    );
    activation.current = { key, task };
    return task;
  }

  const step = steps[index],
    q = step?.q,
    activeKey = q?.key;
  const update = (s: Step) => save((old) => old.map((v, i) => (i === index ? s : v)));
  const write = (v: string | ((v: string) => string)) =>
    save((old) =>
      old.map((s, i) =>
        i === index && s.q.key === activeKey
          ? { ...s, text: typeof v === 'string' ? v : v(s.text) }
          : s,
      ),
    );
  const recording = useRef<Recognition | null>(null),
    [active, listening] = useState(false);
  useEffect(() => {
    if (!q || step.result) return;
    const id = setInterval(() => tick(Math.max(0, Math.ceil((q.end - Date.now()) / 1000))), 250);
    const leave = (e: BeforeUnloadEvent) => e.preventDefault();
    const navigate = (event: MouseEvent) => {
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('a[href]') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !confirm('Leave this question and discard your unsaved response?')
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener('click', navigate, true);
    window.addEventListener('beforeunload', leave);
    return () => {
      clearInterval(id);
      window.removeEventListener('beforeunload', leave);
      document.removeEventListener('click', navigate, true);
      recording.current?.stop();
    };
  }, [q, step?.result]);
  const upcoming = queue[index + 1] ?? (continuous ? queue[0] : undefined);
  const alreadyOpened = !!steps[index + 1];
  useEffect(() => {
    if (!activeKey || series || !upcoming || alreadyOpened || ahead.current?.after === activeKey)
      return;
    const prepare = () => {
      if (document.hidden || ahead.current?.after === activeKey) return;
      const starting = activation.current;
      const task = (starting?.key === activeKey ? starting.task : Promise.resolve(true))
        .then((ok) =>
          ok
            ? post<Ticket>({ action: 'begin', id: upcoming.id, timed, after: activeKey }, 'session')
            : null,
        )
        .then((ticket) => {
          if (!ticket) return null;
          return ticket;
        })
        .catch(() => null);
      ahead.current = { after: activeKey, task };
    };
    const timer = setTimeout(prepare, 90);
    document.addEventListener('visibilitychange', prepare);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', prepare);
    };
  }, [activeKey, upcoming, alreadyOpened, timed, series]);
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

  const list = useMemo(
    () =>
      catalog
        .filter(
          (v) =>
            Object.entries(filters).every(
              ([k, value]) => !value || v[k as keyof Listing] === value,
            ) &&
            [v.name, v.skill, v.type, v.path, v.level]
              .join(' ')
              .toLowerCase()
              .includes(term.trim().toLowerCase()),
        )
        .sort((a, b) => Number(b.id === initial) - Number(a.id === initial)),
    [catalog, initial, filters, term],
  );
  const signal = { onPointerEnter: () => setIntent(true), onFocus: () => setIntent(true) };
  useEffect(() => {
    if (q || series || busy || !intent || (!chosen && !list.length)) return;
    const prepare = () => {
      if (document.hidden) return;
      if (first.current && first.current.expires > Date.now()) return;
      const item =
        chosen || list[preset || (course && !skill) ? 0 : Math.floor(Math.random() * list.length)];
      const task = post<Ticket>(
        { action: 'begin', starter: 'warm', id: item.id, timed },
        'session',
      ).catch(() => null);
      const entry = { id: item.id, timed, task, expires: Date.now() + 14 * 60 * 1000 };
      first.current = entry;
      void task.then((result) => {
        if (first.current !== entry) return;
        if (!result || 'deferred' in result) {
          first.current = null;
          return;
        }
      });
    };
    const timer = setTimeout(prepare, chosen ? 180 : 650);
    document.addEventListener('visibilitychange', prepare);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', prepare);
    };
  }, [q, series, busy, intent, chosen, preset, list, timed, course, skill]);
  function buildSet() {
    if (course && !skill)
      return begin(Array.from({ length: count || 4 }, (_, i) => list[i % list.length]));
    if (preset) return begin(Array.from({ length: count || 4 }, (_, i) => list[i % list.length]));
    const pool = [...list];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const prepared = first.current;
    const match = prepared?.timed === timed ? pool.findIndex((v) => v.id === prepared.id) : -1;
    if (match > 0) [pool[0], pool[match]] = [pool[match], pool[0]];
    return begin(Array.from({ length: count || 4 }, (_, i) => pool[i % pool.length]));
  }
  async function begin(items: Listing[], i = 0, extend = false) {
    wait(true);
    warn('');
    try {
      const item = items[i];
      const after = extend ? steps[index].q.key : i ? steps[i - 1].q.key : undefined;
      const warm = after && ahead.current?.after === after ? ahead.current.task : null;
      const entry = first.current;
      const picked =
        !after &&
        !series &&
        entry?.id === item.id &&
        entry.timed === timed &&
        entry.expires > Date.now();
      let ticket = picked ? await entry.task : warm ? await warm : null;
      if (!ticket || 'deferred' in ticket) {
        const task = post<Ticket>(
          {
            action: 'begin',
            id: item.id,
            timed,
            series,
            after,
            starter: !after && !series ? 'start' : undefined,
          },
          'session',
        );
        if (after) ahead.current = { after, task: task.catch(() => null) };
        ticket = await task;
      }
      if ('deferred' in ticket) throw Error('Finish the current question before continuing.');
      const opened =
        'activate' in ticket
          ? await post<Open>({ action: 'activate', key: ticket.key }, 'session')
          : ticket;
      if (opened.claim) void claim(opened.key);
      if (!i) {
        first.current = null;
        setIntent(false);
      }
      ahead.current = null;
      const s = { q: { ...item, ...opened, end: Date.now() + opened.limit * 1000 }, text: '' };
      save(i ? [...steps, s] : [s]);
      if (!i) setOffset((old) => (extend ? old + queue.length : 0));
      setQueue(items);
      move(i);
      tick(opened.limit);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function finish() {
    wait(true);
    warn('');
    try {
      if (
        q.claim &&
        activation.current?.key === q.key &&
        !(await activation.current.task) &&
        !(await claim(q.key))
      )
        throw Error('Could not confirm the start. Please submit again.');
      const result = await post<Mark>(
        { action: 'finish', key: q.key, response: step.text },
        'session',
      );
      update({ ...step, result });
      if (!series) router.refresh();
    } catch (e) {
      const detail = (e as Error).message;
      if (detail.startsWith('Your answer is saved.')) update({ ...step, pending: true });
      warn(detail);
    } finally {
      wait(false);
    }
  }
  const message = busy ? (
    <div className="aiPending" role="status">
      <div className="flight-track" />
      {q && !step.result ? 'Checking your answer…' : 'Preparing your exercise…'}
    </div>
  ) : error ? (
    <div className="alertBanner" role="alert">
      <span>{error}</span>{' '}
      <Link href="/learn/resources" target="_blank" rel="noopener">
        Open study guides ↗
      </Link>
    </div>
  ) : null;
  if (q) {
    const parts = step.text ? step.text.split('|') : [];
    return (
      <>
        <div className="bar">
          <b>
            Question {offset + index + 1}
            {continuous ? ' · Continuous' : ' of ' + queue.length} · {q.skill}
          </b>
          <button
            className="quiet"
            disabled={busy}
            onClick={() => {
              if (
                steps.every((s) => s.result) ||
                confirm('Leave practice? Unsubmitted answers will be lost.')
              ) {
                ahead.current = null;
                save([]);
                setQueue([]);
                warn('');
              }
            }}
          >
            Exit practice
          </button>
        </div>
        <div className="aiMode">
          <b>Gemini · {q.level}</b>
          <span>
            {q.focus} ·{' '}
            {q.evidence
              ? 'Based on ' +
                q.evidence +
                ' recent scored ' +
                (q.evidence === 1 ? 'attempt' : 'attempts')
              : 'Starting at this task’s level'}
          </span>
        </div>
        {!continuous && (
          <progress value={steps.filter((s) => s.result).length} max={queue.length} />
        )}
        <section className="box">
          <div className="bar">
            <h2>{q.type}</h2>
            {q.source && <span className="levelTag">{q.source}</span>}
            {!!q.limit && !step.pending && !step.result && <b role="timer">{left}s remaining</b>}
          </div>
          {guided && <p>{q.tip}</p>}
          <h3 className="whitespace-pre-line">{q.prompt}</h3>
          {[
            'Picture description',
            'Write About the Photo',
            'Speak About the Photo',
            'Describe Image',
          ].includes(q.type) && (
            <Image
              src={q.pictureAsset?.src || '/range.svg'}
              alt={q.pictureAsset?.alt || 'Visual prompt for student description'}
              width={760}
              height={360}
            />
          )}
          {q.audio && (
            <Playback
              key={q.key}
              source={q.audio}
              limit={
                step.result
                  ? 0
                  : q.type === 'Listen and Type'
                    ? 3
                    : q.type === 'Write from Dictation' || q.type === 'Listen and Repeat'
                      ? 1
                      : 0
              }
            />
          )}
          {q.table && (
            <table className="w-full text-left my-4">
              <tbody>
                {q.table.map((row, i) => (
                  <tr key={i}>
                    {row.map((v, j) =>
                      i ? <td key={i + '-' + j}>{v}</td> : <th key={i + '-' + j}>{v}</th>,
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!step.result &&
            (q.type === 'Multiple selection' ? (
              <fieldset>
                {q.options?.map((v) => (
                  <label key={v}>
                    <input
                      type="checkbox"
                      checked={parts.includes(v)}
                      onChange={(e) =>
                        write(
                          (e.target.checked ? [...parts, v] : parts.filter((p) => p !== v)).join(
                            '|',
                          ),
                        )
                      }
                    />{' '}
                    {v}
                  </label>
                ))}
              </fieldset>
            ) : q.order ? (
              <>
                <p>Tap each part in order. Tap a selected part to remove it.</p>
                <div className="en-row">
                  {parts.map((v) => (
                    <button
                      key={v}
                      className="btn"
                      onClick={() => write(parts.filter((p) => p !== v).join('|'))}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <div className="line en-row mt-4">
                  {q.options
                    ?.filter((v) => !parts.includes(v))
                    .map((v) => (
                      <button
                        key={v}
                        className="quiet"
                        onClick={() => write([...parts, v].join('|'))}
                      >
                        {v}
                      </button>
                    ))}
                </div>
              </>
            ) : q.options ? (
              <fieldset>
                {q.options.map((v) => (
                  <label className="line answerChoice" key={v}>
                    <input
                      type="radio"
                      name="response"
                      checked={step.text === v}
                      onChange={() => write(v)}
                    />{' '}
                    {v}
                  </label>
                ))}
              </fieldset>
            ) : (
              <>
                <label>
                  {q.skill === 'Speaking' ? 'Speech transcript' : 'Your answer'}
                  <textarea
                    readOnly={busy || step.pending}
                    maxLength={8000}
                    value={step.text}
                    onChange={(e) => write(e.target.value)}
                  />
                </label>
                <small>{step.text.trim().split(/\s+/).filter(Boolean).length} words</small>
                {q.skill === 'Speaking' && mic && !step.pending && (
                  <Recorder key={q.key} task={q.speech ? q.key : undefined} />
                )}
                {q.skill === 'Speaking' && !step.pending && (
                  <>
                    <p>
                      Feedback covers your transcript only. Pronunciation and vocal fluency are not
                      measured.
                    </p>
                    {mic && (
                      <div className="en-row" style={{ gap: 8, flexWrap: 'wrap' }}>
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
                          className="quiet"
                          onClick={() => (active ? recording.current?.stop() : speak())}
                        >
                          {active ? 'Stop' : 'Dictate sentence'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            ))}
          {step.result && <Feedback r={step.result} />}

          {message}

          <div className="bar">
            {index > 0 && (
              <button className="quiet" disabled={busy || active} onClick={() => move(index - 1)}>
                Previous
              </button>
            )}
            {!step.result ? (
              <button
                className="btn"
                disabled={
                  busy || active || !step.text.trim() || (!!q.limit && !left && !step.pending)
                }
                onClick={finish}
              >
                {step.pending
                  ? 'Retry feedback'
                  : q.limit && !left
                    ? 'Time expired'
                    : 'Submit answer'}
              </button>
            ) : !series ? (
              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  if (steps[index + 1]) move(index + 1);
                  else if (index + 1 < queue.length) void begin(queue, index + 1);
                  else void begin(queue, 0, continuous);
                }}
              >
                Next question
              </button>
            ) : (
              <Link className="go" href={'/learn/rehearsal?key=' + series + '&after=' + q.key}>
                Continue rehearsal
              </Link>
            )}
            {step.result && !series && !continuous && index === queue.length - 1 && (
              <Link className="quiet" href="/learn/progress">
                See progress
              </Link>
            )}
          </div>
        </section>
      </>
    );
  }
  if (examRoom && !series) {
    const taskTypes = Array.from(new Set((chosen ? [chosen] : list).map((t) => t.type)));
    const countChoices = course && !skill ? [4, 8, 12, 16, 0] : [1, 2, 3, 5, 10, 20, 0];
    return (
      <div className="practiceLayout">
        <section className="box examSetup setupMain" onChangeCapture={() => setIntent(true)}>
          <div className="bar">
            <span className="levelTag">{chosen?.path || path}</span>
            <Link href={examRoom}>Switch module →</Link>
          </div>
          <h2>
            {preset ? 'Timed writing pair' : chosen?.type || (skill || 'All modules') + ' practice'}
          </h2>
          <p>
            {preset
              ? 'Task 1 · 20 min, then Task 2 · 40 min'
              : taskTypes.join(' · ') || 'Adaptive set'}
          </p>
          {!preset && (
            <div className="setupControls">
              <div className="segGroup">
                <span className="segLabel">Questions</span>
                <div className="segPills" role="group" aria-label="Question count">
                  {countChoices.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="studioFilterPill"
                      aria-pressed={count === n}
                      data-active={count === n}
                      onClick={() => size(n)}
                    >
                      {n || 'Continuous'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="toggleRow">
                <label className="togglePill" data-checked={timed}>
                  <input type="checkbox" checked={timed} onChange={() => time(!timed)} />
                  <span>Timed</span>
                </label>
                <label className="togglePill" data-checked={guided}>
                  <input type="checkbox" checked={guided} onChange={() => guide(!guided)} />
                  <span>Guided tips</span>
                </label>
              </div>
            </div>
          )}
          {message}
          <div className="bar setupActions">
            <button
              className="btn"
              {...signal}
              disabled={busy || !list.length}
              onClick={() =>
                chosen ? begin(Array.from({ length: count || 4 }, () => chosen)) : buildSet()
              }
            >
              {busy ? 'Preparing…' : `Start practice · ${count || 'Continuous'}`}
            </button>
          </div>
        </section>

        <section className="box setupInfo">
          <h3>Session overview</h3>
          <p>
            Questions are generated fresh per attempt using adaptive CEFR/exam criteria. Answers and
            passages stay server-side until submission.
          </p>
          <div className="line bar">
            <small>Available tasks</small>
            <b>{list.length}</b>
          </div>
          <div className="line bar">
            <small>Timing mode</small>
            <b>{timed ? 'Strict timer' : 'Untimed practice'}</b>
          </div>
          <div className="line bar">
            <small>Feedback</small>
            <b>Instant after each item</b>
          </div>
        </section>
      </div>
    );
  }
  if (chosen && !series)
    return (
      <>
        <StudioHeader title="Practice Centre" label={chosen.path}>
          {chosen.skill} · {chosen.level} · {chosen.minutes} min
        </StudioHeader>
        <section className="box">
          <small>
            {chosen.path} · {chosen.level} · {chosen.skill}
          </small>
          <h2>
            {chosen.type} · {chosen.name}
          </h2>
          <p>
            Fresh questions with feedback after each answer. The first submission counts towards a
            matching task due today. Keep going or stop at any time.
          </p>
          <div className="en-row">
            <label>
              Questions
              <select value={count} onChange={(e) => size(Number(e.target.value))}>
                <option value="0">Continuous</option>
                {[2, 5, 10, 15, 20].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              <input type="checkbox" checked={timed} onChange={() => time(!timed)} /> Timed
            </label>
            <button
              {...signal}
              className="btn"
              disabled={busy}
              onClick={() => begin(Array.from({ length: count || 4 }, () => chosen))}
            >
              Start set · {count || 'Continuous'}
            </button>
            <Link href="/learn/practice">Change skill</Link>
          </div>
          {message}
        </section>
      </>
    );
  if (series)
    return (
      <section className="box">
        <h2>{catalog[0].type}</h2>
        <p>
          {catalog[0].skill} · {catalog[0].minutes} min
        </p>
        <button disabled={busy} className="btn" onClick={() => begin(catalog)}>
          Begin timed question
        </button>
        {message}
      </section>
    );
  return (
    <>
      <StudioHeader title="Practice Centre" label="Gemini · Adaptive practice">
        Start with {path} or pick a skill. Gemini adapts each round to your recent answers.
      </StudioHeader>
      {initial && <p role="alert">This task is unavailable. Choose another below.</p>}

      {pronunciation && (
        <Link className="quiet" href="/learn/practice?item=open4">
          Read aloud · Get Gemini pronunciation feedback →
        </Link>
      )}
      <section className="box practiceBuilder" onChangeCapture={() => setIntent(true)}>
        <div className="bar">
          <h2>
            {filters.skill || 'Mixed practice'} · {filters.level || filters.path}
          </h2>
          <button
            className="resetSet"
            onClick={() => {
              find('');
              change({ path });

              size(10);
              time(false);
              guide(true);
            }}
          >
            Reset choices
          </button>
        </div>
        <div className="quickSkills">
          {Array.from(
            new Set(catalog.filter((v) => v.path === filters.path).map((v) => v.skill)),
          ).map((s) => (
            <button
              key={s}
              aria-pressed={filters.skill === s}
              onClick={() => {
                setIntent(true);
                change({
                  path: filters.path,
                  skill: filters.skill === s ? '' : s,
                  level: catalog.some(
                    (v) => v.path === filters.path && v.skill === s && v.level === filters.level,
                  )
                    ? filters.level
                    : '',
                });
                find('');
              }}
            >
              <SkillIcon name={s} />
              {s}
            </button>
          ))}
        </div>
        {message}
        <details className="tuning">
          <summary>Customise pathway, level or task</summary>
          <label>
            Search questions
            <input
              type="search"
              value={term}
              onChange={(e) => {
                find(e.target.value);
              }}
            />
          </label>
          <div className="stats criteria">
            {['path', 'skill', 'type', 'level'].map((k, i) => (
              <label key={k}>
                {['Pathway', 'Skill', 'Task type', 'Difficulty'][i]}
                <select
                  value={filters[k] || ''}
                  onChange={(e) => {
                    change(
                      k === 'path' ? { path: e.target.value } : { ...filters, [k]: e.target.value },
                    );
                  }}
                >
                  {i !== 0 && <option value="">All</option>}
                  {(i === 0
                    ? exams
                    : [
                        ...new Set(
                          catalog
                            .filter((q) => q.path === filters.path)
                            .map((q) => q[k as keyof Listing]),
                        ),
                      ]
                  ).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </details>
        <div className="setupControls mt-4">
          <div className="segGroup">
            <span className="segLabel">Questions</span>
            <div className="segPills" role="group" aria-label="Question count">
              {[1, 2, 3, 5, 10, 20, 0].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="studioFilterPill"
                  aria-pressed={count === n}
                  data-active={count === n}
                  onClick={() => size(n)}
                >
                  {n || 'Continuous'}
                </button>
              ))}
            </div>
          </div>
          <div className="toggleRow">
            <label className="togglePill" data-checked={guided}>
              <input type="checkbox" checked={guided} onChange={() => guide(!guided)} />
              <span>Guided tips</span>
            </label>
            <label className="togglePill" data-checked={timed}>
              <input type="checkbox" checked={timed} onChange={() => time(!timed)} />
              <span>Timed</span>
            </label>
          </div>
        </div>
        <div className="bar launchRound">
          <span>
            {list.length
              ? 'New questions · Feedback after every answer'
              : 'No match. Change your preferences or reset.'}
          </span>
          <button {...signal} className="btn" disabled={busy || !list.length} onClick={buildSet}>
            Start set · {count || 'Continuous'}
          </button>
        </div>
      </section>
    </>
  );
}
