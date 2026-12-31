'use client';
import Insight from './Insight';
import { SlidersHorizontal, ArrowUpRight, Route, Target } from 'lucide-react';
import './Journey.css';
import Dictate from './Dictate';
import { Sparkles, Send } from 'lucide-react';
import { SkillIcon } from './SkillIcon';
import StudioHeader from '@/components/StudioHeader';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { bands, exams, skills, today, type Mark, type Panel, type Word } from '@/data/journey';
import { post } from './request';
import { Tasks, destination } from './Overview';
import { AudioResult } from './AudioResult';
import { Feedback } from './Centre';
import { speakBrowser } from '@/lib/speech';
function useSave() {
  const router = useRouter(),
    [busy, wait] = useState(false),
    [message, set] = useState('');
  async function run(data: object, callback?: () => void) {
    wait(true);
    set('');
    try {
      const result = await post<{ message?: string }>(data);
      set(result.message || '');
      callback?.();
      router.refresh();
    } catch (e) {
      set((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return { busy, run, status: <p role="status">{busy ? 'Saving…' : message}</p> };
}
export function Tutor({
  voice,
  next,
  turns: history,
  prompt,
}: {
  voice: boolean;
  next?: { ref: string; name: string };
  turns: { question: string; answer: { lesson: string; exercise: string; followUp: string } }[];
  prompt: string;
}) {
  const [turns, updateTurns] = useState(history),
    [busy, wait] = useState(false),
    [explainInNepali, setExplainInNepali] = useState(false),
    [issue, setIssue] = useState(''),
    key = useRef(''),
    fieldRef = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <StudioHeader label="Gemini · Guided practice" title="AI English Tutor">
        Ask for a correction or practise a weak skill. Your level, active lesson, recent mistakes
        and last twelve exchanges give the tutor context. Avoid personal details.
      </StudioHeader>
      <div className="chatLog" aria-live="polite">
        {turns
          .slice(-1)
          .reverse()
          .map((t, i) => (
            <section key={i} className="box tutorTurn">
              <small>You</small>
              <h3>{t.question}</h3>
              <span className="levelTag">
                <Sparkles /> Gemini tutor
              </span>
              <p className="whitespace-pre-line">{t.answer.lesson}</p>
              <div className="tutorTask">
                <b>Try this</b>
                <p>{t.answer.exercise}</p>
                <h3>{t.answer.followUp}</h3>
              </div>
            </section>
          ))}
      </div>{' '}
      <form
        className="box tutorDesk"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const field = fieldRef.current;
          const question = field?.value.trim();
          if (!field || !question || question.length < 2) {
            setIssue('Write a question first.');
            return;
          }
          key.current ||= crypto.randomUUID();
          wait(true);
          setIssue('');
          try {
            const answer = await post<(typeof history)[number]['answer']>({
              question,
              action: 'ask',
              key: key.current,
              explainInNepali,
            });
            updateTurns((prev) => [...prev, { question, answer }]);
            key.current = '';
            field.value = '';
            field.focus();
          } catch (err) {
            setIssue((err as Error).message);
          } finally {
            wait(false);
          }
        }}
      >
        {!turns.length && (
          <span className="tutorMark">
            <Sparkles />
          </span>
        )}
        <h2>{turns.length ? 'Follow up' : 'What would you like to practise?'}</h2>
        <div className="quickSkills">
          {[
            [
              'Grammar',
              'Explain the difference between the past simple and present perfect with examples.',
            ],
            ['Writing', 'Help me improve the clarity of this paragraph: '],
            [
              'Conversation',
              'Practise a conversation with me about travel. Ask one question at a time.',
            ],
            ['Study advice', 'What should I practise next and why?'],
          ].map(([topic, text]) => (
            <button
              disabled={busy}
              key={topic}
              type="button"
              onClick={() => {
                const field = fieldRef.current;
                if (field) {
                  key.current = '';
                  field.value = text;
                  field.focus();
                  field.setSelectionRange(text.length, text.length);
                }
              }}
            >
              <SkillIcon name={topic} />
              {topic}
            </button>
          ))}
        </div>
        <label>
          {' '}
          Your question
          <textarea
            ref={fieldRef}
            readOnly={busy}
            name="question"
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              ) {
                e.preventDefault();
                if (!busy && !e.repeat) e.currentTarget.form?.requestSubmit();
              }
            }}
            required
            minLength={2}
            maxLength={1200}
            defaultValue={prompt}
            onChange={() => (key.current = '')}
            placeholder="How do I know when to use the present perfect?"
          />
        </label>
        <div className="en-row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <label className="authCheckRow" style={{ margin: 0 }}>
            <input
              type="checkbox"
              checked={explainInNepali}
              onChange={(e) => setExplainInNepali(e.target.checked)}
            />
            <span>Explain in Nepali (नेपालीमा बुझाउनुहोस्)</span>
          </label>
          {voice && (
            <Dictate
              busy={busy}
              insert={(value) => {
                const el = fieldRef.current;
                if (el && !el.readOnly) {
                  key.current = '';
                  el.value = (el.value + ' ' + value).trim().slice(0, 1200);
                  el.focus();
                }
              }}
            />
          )}
          <button className="btn" disabled={busy}>
            <Send />
            {busy ? 'Thinking…' : 'Send question'}
          </button>
        </div>
        {issue ? (
          <p role="alert">
            {issue}{' '}
            <Link href="/learn/resources" target="_blank" rel="noopener">
              Study guides ↗
            </Link>
          </p>
        ) : (
          <small role="status">
            {busy ? 'Preparing your explanation…' : 'Enter to send · Shift + Enter for a new line'}
          </small>
        )}
      </form>
      {turns.length > 0 && (
        <section className="box">
          <small>Apply your feedback</small>
          <p>
            Chat is saved separately. Complete a practice task to update your scores and mistake
            notebook.
          </p>
          <Link className="go" href={next ? destination(next.ref) : '/learn/plan'}>
            {`${next ? 'Continue · ' + next.name : 'Open study plan'} →`}
          </Link>
        </section>
      )}
      {turns.length > 1 && (
        <details className="box">
          <summary>Earlier messages ({turns.length - 1})</summary>
          {turns
            .slice(0, -1)
            .reverse()
            .map((t, i) => (
              <section key={i} className="box tutorTurn">
                <small>You</small>
                <h3>{t.question}</h3>
                <span className="levelTag">
                  <Sparkles /> Gemini tutor
                </span>
                <p className="whitespace-pre-line">{t.answer.lesson}</p>
                <div className="tutorTask">
                  <b>Try this</b>
                  <p>{t.answer.exercise}</p>
                  <h3>{t.answer.followUp}</h3>
                </div>
              </section>
            ))}
        </details>
      )}{' '}
    </>
  );
}
function targetChoicesFor(path: string): string[] {
  if (path === 'Duolingo English Test')
    return Array.from({ length: 31 }, (_, i) => String(10 + i * 5));
  if (path === 'IELTS Academic' || path === 'IELTS General Training')
    return Array.from({ length: 19 }, (_, i) => (i * 0.5).toFixed(1));
  if (path === 'PTE Academic')
    return Array.from({ length: 81 }, (_, i) => String(10 + i));
  if (path === 'TOEFL iBT')
    return Array.from({ length: 25 }, (_, i) => String(i * 5));
  return [...bands];
}

