import { AudioResult } from './AudioResult';
import Insight from './Insight';
import Link from 'next/link';
import { BookOpen, PenLine, Headphones, Mic, ArrowRight } from 'lucide-react';
import { skills, today, type Panel, type DayTask } from '@/data/journey';
export function Tasks({ tasks }: { tasks: DayTask[] }) {
  return tasks.map((t) => (
    <div key={t.uid} className="line bar">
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
      <section className="skyPanel">
        <div className="bar">
          <span className="eyeline">
            {g.path} ·{' '}
            {d.band
              ? 'Placement estimate ' + d.band
              : g.level + (d.configured ? ' self-estimate' : ' starting level')}
          </span>
          <Link href="/learn/plan">{d.configured ? 'Edit goals' : 'Set up my plan'} →</Link>
        </div>
        <h1>{progress ? 'My progress' : 'Hello, ' + d.name.split(' ')[0] + '.'}</h1>
        <p>
          {g.target ? 'Target ' + g.target + ' · ' : ''}
          {g.date ? 'Exam ' + g.date + ' · ' : ''}
          {d.streak > 0 ? d.streak + '-day practice streak · ' : ''} {g.minutes} min per study day ·{' '}
          {g.days} days a week
        </p>
      </section>
      {!progress && (
        <section className="spot bar dailyPick">
          <div>
            <small>Your next best activity</small>
            <h2>
              {d.errors ? 'Revisit a missed question' : next?.name || 'Choose a fresh challenge'}
            </h2>
            <p>
              {d.errors
                ? d.errors === 1
                  ? 'One correction needs review.'
                  : d.errors + ' corrections need review.'
                : next && d.weak && next.skill.endsWith(d.weak)
                  ? 'Focus on ' + d.weak + ' · ' + evidence + '.'
                  : !next
                    ? 'No tasks due. Choose extra practice or refresh your plan.'
                    : d.configured
                      ? 'Based on your chosen focus and available time.'
                      : 'Start with a short sample or set your learning goals.'}
            </p>
          </div>
          <Link
            className="go"
            href={d.errors ? '/learn/notebook' : next ? destination(next.ref) : '/learn/practice'}
          >
            Start practice <ArrowRight />
          </Link>
          {tasks.some((t) =>
            d.stats.some((a) => t.skill.endsWith(a.skill) && (a.total || a.graded)),
          ) && <Insight />}
        </section>
      )}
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
      <div className="en-split">
        <section className="box mt-5!">
          <div className="bar">
            <h2>
              {progress ? 'Recent results' : d.configured ? 'Today’s plan' : 'Suggested activities'}
            </h2>
            <Link href={progress ? '/history' : '/learn/plan'}>
              {progress ? 'Full history' : 'This week'} →
            </Link>
          </div>
          {progress ? (
            d.recent.length ? (
              d.recent.map((t, i) => (
                <p key={i}>
                  {t.day} · {t.title} · {t.score}
                </p>
              ))
            ) : (
              <p>Finish an activity to see your results.</p>
            )
          ) : (
            <>
              <Tasks
                tasks={d.plan.filter(
                  (t) => t.day === now || (t.day < now && t.state === 'Planned'),
                )}
              />
              {!tasks.length && <p>No outstanding activities today.</p>}
            </>
          )}
        </section>
        <section className="box mt-5!">
          <h2>Practice summary</h2>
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
            [
              'Objective accuracy',
              total ? Math.round((points * 100) / total) + '%' : 'No attempts',
            ],
            ['Words recalled', d.learned],
            ['Reviews due', d.due],
          ].map(([key, val]) => (
            <div key={key} className="line bar">
              <small>{key}</small>
              <b>{val}</b>
            </div>
          ))}
        </section>
      </div>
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
