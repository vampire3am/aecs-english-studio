import type { classFeed } from '@/lib/centre';
import { AudioResult } from './AudioResult';
import Link from 'next/link';
import {
  BookOpen,
  PenLine,
  Headphones,
  Mic,
  ArrowRight,
  Flame,
  SlidersHorizontal,
  Check,
  Zap,
  Sparkles,
  Target,
  Compass,
  ChevronRight,
  NotebookPen,
  Layers,
} from 'lucide-react';
import { skills, today, shift, type Panel, type DayTask } from '@/data/journey';
import { evaluateSkillMastery, formatDuration } from '@/lib/mastery';
import Insight from './Insight';
import { WordPreview } from './OverviewInteractive';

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

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (parts[0]?.[0] || 'A').toUpperCase();
}

export default function Overview({
  data: d,
  progress = false,
  groups = [],
}: {
  data: Panel;
  progress?: boolean;
  groups?: Awaited<ReturnType<typeof classFeed>>;
}) {
  const { goal: g } = d,
    now = today(d.timeZone),
    tasks = d.plan.filter((t) => t.day <= now && t.state === 'Planned'),
    next = tasks.find((t) => d.weak && t.skill.endsWith(d.weak)) || tasks[0],
    accuracyPct = d.weeks.at(-1)?.accuracy,
    donePlan = d.plan.filter((t) => t.state === 'Done').length,
    dailyPct = Math.min(100, Math.floor((d.todaySeconds * 100) / Math.max(60, g.minutes * 60))),
    ringDash = dailyPct + ' 100',
    firstName = d.name.trim().split(' ')[0] || 'Learner',
    initials = getInitials(d.name),
    skillQueryPrefix =
      '&path=' +
      encodeURIComponent(g.path) +
      (['General English', 'CEFR'].includes(g.path) ? '&level=' + g.level : ''),
    todayLabel = new Date(now + 'T00:00:00Z').toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });

  if (progress) {
    return (
      <>
        <header className="helloRow">
          <div>
            <h1>My progress</h1>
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
              {initials}
            </Link>
          </div>
        </header>

        <section className="box weeklyHistory">
          <h2>Practice trend</h2>
          <p>
            Objective accuracy across four seven-day periods. Activity counts include written and
            spoken submissions.
          </p>
          <div className="weekBars">
            {d.weeks.map((w) => (
              <div key={w.start}>
                <small>From {w.start}</small>
                <strong>{w.accuracy == null ? '—' : w.accuracy + '%'}</strong>
                {w.accuracy != null && <progress max={100} value={w.accuracy} />}
                <small>{w.attempts} completed</small>
              </div>
            ))}
          </div>
        </section>
        <div className="overviewGrid">
          <div className="flightColumn">
            <section className="box">
              <h2>Last seven days</h2>
              <div className="resultStrip">
                <div>
                  <strong>{d.studied}</strong>Activities
                </div>
                <div>
                  <strong>{formatDuration(d.seconds)}</strong>Practice time
                </div>
                <div>
                  <strong>{accuracyPct != null ? accuracyPct + '%' : '—'}</strong>Objective accuracy
                </div>
              </div>
            </section>
            <section className="box dayList">
              <div className="bar">
                <h2>Recent results</h2>
                <Link href="/history">Full history →</Link>
              </div>
              {d.recent.length ? (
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
                  <circle cx="55" cy="55" r="46" pathLength="100" strokeDasharray={ringDash} />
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
          </div>
        </div>

        <div className="bar practiceTitle">
          <h2>Skill progress</h2>
          <Link href="/learn/practice">Practice Centre →</Link>
        </div>
        <div className="stats skillTiles">
          {skills.map((s, i) => {
            const Icon = [BookOpen, PenLine, Headphones, Mic][i];
            const scopedBuckets = d.stats.filter((v) => v.skill === s);
            const matchingLevel =
              scopedBuckets.find((v) => v.level === g.level && v.path === g.path) ||
              scopedBuckets.find((v) => v.level === g.level) ||
              scopedBuckets[0];
            const m = matchingLevel
              ? evaluateSkillMastery({
                  attempts: matchingLevel.count,
                  points: matchingLevel.points,
                  total: matchingLevel.total,
                  distinctDays: matchingLevel.days ?? 1,
                  rubric: matchingLevel.rubric,
                })
              : null;
            return (
              <section key={s} className="box">
                <div className="bar">
                  <Icon />
                  <Link href={'/learn/practice?skill=' + s + skillQueryPrefix}>
                    {s} {matchingLevel?.level ? `(${matchingLevel.level})` : ''} ↗
                  </Link>
                </div>
                <progress
                  aria-label={s + ' performance'}
                  max={1}
                  value={
                    m?.enoughPractice && matchingLevel?.total
                      ? matchingLevel.points / matchingLevel.total
                      : m?.enoughPractice && matchingLevel?.rubric != null
                        ? matchingLevel.rubric / 4
                        : 0
                  }
                />
                <strong>
                  {m
                    ? m.enoughPractice
                      ? m.statusLabel
                      : `${matchingLevel?.count || 0} of 10`
                    : '—'}
                </strong>
                <small>
                  {m ? (
                    <>
                      {matchingLevel?.path ? `${matchingLevel.path} · ` : ''}
                      {matchingLevel?.graded
                        ? `${matchingLevel.graded} ${matchingLevel.graded === 1 ? 'AI text review' : 'AI text reviews'} · `
                        : ''}
                      {m.statusLabel}
                    </>
                  ) : (
                    'Not enough practice yet (0 of 10)'
                  )}
                </small>
              </section>
            );
          })}
        </div>

        <details className="box statsFold" open>
          <summary>Practice summary</summary>
          {d.audio && (
            <>
              <small>Latest recording · {d.audio.day}</small>
              <AudioResult report={d.audio.report} />
              <Link href={destination(d.audio.ref)}>
                {d.audio.due ? 'Retry pronunciation' : 'Read again'} →
              </Link>
            </>
          )}
          {d.configured && (
            <p>
              Plan progress · {donePlan} of {d.plan.length} tasks
            </p>
          )}
          <p>
            Course criteria met ·{' '}
            {d.passed.filter((id) => id.startsWith('unit') || id.startsWith('module')).length}{' '}
            exercises
          </p>
          {[
            ['Elapsed time · 7 days', formatDuration(d.seconds)],
            ['Activities · 7 days', d.studied],
            ['Tutor replies · 7 days', d.tutorReplies],
            [
              'Objective accuracy · 7 days',
              accuracyPct != null ? accuracyPct + '%' : 'No attempts',
            ],
            ['Words recalled', d.learned],
            ['Reviews due', d.due],
          ].map(([key, val]) => (
            <div key={key} className="line bar">
              <small>{key}</small>
              <b>{val}</b>
            </div>
          ))}
        </details>
      </>
    );
  }

  const completed = d.plan.filter((t) => t.day === now && t.state === 'Done').slice(-2);
  const remaining = [...completed, ...tasks.filter((t) => t !== next).slice(0, 3)];
  const assignment = groups.flatMap((g) => g.tasks).find((t) => !t.submission);
  const meeting = groups.flatMap((g) => g.sessions).sort((a, b) => a.date.localeCompare(b.date))[0];
  return (
    <div className="summit">
      <header className="summitHead">
        <div>
          <h1>
            {d.studied ? 'Welcome back' : 'Hello'}, {firstName}.
          </h1>
          <span className="dateStamp">
            {todayLabel} · {g.level} English · {g.path} {g.target}
          </span>
        </div>
        <div className="scoreBar">
          <Link href="/learn/progress" title="Consecutive study days">
            <Flame />
            {d.streak} <span>day streak</span>
          </Link>
          <Link
            href="/learn/resources"
            title="Earn 10 XP per submitted practice answer, plus workshop rewards"
          >
            <Zap />
            {d.xp} XP
          </Link>
          <Link href="/account" aria-label="My account">
            {initials}
          </Link>
        </div>
      </header>
      <div className="summitGrid">
        <section className="summitHero">
          <div className="summitLabel">
            <Compass size={16} />
            {next ? 'Up next' : 'Free practice'}
          </div>
          <h2>{next?.name || 'Choose your focus'}</h2>
          <p>
            {next ? next.skill + ' · ' + next.minutes + ' min · ' : ''}
            {g.path}
            {!next?.skill.startsWith(g.level) &&
              ['General English', 'CEFR'].includes(g.path) &&
              ' · ' + g.level}
          </p>
          {next && d.weak && next.skill.endsWith(d.weak) && (
            <p>Your recent results suggest more practice in {d.weak.toLowerCase()}.</p>
          )}
          <Link href={next ? destination(next.ref) : '/learn/practice'}>
            {next ? 'Start activity' : 'Open practice'}
            <ArrowRight />
          </Link>
        </section>
        <section className="sheet daily">
          <div className="sheetTop">
            <h2>Daily goal</h2>
            <Link href="/learn/plan" aria-label="Edit daily goal">
              <SlidersHorizontal />
            </Link>
          </div>
          <div className="meterLine">
            <svg viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="34" />
              <circle cx="40" cy="40" r="34" pathLength="100" strokeDasharray={ringDash} />
            </svg>
            <Target aria-hidden="true" />
            <div>
              <strong>
                {Math.floor(d.todaySeconds / 60)} <small>/ {g.minutes} min</small>
              </strong>
              <p>
                {dailyPct === 100
                  ? 'Goal reached'
                  : Math.ceil(g.minutes - d.todaySeconds / 60) +
                    (g.minutes - d.todaySeconds / 60 <= 1 ? ' minute to go' : ' minutes to go')}
              </p>
            </div>
          </div>
          <div className="weekStrip">
            {Array.from({ length: 7 }, (_, i) => {
              const iso = shift(now, i - 6),
                date = new Date(iso),
                active = d.activeDays.includes(iso);
              return (
                <div
                  key={iso}
                  aria-current={i === 6 ? 'date' : undefined}
                  title={iso + (active ? ' · Practised' : ' · No activity')}
                >
                  <span>
                    {date.toLocaleDateString('en', { weekday: 'narrow', timeZone: 'UTC' })}
                  </span>
                  <b>{active ? <Check aria-label="Practised" /> : date.getUTCDate()}</b>
                </div>
              );
            })}
          </div>
        </section>
        <section className="sheet nextTasks">
          <div className="sheetTop">
            <h2>{d.configured ? 'Today’s plan' : 'Suggested activities'}</h2>
            <Link href="/learn/plan">
              {d.configured ? 'View week' : 'Set goals'} <ArrowRight />
            </Link>
          </div>
          {!d.configured && (
            <p className="starterLinks">
              Unsure of your level? <Link href="/lab">Check your starting point →</Link>
            </p>
          )}
          {assignment && (
            <Link href={'/learn/centre#work-' + assignment.id} className="studyRow">
              <span className="skillMark">
                <NotebookPen />
              </span>
              <div>
                <strong>{assignment.kind} assignment</strong>
                <small>From your centre · Submit response</small>
              </div>
              <ChevronRight />
            </Link>
          )}
          {remaining.length ? (
            remaining.map((t) => {
              const Icon = t.state === 'Done' ? Check : skillIcon(t.skill);
              return (
                <Link
                  key={t.uid}
                  className="studyRow"
                  data-state={t.state}
                  href={destination(t.ref)}
                >
                  <span className="skillMark" data-skill={t.skill}>
                    <Icon />
                  </span>
                  <div>
                    <strong>{t.name}</strong>
                    <small>
                      {t.skill} · {t.minutes} min {t.state === 'Done' ? '· Completed' : ''}
                    </small>
                  </div>
                  <ChevronRight />
                </Link>
              );
            })
          ) : (
            <Link className="studyRow" href="/learn/course">
              <span className="skillMark">
                <BookOpen />
              </span>
              <div>
                <strong>Learn English</strong>
                <small>Choose a level and module</small>
              </div>
              <ChevronRight />
            </Link>
          )}
        </section>
        <section className="sheet focus">
          <div className="sheetTop">
            <h2>Skill progress</h2>
            <Link href="/learn/practice" aria-label="All practice">
              <ArrowRight />
            </Link>
          </div>
          {skills.map((s) => {
            const Icon = skillIcon(s),
              a = d.stats.find((v) => v.skill === s);
            return (
              <Link
                key={s}
                className="studyRow"
                href={'/learn/practice?skill=' + s + skillQueryPrefix}
              >
                <span className="skillMark" data-skill={s}>
                  <Icon />
                </span>
                <div>
                  <strong>{s}</strong>
                  {a?.total || a?.rubric != null ? (
                    <progress
                      aria-label={s + ' performance'}
                      max={1}
                      value={a.total ? a.points / a.total : (a.rubric || 0) / 4}
                    />
                  ) : null}
                  {a?.total ? (
                    <small>Accuracy · {Math.round((100 * a.points) / a.total)}%</small>
                  ) : a?.rubric != null ? (
                    <small>Review · {a.rubric}/4</small>
                  ) : null}
                </div>
                <ChevronRight />
              </Link>
            );
          })}
        </section>
        <section className="sheet review">
          <div className="sheetTop">
            <h2>Review</h2>
            <Link href="/learn/progress">
              Progress <ArrowRight />
            </Link>
          </div>
          <Link href="/learn/notebook" className="studyRow">
            <span className="skillMark">
              <NotebookPen />
            </span>
            <div>
              <strong>Mistake notebook</strong>
              <small>{d.errors ? d.errors + ' to review' : 'No outstanding corrections'}</small>
            </div>
            <ChevronRight />
          </Link>
          <Link href="/learn/words" className="studyRow">
            <span className="skillMark" data-skill="Listening">
              <Layers />
            </span>
            <div>
              <strong>Vocabulary</strong>
              <small>{d.due ? d.due + ' due for review' : 'Open your word deck'}</small>
            </div>
            <ChevronRight />
          </Link>
          {!!d.vocabPreview?.length && <WordPreview items={d.vocabPreview} />}
        </section>
        <section className="sheet summitCoach">
          {groups.length > 0 && (
            <div className="classCard">
              <h2>My Centre</h2>
              <p>
                {groups[0].school} · {groups[0].mentor}
              </p>
              {meeting && (
                <p>
                  {new Date(meeting.date).toUTCString()} · {meeting.details}
                </p>
              )}
              <Link href="/learn/centre">
                View classes <ArrowRight />
              </Link>
            </div>
          )}
          <Sparkles />
          <h2>AI English Tutor</h2>
          <p>Ask about a tricky sentence or practise a conversation.</p>
          <Link href="/learn/tutor">
            Ask the tutor <ArrowRight />
          </Link>
          {!!d.recent.length && <Insight />}
        </section>
      </div>
    </div>
  );
}

function skillIcon(skill: string) {
  if (skill.includes('Writing')) return PenLine;
  if (skill.includes('Listening')) return Headphones;
  if (skill.includes('Speaking')) return Mic;
  return BookOpen;
}