export function Plan({ data: d }: { data: Panel }) {
  const { goal: g } = d,
    { run, status, busy } = useSave(),
    [stage, set] = useState(0),
    [selectedPath, setSelectedPath] = useState(g.path),
    [targetScore, setTargetScore] = useState(g.target),
    [minutes, changeMinutes] = useState(g.minutes),
    [days, changeDays] = useState(g.days);
  const [chosenDay, pickDay] = useState('');
  const dates = [...new Set(d.plan.map((t) => t.day))].sort();
  const selected = dates.includes(chosenDay)
    ? chosenDay
    : dates.find((day) => day >= today()) || dates.at(-1);
  const done = d.plan.filter((t) => t.state === 'Done').length;
  const select = (name: keyof typeof g, label: string, options: readonly string[]) => (
    <label>
      {label}
      <select name={name} defaultValue={g[name]}>
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );

  const [view, switchView] = useState(d.configured ? 'This week' : 'Study plan');
  const current = today();
  const elapsed = Math.floor(d.todaySeconds / 60);
  const percent = Math.min(100, Math.floor((d.todaySeconds * 100) / Math.max(60, g.minutes * 60)));
  const history = d.plan.filter((t) => t.day < current && t.state === 'Done');
  const coach = d.plan.some(
    (t) =>
      t.state === 'Planned' &&
      t.day <= current &&
      d.stats.some((m) => t.skill.includes(m.skill) && (m.total || m.graded)),
  );
  const dateLabel = (day: string) =>
    new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  return (
    <div className="journeyView">
      <div className="jTitle">
        <div>
          <h1>My Journey</h1>
          <p>
            {d.configured
              ? [
                  g.path,
                  g.level + (g.target ? ' → ' + g.target : ''),
                  g.minutes + ' min a day',
                  g.days + ' days a week',
                ].join(' · ')
              : 'Choose your goal and the time you have. We’ll organise your week.'}
          </p>
        </div>
        {view !== 'Study plan' && (
          <button className="quiet" onClick={() => switchView('Study plan')}>
            <SlidersHorizontal size={16} /> Adjust goal
          </button>
        )}
      </div>
      <div className="jNav" role="group" aria-label="Journey views">
        {['This week', 'Course map', 'Study plan'].map((v) => (
          <button key={v} aria-pressed={view === v} onClick={() => switchView(v)}>
            {v}
          </button>
        ))}
      </div>
      {status}
      {view === 'Course map' ? (
        <div className="jMap">
          {bands.map((level, i) => (
            <Link className="box" key={level} href={'/learn/course?level=' + level}>
              <span>
                <Route size={18} />
                {d.configured && level === g.level ? 'Your level' : level}
              </span>
              <h2>
                {level} ·{' '}
                {
                  [
                    'Starter',
                    'Elementary',
                    'Intermediate',
                    'Upper intermediate',
                    'Advanced',
                    'Proficient',
                  ][i]
                }
              </h2>
              <p>
                {
                  [
                    'Introduce yourself',
                    'Handle daily tasks',
                    'Explain opinions',
                    'Compare different views',
                    'Develop an argument',
                    'Interpret nuance',
                  ][i]
                }
              </p>
              <b>
                Start {level} <ArrowUpRight size={16} />
              </b>
            </Link>
          ))}
        </div>
      ) : view === 'Study plan' ? (
        <section className="box planner">
          <h2>{d.configured ? 'Edit plan' : 'Build your first week'}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!stage) {
                set(1);
                return;
              }
              run({ action: 'plan', ...Object.fromEntries(new FormData(e.currentTarget)) }, () => {
                pickDay('');
                set(0);
                switchView('This week');
              });
            }}
          >
            <div className="planSteps" aria-live="polite">
              <span data-active={!stage}>01 &nbsp; Your goal</span>
              <span data-active={!!stage}>02 &nbsp; Daily routine</span>
            </div>
            <div className="goalGrid" hidden={!!stage}>
              <label>
                Learning pathway
                <select
                  name="path"
                  value={selectedPath}
                  onChange={(e) => {
                    const nextPath = e.target.value;
                    setSelectedPath(nextPath);
                    const opts = targetChoicesFor(nextPath);
                    if (!opts.includes(targetScore)) {
                      setTargetScore(opts[Math.floor(opts.length * 0.65)] || opts[0]);
                    }
                  }}
                >
                  {exams.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              {select('level', 'Current estimated level', bands)}
              <label>
                Target score or level
                <select
                  name="target"
                  value={
                    targetChoicesFor(selectedPath).includes(targetScore)
                      ? targetScore
                      : targetChoicesFor(selectedPath)[Math.floor(targetChoicesFor(selectedPath).length * 0.65)]
                  }
                  onChange={(e) => setTargetScore(e.target.value)}
                >
                  {targetChoicesFor(selectedPath).map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Exam date (optional)
                <input
                  type="date"
                  name="date"
                  min={today()}
                  defaultValue={g.date >= today() ? g.date : ''}
                />
              </label>
              <button
                type="button"
                className="btn"
                onClick={(e) => {
                  if (e.currentTarget.form?.reportValidity()) set(1);
                }}
              >
                Continue →
              </button>
            </div>
            <div hidden={!stage} className="paceGrid">
              <div className="en-split">
                {select('strong', 'Strongest skill', skills)}
                {select('weak', 'Focus', ['All skills', ...skills])}
              </div>
              {(
                [
                  ['minutes', 'Minutes per day', 180],
                  ['days', 'Days per week', 7],
                  ['words', 'Daily word goal', 50],
                ] as const
              ).map(([name, label, max]) => (
                <label key={name}>
                  {label}
                  <input
                    required
                    name={name}
                    type="number"
                    min={name === 'minutes' ? 5 : 1}
                    max={max}
                    onChange={(e) => {
                      if (name === 'minutes') changeMinutes(Number(e.target.value));
                      if (name === 'days') changeDays(Number(e.target.value));
                    }}
                    defaultValue={g[name]}
                  />
                </label>
              ))}
              <div className="paceNote">
                <b>
                  {days >= 1 && days <= 7 && minutes >= 5 && minutes <= 180
                    ? minutes * days + ' minutes per week'
                    : 'Check your schedule'}
                </b>
                <p>
                  Calendar days use UTC. A new plan replaces your schedule from today and keeps your
                  results.
                </p>
              </div>
              <div className="en-row">
                <button type="button" className="quiet" onClick={() => set(0)}>
                  Back
                </button>
                <button disabled={busy} className="btn">
                  Generate week
                </button>
              </div>
            </div>
          </form>

          <div className="actionStrip">
            <Link href="/placement">Take adaptive placement test →</Link>
            <Link href="/learn/centre">Connect my centre →</Link>
          </div>
        </section>
      ) : (
        <div className="jLayout">
          <div className="jStack">
            {!dates.length ? (
              <section className="box">
                <h2>Plan your first week</h2>
                <p>Choose a pathway and set a daily goal to see your activities here.</p>
                <button className="btn" onClick={() => switchView('Study plan')}>
                  Build a study plan
                </button>
              </section>
            ) : (
              <>
                <section className="box jWeek">
                  <div className="jBetween">
                    <h2>
                      {dateLabel(dates[0])} – {dateLabel(dates[dates.length - 1])}
                    </h2>
                    <small>
                      {done} of {d.plan.length} done
                    </small>
                  </div>
                  <div className="weekMeter jDays">
                    {dates.map((day) => {
                      const tasks = d.plan.filter((t) => t.day === day);
                      return (
                        <a
                          key={day}
                          href={'#day-' + day}
                          aria-current={day === selected ? 'date' : undefined}
                          onClick={(e) => {
                            e.preventDefault();
                            pickDay(day);
                          }}
                        >
                          <small>
                            {day === current
                              ? 'Today'
                              : new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', {
                                  weekday: 'short',
                                  timeZone: 'UTC',
                                })}
                          </small>
                          <b>{Number(day.slice(-2))}</b>
                          <small>
                            {tasks.filter((t) => t.state === 'Done').length}/{tasks.length}
                          </small>
                        </a>
                      );
                    })}
                  </div>
                </section>
                {dates
                  .filter((day) => day === selected)
                  .map((day) => (
                    <section className="box calendarDay daySheet" id={'day-' + day} key={day}>
                      <h2>
                        {day === today() ? 'Today · ' : ''}
                        {new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'short',
                          timeZone: 'UTC',
                        })}{' '}
                        <small>
                          {d.plan
                            .filter((t) => t.day === day && t.state !== 'Skipped')
                            .reduce((sum, t) => sum + t.minutes, 0)}{' '}
                          min
                        </small>
                      </h2>
                      {d.plan
                        .filter((t) => t.day === day)
                        .map((t) => (
                          <div
                            className="agendaTask"
                            data-skill={skills.find((skill) => t.skill.includes(skill))}
                            key={t.uid}
                          >
                            <Tasks tasks={[t]} />
                            {t.state !== 'Done' && (
                              <details>
                                <summary aria-label={'Manage ' + t.name}>•••</summary>
                                <form
                                  className="en-row"
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    run({
                                      action: 'change',
                                      uid: t.uid,
                                      state: 'Planned',
                                      day: new FormData(e.currentTarget).get('day'),
                                    });
                                  }}
                                >
                                  <label>
                                    Move to
                                    <input
                                      name="day"
                                      type="date"
                                      min={today()}
                                      defaultValue={day < today() ? today() : day}
                                      required
                                    />
                                  </label>
                                  <button disabled={busy} className="quiet">
                                    Reschedule
                                  </button>
                                  {t.state === 'Planned' && (
                                    <button
                                      disabled={busy}
                                      type="button"
                                      className="quiet"
                                      onClick={() =>
                                        run({ action: 'change', uid: t.uid, day, state: 'Skipped' })
                                      }
                                    >
                                      Skip
                                    </button>
                                  )}
                                </form>
                              </details>
                            )}
                          </div>
                        ))}
                    </section>
                  ))}

                {history.length > 0 && (
                  <section className="box">
                    <h2>Earlier this week</h2>
                    {history.map((t) => (
                      <div key={t.uid} className="jBetween">
                        <span>{t.name}</span>
                        <small>{dateLabel(t.day)}</small>
                      </div>
                    ))}
                  </section>
                )}
              </>
            )}
          </div>
          <div className="jStack">
            {d.configured && (
              <section className="box jGoal">
                <h2>
                  <Target size={19} /> Daily goal
                </h2>
                <div className="jRing">
                  <svg viewBox="0 0 120 120" aria-hidden="true">
                    <circle cx="60" cy="60" r="54" />
                    <circle
                      cx="60"
                      cy="60"
                      r="54"
                      pathLength="100"
                      strokeDasharray={percent + ' 100'}
                    />
                  </svg>
                  <strong>{elapsed}</strong>
                  <small>of {g.minutes} min</small>
                </div>
                <div className="jBetween">
                  <span>Weekly activities</span>
                  <b>
                    {done}/{d.plan.length}
                  </b>
                </div>
                <progress
                  aria-label="Weekly activities completed"
                  value={done}
                  max={d.plan.length || 1}
                />
                <Link href="/learn/progress">View progress →</Link>
              </section>
            )}
            <section className="box jCoach">
              <h2>
                <Sparkles size={19} /> Tutor insight
              </h2>
              {coach ? (
                <Insight />
              ) : (
                <>
                  <p>
                    {d.weak
                      ? 'Your recent results suggest working on ' + d.weak + '.'
                      : 'Complete a graded activity to get a recommendation based on your answers.'}
                  </p>
                  <Link href="/learn/tutor">Talk to your tutor →</Link>
                </>
              )}
            </section>
          </div>
        </div>
      )}
      {d.audio && (
        <section className="box">
          <small>
            Pronunciation revision · {d.audio.due ? 'Due today' : 'Complete'} · {d.audio.day}
          </small>
          <AudioResult report={d.audio.report} />
          <Link className="go" href={destination(d.audio.ref)}>
            {`${d.audio.due ? 'Retry recording' : 'Read again'} →`}
          </Link>
        </section>
      )}
    </div>
  );
}
export function Notebook({
  notes,
}: {
  notes: { id: number; entry: Mark; misses: number; day: string; resolved: boolean }[];
}) {
  const { run, busy, status } = useSave();
  return (
    <>
      <StudioHeader title="Mistake Notebook" label="Review & retry">
        Retry missed questions to clear them. Review language feedback after submitting a draft.
        Your most repeated open items come first.
      </StudioHeader>
      {status}
      <div className="actionStrip">
        <b>{notes.filter((n) => !n.resolved).length} to review on this page</b>
        <Link href="/learn/practice">Start a practice set →</Link>
      </div>
      {notes.map(({ id, entry: r, misses, day, resolved }) => (
        <details className="box correction" key={id}>
          <summary>
            <b>{r.name}</b>
            <small>
              {r.skill} · {misses} {misses === 1 ? 'attempt' : 'attempts'} · {day} ·{' '}
              {resolved ? 'Reviewed' : 'Due'}
            </small>
          </summary>
          <p>{r.prompt}</p>
          <Feedback r={r} />
          <div className="en-row">
            <Link className="go" href={destination(r.id)}>
              Retry
            </Link>
            {!resolved && r.review && (
              <button
                className="quiet"
                disabled={busy}
                onClick={() => run({ action: 'archive', item: id })}
              >
                Mark feedback reviewed
              </button>
            )}
          </div>
        </details>
      ))}
    </>
  );
}
export function Words({
  cards,
  target,
  seen,
}: {
  cards: { id: number; card: Word; due: boolean; run: number; next: string }[];
  target: number;
  seen: number;
}) {
  const { run, busy, status } = useSave(),
    [dueOnly, toggleDue] = useState(false),
    [filter, set] = useState(''),
    [edit, choose] = useState<Word>();
  return (
    <>
      <StudioHeader title="Vocabulary" label="Daily revision">
        Save a word and its meaning. Read the meaning on the card, then type the word from memory.
      </StudioHeader>
      <div className="bar">
        <b>
          {seen} of {target} words practised today
        </b>
        <span>{cards.filter((t) => t.due).length} ready to review on this page</span>
      </div>
      <progress
        className="wordMeter"
        aria-label="Daily words"
        max={target}
        value={Math.min(target, seen)}
      />
      <details className="box wordBuilder" open={!!edit || !cards.length}>
        <summary>
          {edit ? 'Edit your card' : cards.length ? 'Add a word' : 'Create your first flashcard'}
        </summary>
        <form
          key={edit?.word}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            run({ action: 'word', ...Object.fromEntries(new FormData(form)) }, () => {
              form.reset();
              choose(undefined);
            });
          }}
        >
          <div className="en-split">
            <label>
              Word
              <input
                placeholder="e.g. borrow"
                required
                name="word"
                maxLength={70}
                defaultValue={edit?.word}
              />
            </label>
            <label>
              Meaning in your own words
              <input
                name="meaning"
                required
                maxLength={200}
                placeholder="Take something and return it later"
                defaultValue={edit?.meaning}
              />
            </label>
          </div>
          <details>
            <summary>Optional examples and notes</summary>
            <div className="en-split">
              {(
                [
                  ['pos', 'Part of speech'],
                  ['synonyms', 'Synonyms'],
                  ['opposites', 'Antonyms'],
                  ['phrase', 'Collocation'],
                  ['example', 'Example in context'],
                  ['collection', 'Collection'],
                  ['notes', 'My notes'],
                ] as const
              ).map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input name={name} maxLength={200} defaultValue={edit?.[name]} />
                </label>
              ))}
              <label>
                Level
                <select name="level" defaultValue={edit?.level || 'Level not set'}>
                  <option value="Level not set">Level not set</option>
                  {bands.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            </div>
          </details>
          <button disabled={busy} className="btn">
            Save word
          </button>
        </form>
      </details>
      {!!cards.length && (
        <div className="actionStrip">
          <button className="quiet" aria-pressed={dueOnly} onClick={() => toggleDue(!dueOnly)}>
            {dueOnly ? 'Show all words' : 'Due only'}
          </button>
          <label>
            Filter by word or collection
            <input type="search" value={filter} onChange={(e) => set(e.target.value)} />
          </label>
        </div>
      )}
      {dueOnly && !cards.some((c) => c.due) && <p>No reviews due on this page.</p>}
      {status}
      {cards
        .filter((t) => !dueOnly || t.due)
        .filter((t) =>
          (t.card.word + ' ' + t.card.collection).toLowerCase().includes(filter.toLowerCase()),
        )
        .map(({ card: c, id, due, run: series, next }) => (
          <section key={id} className="box">
            <small>
              {c.level} · {c.collection && c.collection + ' · '}
              {series} correct in a row · {due ? 'Due now' : 'Next ' + next}
            </small>
            <h2>{c.meaning}</h2>
            {due && (
              <form
                className="en-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  run({
                    action: 'recall',
                    item: id,
                    answer: new FormData(e.currentTarget).get('answer'),
                  });
                }}
              >
                <label>
                  Recall the word
                  <input required name="answer" autoComplete="off" />
                </label>
                <button disabled={busy} className="btn">
                  Check
                </button>
              </form>
            )}
            <details>
              <summary>Show word and notes</summary>
              <h3>
                {c.word} · {c.pos}
              </h3>
              <p>{c.example}</p>
              <p>{[c.phrase, c.synonyms, c.opposites, c.notes].filter(Boolean).join(' · ')}</p>
              <div className="en-row">
                <button
                  className="quiet"
                  onClick={() => {
                    choose(c);
                    window.scrollTo(0, 0);
                  }}
                >
                  Edit
                </button>
                {
                  <button
                    className="quiet"
                    onClick={() => {
                      speakBrowser(c.word, {
                        accent: 'en-US',
                        rate: 0.92,
                        onError: () => alert('Speech playback unavailable.'),
                      });
                    }}
                  >
                    Listen
                  </button>
                }
              </div>
            </details>
          </section>
        ))}
    </>
  );
}
