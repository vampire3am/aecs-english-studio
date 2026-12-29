import { AudioResult } from './AudioResult';
import Insight from './Insight';
import Link from 'next/link';
import {
  BookOpen,
  PenLine,
  Headphones,
  Mic,
  ArrowRight,
  Layers,
  Flame,
  Clock3,
  SlidersHorizontal,
  Check,
  Zap,
  Sparkles,
} from 'lucide-react';
import { skills, today, type Panel, type DayTask } from '@/data/journey';
export function Tasks({ tasks }: { tasks: DayTask[] }) {
  return tasks.map((t) => (
    <div key={t.uid} className="line bar routeStop" data-state={t.state}>
      <span>
        {t.state === 'Done' ? (
          <Check />
        ) : t.skill.includes('Listening') ? (
          <Headphones />
        ) : t.skill.includes('Speaking') ? (
          <Mic />
        ) : t.skill.includes('Writing') ? (
          <PenLine />
        ) : (
          <BookOpen />
        )}
      </span>
      <div>
        <h3>{t.name}</h3>
        <small>
          {t.skill} · {t.minutes} min · {t.state}
        </small>
      </div>
      {t.state === 'Planned' && t.day <= today() && (
        <Link className="quiet" href={destination(t.ref)}>
          Start →
        </Link>
      )}
    </div>
  ));
}
export function destination(ref: string) {
  if (ref.startsWith('rehearsal:')) {
    const [, path, level] = ref.split(':');
    return '/learn/rehearsal?path=' + encodeURIComponent(path) + '&level=' + level;
  }
  return ref === 'words' || ref === 'notebook'
    ? '/learn/' + ref
    : '/learn/practice?item=' + encodeURIComponent(ref);
}
export default function Overview({
  data: d,
  progress = false,
}: {
  data: Panel;
  progress?: boolean;
}) {
  const { goal: g } = d,
    now = today(),
    tasks = d.plan.filter((t) => t.day <= now && t.state === 'Planned'),
    next = tasks.find((t) => d.weak && t.skill.endsWith(d.weak)) || tasks[0],
    focus = d.stats.find((a) => a.skill === d.weak),
    evidence = focus?.total
      ? focus.points + ' of ' + focus.total + ' objective points earned'
      : focus?.rubric + ' / 4 across ' + focus?.graded + ' AI text reviews',
    points = d.stats.reduce((s, a) => s + a.points, 0),
    total = d.stats.reduce((s, a) => s + a.total, 0);
  return (
    <>
      <header className="helloRow">
        <div>
          <h1>{progress ? 'My progress' : 'Hello, ' + d.name.split(' ')[0] + '.'}</h1>
          <p>
            {g.path} <span>·</span>{' '}
            {d.band
              ? 'Placement estimate ' + d.band
              : g.level + (d.configured ? ' self-estimate' : ' starting level')}
            {g.target ? ' → ' + g.target : ''}
            {g.date ? ' · Exam ' + g.date : ''}
          </p>
        </div>
        <div className="personal">
          <Link href="/learn/progress" title="Consecutive practice days">
            <Flame />
            {d.streak}
            <span>day{d.streak === 1 ? '' : 's'}</span>
          </Link>
          <Link href="/learn/resources" title="Experience earned in workshops">
            <Zap />
            {d.xp} XP
          </Link>
          <Link href="/account" aria-label="My account">
            {d.name.trim().charAt(0).toUpperCase()}
          </Link>
        </div>
      </header>
      <div className="overviewGrid">
        <div className="flightColumn">
          {!progress ? (
            <section className="flightLesson">
              <h2>
                {d.errors ? 'Revisit a missed question' : next?.name || 'Choose a fresh challenge'}
              </h2>
              <p>
                {d.errors
                  ? d.errors + ' correction' + (d.errors === 1 ? '' : 's') + ' to review.'
                  : next && d.weak && next.skill.endsWith(d.weak)
                    ? 'Focus on ' + d.weak + ' · ' + evidence + '.'
                    : !next
                      ? 'You’re caught up. Try something new.'
                      : d.configured
                        ? 'Selected for your study goal.'
                        : 'Start with a short practice activity.'}
              </p>
              <div className="flightMeta">
                <BookOpen />
                {d.errors ? 'Mistake Notebook' : next?.skill || 'Mixed practice'}
                {!d.errors && next && (
                  <>
                    <Clock3 />
                    {next.minutes} min
                  </>
                )}
              </div>
              <Link
                className="go"
                href={
                  d.errors ? '/learn/notebook' : next ? destination(next.ref) : '/learn/practice'
                }
              >
                Start practice <ArrowRight />
              </Link>
            </section>
          ) : (
            <section className="box">
              <h2>Last seven days</h2>
              <div className="resultStrip">
                <div>
                  <strong>{d.studied}</strong>Activities
                </div>
                <div>
                  <strong>{Math.floor(d.seconds / 60)}m</strong>Practice time
                </div>
                <div>
                  <strong>{total ? Math.round((points * 100) / total) + '%' : '—'}</strong>Objective
                  accuracy
                </div>
              </div>
            </section>
          )}
          <section className="box dayList">
            <div className="bar">
              <h2>
                {progress
                  ? 'Recent results'
                  : d.configured
                    ? 'Today’s plan'
                    : 'Suggested activities'}
              </h2>
              <Link href={progress ? '/history' : '/learn/plan'}>
                {`${progress ? 'Full history' : d.configured ? 'This week' : 'Set up my plan'} →`}
              </Link>
            </div>
            {progress ? (
              d.recent.length ? (
                d.recent.map((t, i) => (
                  <div className="line bar" key={i}>
                    <div>
                      {t.title}
                      <br />
                      <small>{t.day}</small>
                    </div>
                    <b>{t.score}</b>
                  </div>
                ))
              ) : (
                <p>Finish an activity to see your results.</p>
              )
            ) : (
              <>
                <Tasks
                  tasks={d.plan.filter((t) => {
                    if (!(t.day === now || (t.day < now && t.state === 'Planned'))) return false;
                    if (!d.errors && next && tasks.length > 1 && t.uid === next.uid) return false;
                    return true;
                  })}
                />
                {!tasks.length && <p>No outstanding activities today.</p>}
                {tasks.some((t) =>
                  d.stats.some((a) => t.skill.endsWith(a.skill) && (a.total || a.graded)),
                ) && <Insight />}
              </>
            )}
          </section>
        </div>
        <div className="flightColumn">
          <section className="box rhythm">
            <div className="bar">
              <h2>Daily goal</h2>
              <Link aria-label="Edit goals" href="/learn/plan">
                <SlidersHorizontal />
              </Link>
            </div>
            <div className="goalDial">
              <svg viewBox="0 0 110 110" aria-hidden="true">
                <circle cx="55" cy="55" r="46" />
                <circle
                  cx="55"
                  cy="55"
                  r="46"
                  pathLength="100"
                  strokeDasharray={
                    Math.min(100, (d.todaySeconds * 100) / (g.minutes * 60)) + ' 100'
                  }
                />
              </svg>
              <div>
                <strong>
                  {Math.floor(d.todaySeconds / 60)}
                  <small> / {g.minutes}</small>
                </strong>
                <small>minutes</small>
              </div>
            </div>
            <p>
              {d.todaySeconds >= g.minutes * 60
                ? 'Daily goal reached'
                : Math.ceil(g.minutes - d.todaySeconds / 60) + ' min left today'}
            </p>
            <div className="bar">
              <b>Last 7 days</b>
              <small>
                {d.activeDays.length} of {g.days} study days
              </small>
            </div>
            <div className="days">
              {Array.from({ length: 7 }, (_, i) => {
                const date = new Date(Date.parse(now) - (6 - i) * 86400000),
                  iso = date.toISOString().slice(0, 10),
                  active = d.activeDays.includes(iso);
                return (
                  <div
                    key={iso}
                    title={iso + (active ? ' · Practised' : ' · No activity')}
                    data-current={i === 6}
                    data-active={active}
                  >
                    <span>
                      {date.toLocaleDateString('en', { weekday: 'narrow', timeZone: 'UTC' })}
                    </span>
                    <b>{active ? <Check /> : date.getUTCDate()}</b>
                  </div>
                );
              })}
            </div>
          </section>
          <Link href="/learn/tutor" className="askCard">
            <Sparkles />
            <div>
              <b>AI English Tutor</b>
              <small>Ask a question or get feedback</small>
            </div>
            <ArrowRight />
          </Link>
          <div className="box milestones">
            <h2>Milestones</h2>
            {[
              [BookOpen, 'First activity', d.completed.length, 1],
              [Flame, 'Three days in a row', d.streak, 3],
              [Layers, 'Word collector', d.learned, 10],
            ].map(([Symbol, title, n, target]) => {
              const Icon = Symbol as typeof Flame;
              return (
                <div key={String(title)} data-met={Number(n) >= Number(target)}>
                  <Icon />
                  <span>{String(title)}</span>
                  {Number(n) >= Number(target) ? (
                    <Check />
                  ) : (
                    <small>
                      {String(n)} / {String(target)}
                    </small>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="bar practiceTitle">
        <h2>Practice by skill</h2>
        <Link href="/learn/practice">Practice Centre →</Link>
      </div>
      <div className="stats skillTiles">
        {skills.map((s, i) => {
          const Icon = [BookOpen, PenLine, Headphones, Mic][i],
            a = d.stats.find((v) => v.skill === s);
          return (
            <section key={s} className="box">
              <div className="bar">
                <Icon />
                <Link
                  href={
                    '/learn/practice?skill=' +
                    s +
                    '&path=' +
                    encodeURIComponent(g.path) +
                    (['General English', 'CEFR'].includes(g.path) ? '&level=' + g.level : '')
                  }
                >
                  {s} ↗
                </Link>
              </div>
              <progress
                aria-label={s + ' performance'}
                max={1}
                value={a?.total ? a.points / a.total : (a?.rubric || 0) / 4}
              />
              <strong>
                {a?.total
                  ? Math.round((100 * a.points) / a.total) + '%'
                  : a?.rubric != null
                    ? a.rubric + ' / 4'
                    : '—'}
              </strong>
              <small>
                {a?.total
                  ? 'Accuracy · ' + a.count + (a.count === 1 ? ' activity' : ' activities')
                  : (a?.graded
                      ? a.graded + (a.graded === 1 ? ' AI text review · ' : ' AI text reviews · ')
                      : 'No grade yet · ') +
                    (a?.count || 0) +
                    ' completed'}
                {a?.change != null && (
                  <span className="block">
                    {a.change > 0 ? '+' : ''}
                    {a.change} rubric points vs last week
                  </span>
                )}
                {a?.trend != null && (
                  <span className="block">
                    {a.trend > 0 ? '+' : ''}
                    {a.trend} pp vs last week
                  </span>
                )}
              </small>
            </section>
          );
        })}
      </div>
      <details className="box statsFold" open={progress}>
        <summary>Practice summary</summary>{' '}
        {d.audio && (
          <>
            <small>Latest recording · {d.audio.day}</small>
            <AudioResult report={d.audio.report} />
            <Link href={destination(d.audio.ref)}>
              {d.audio.due ? 'Retry pronunciation' : 'Read again'} →
            </Link>
          </>
        )}
        <p>
          Today · {Math.floor(d.todaySeconds / 60)}m {d.todaySeconds % 60}s elapsed of {g.minutes}{' '}
          min target
        </p>
        <progress
          aria-label="Daily assessment time"
          max={g.minutes * 60}
          value={Math.min(g.minutes * 60, d.todaySeconds)}
          style={{ width: '100%', accentColor: '#225be7' }}
        />
        <p>Scores describe submitted work. Speaking text reviews exclude pronunciation.</p>
        {d.configured && (
          <p>
            Plan progress · {d.plan.filter((t) => t.state === 'Done').length} of {d.plan.length}{' '}
            tasks
          </p>
        )}
        <p>
          Course criteria met ·{' '}
          {d.passed.filter((id) => id.startsWith('unit') || id.startsWith('module')).length}{' '}
          exercises
        </p>
        {[
          ['Elapsed time · 7 days', Math.floor(d.seconds / 60) + 'm ' + (d.seconds % 60) + 's'],
          ['Activities · 7 days', d.studied],
          ['Tutor replies · 7 days', d.tutorReplies],
          ['Objective accuracy', total ? Math.round((points * 100) / total) + '%' : 'No attempts'],
          ['Words recalled', d.learned],
          ['Reviews due', d.due],
        ].map(([key, val]) => (
          <div key={key} className="line bar">
            <small>{key}</small>
            <b>{val}</b>
          </div>
        ))}
      </details>
      {!progress && (
        <>
          <Link href="/learn/progress">Recent results and progress →</Link>
          {d.recent.slice(0, 3).map((r, i) => (
            <p key={i}>
              {r.day} · {r.title} · {r.score}
            </p>
          ))}
        </>
      )}
    </>
  );
}
