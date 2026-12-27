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
      {t.state === 'Planned' && (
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
    next = tasks[0],
    points = d.stats.reduce((s, a) => s + a.points, 0),
    total = d.stats.reduce((s, a) => s + a.total, 0);
  return (
    <>
      <div className="bar">
        <span className="eyeline">
          {g.path} · {d.band ? 'Placement ' + d.band : g.level + ' self-estimate'}
        </span>
        <Link href="/learn/plan">{d.configured ? 'Edit goals' : 'Set up my plan'} →</Link>
      </div>
      <h1>{progress ? 'My progress' : 'Hello, ' + d.name.split(' ')[0] + '.'}</h1>
      <p>
        {g.target ? 'Target ' + g.target + ' · ' : ''}
        {g.date ? 'Exam ' + g.date + ' · ' : ''}
        {d.streak} day streak · {g.minutes} min per study day
      </p>
      {!progress && (
        <section className="spot bar">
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
                : d.weak
                  ? 'Your lowest recorded accuracy is in ' + d.weak + '.'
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
          <Link className="go" href="/learn/tutor?next=1">
            Ask AI why
          </Link>
        </section>
      )}
      <div className="stats">
        {skills.map((s, i) => {
          const Icon = [BookOpen, PenLine, Headphones, Mic][i],
            a = d.stats.find((v) => v.skill === s);
          return (
            <section key={s} className="box">
              <div className="bar">
                <Icon />
                <Link href={'/learn/practice?skill=' + s}>{s} ↗</Link>
              </div>
              <strong>
                {a?.total ? Math.round((100 * a.points) / a.total) + '%' : a?.count || 0}
              </strong>
              <small>
                {a?.total
                  ? 'Accuracy · ' + a.count + (a.count === 1 ? ' activity' : ' activities')
                  : 'Activities completed'}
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
          {[
            [
              'Assessment time · 7 days',
              Math.floor(d.seconds / 60) + 'm ' + (d.seconds % 60) + 's',
            ],
            ['Activities · 7 days', d.studied],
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
