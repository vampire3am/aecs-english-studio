import { getDb } from '@/db';
import { sql } from 'drizzle-orm';
import { exams, skills, today, shift, type DayTask, type Goal, type Panel } from '@/data/journey';
import { listings } from './catalog';
import { blueprint } from './rehearsal';
export function schedule(g: Goal, weak: string, errors: number, due: number, done: string[] = []) {
  const plan: DayTask[] = [],
    pool = listings.filter(
      (q) =>
        q.path === g.path && ((g.path !== exams[0] && g.path !== exams[6]) || q.level === g.level),
    );
  const suitable = pool.filter((q) => q.minutes <= g.minutes);
  const ordered = (suitable.length ? suitable : pool).toSorted(
    (a, b) =>
      Number(done.includes(a.id)) - Number(done.includes(b.id)) ||
      Number(b.skill === (weak || g.weak)) - Number(a.skill === (weak || g.weak)) ||
      Number(a.skill === g.strong) - Number(b.skill === g.strong),
  );
  const timed = g.path === exams[0] ? [] : blueprint(g.path, g.level);
  const duration = timed.reduce((s, q) => s + q.minutes, 0);
  const span = g.date
    ? Math.max(1, Math.min(7, Math.ceil((Date.parse(g.date) - Date.parse(today())) / 86400000)))
    : 7;
  const days = Math.min(span, g.days);
  let at = 0;
  for (let i = 0; i < days; i++) {
    const day = shift(today(), Math.floor((i * span) / days)),
      add = (ref: string, name: string, skill: string, minutes: number) =>
        plan.push({ uid: crypto.randomUUID(), day, name, skill, ref, minutes, state: 'Planned' });
    if (i === days - 1 && duration && duration <= g.minutes) {
      add(
        'rehearsal:' + g.path + ':' + g.level,
        'Timed rehearsal · ' + g.path,
        'Four skills',
        duration,
      );
      continue;
    }
    let left = g.minutes;
    if ((errors || due) && left >= 10) {
      const review = errors && (!due || i % 2 === 0);
      add(
        review ? 'notebook' : 'words',
        review ? 'Retry a missed question' : 'Recall saved words',
        'Revision',
        5,
      );
      left -= 5;
    }
    for (let n = 0; n < Math.min(3, ordered.length); n++) {
      const q = ordered[at % ordered.length];
      if (left < q.minutes && left !== g.minutes) break;
      add(
        q.id,
        (i === days - 1 && n === 0 ? 'Checkpoint · ' : '') + q.type + ' · ' + q.name,
        q.level + ' · ' + q.skill,
        q.minutes,
      );
      left -= q.minutes;
      at++;
    }
  }
  return plan;
}
export async function panel(id: number): Promise<Panel> {
  const db = getDb();
  const [profile, results, stats, finished] = await Promise.all([
    db.execute(
      sql`select full_name,band,streak,level,g.preferences::text,g.plan::text,(select count(*) from notebook where student_id=${id} and not resolved) errors,(select count(*) from dictionary where student_id=${id} and due<=now()) due,(select count(*) from dictionary where student_id=${id} and run>0) learned,(select count(*) from assessments where student_id=${id} and submitted>now()-interval '7 days') studied,(select sum((result->>'seconds')::int) from assessments where student_id=${id} and submitted>now()-interval '7 days') seconds from students left join learning_goals g on g.student_id=students.id where students.id=${id}`,
    ),
    db.execute(
      sql`select kind,result->>'title' title,result->>'correct' points,result->>'total' total,submitted::date::text as day from assessments where student_id=${id} and submitted is not null order by submitted desc limit 8`,
    ),
    db.execute(
      sql`select kind,round(100*(sum((result->>'correct')::int) filter(where submitted>now()-interval '7 days')::numeric/nullif(sum((result->>'total')::int) filter(where submitted>now()-interval '7 days'),0)-sum((result->>'correct')::int) filter(where submitted between now()-interval '14 days' and now()-interval '7 days')::numeric/nullif(sum((result->>'total')::int) filter(where submitted between now()-interval '14 days' and now()-interval '7 days'),0))) as trend,count(*) attempts,sum((result->>'correct')::int) points,sum((result->>'total')::int) total from assessments where student_id=${id} and submitted is not null group by kind`,
    ),
    db.execute(
      sql`select spec->>'id' ref, bool_or(case when (result->>'total')::int>0 then (result->>'total')::int=(result->>'correct')::int else least(coalesce((result->'review'->>'grammar')::int,0),coalesce((result->'review'->>'task')::int,0),coalesce((result->'review'->>'organisation')::int,0),coalesce((result->'review'->>'vocabulary')::int,0))>=2 end)::int passed from assessments where student_id=${id} and submitted is not null and spec ? 'id' group by spec->>'id'`,
    ),
  ]);
  const s = profile.rows[0],
    goal: Goal = s.preferences
      ? JSON.parse(String(s.preferences))
      : {
          path: exams[0],
          level:
            s.band ||
            { beginner: 'A1', easy: 'A2', intermediate: 'B1', hard: 'B2' }[String(s.level)] ||
            'A1',
          target: '',
          date: '',
          minutes: 15,
          days: 5,
          strong: 'Speaking',
          weak: 'Reading',
          words: 5,
        };
  const metrics = stats.rows.map((r) => ({
    skill: String(r.kind),
    count: Number(r.attempts),
    points: Number(r.points),
    trend: r.trend == null ? null : Number(r.trend),
    total: Number(r.total),
  }));
  const weak =
    metrics
      .filter((m) => m.total && m.points < m.total && skills.some((v) => v === m.skill))
      .sort((a, b) => a.points / a.total - b.points / b.total)[0]?.skill || '';
  const errors = Number(s.errors),
    due = Number(s.due),
    completed = finished.rows.map((r) => String(r.ref));
  return {
    goal,
    configured: !!s.preferences,
    name: String(s.full_name),
    streak: Number(s.streak),
    band: String(s.band || ''),
    weak,
    errors,
    due,
    learned: Number(s.learned),
    studied: Number(s.studied),
    seconds: Number(s.seconds),
    stats: metrics,
    plan: s.plan ? JSON.parse(String(s.plan)) : schedule(goal, weak, errors, due, completed),
    recent: results.rows.map((r) => ({
      title: String(r.title || r.kind),
      day: String(r.day),
      score: Number(r.total) ? r.points + ' / ' + r.total : 'Submitted',
    })),
    completed,
    passed: finished.rows.filter((r) => Number(r.passed)).map((r) => String(r.ref)),
  };
}
