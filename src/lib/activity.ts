import { getDb } from '@/db';
import { sql } from 'drizzle-orm';
import { exams, skills, today, shift, type DayTask, type Goal, type Panel } from '@/data/journey';
import { listings } from './catalog';
import { blueprint } from './rehearsal';

export function schedule(
  g: Goal,
  weak: string,
  errors: number,
  due: number,
  done: string[] = [],
  timeZone?: string | null,
) {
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
      Number(a.skill === g.strong) - Number(b.skill === g.strong) ||
      Number(b.level === g.target) - Number(a.level === g.target) ||
      Number(b.level === g.level) - Number(a.level === g.level),
  );
  const timed = g.path === exams[0] ? [] : blueprint(g.path, g.level);
  const duration = timed.reduce((s, q) => s + q.minutes, 0);
  const baseDay = today(timeZone);
  const span = g.date
    ? Math.max(1, Math.min(7, Math.ceil((Date.parse(g.date) - Date.parse(baseDay)) / 86400000)))
    : 7;
  const days = Math.min(span, g.days);
  const used = new Set<string>();
  const counts = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const day = shift(baseDay, Math.floor((i * span) / days)),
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
    if (i === 0 && (errors || due) && left >= 10) {
      const review = errors > 0;
      add(
        review ? 'notebook' : 'words',
        review ? 'Retry a missed question' : 'Recall saved words',
        'Revision',
        5,
      );
      left -= 5;
    }
    const seen = new Set<string>();
    const daily = new Set<string>();
    for (let n = 0; n < ordered.length; n++) {
      const options = ordered.filter((q) => q.minutes <= left && !daily.has(q.id));
      if (!options.some((q) => !seen.has(q.skill))) seen.clear();
      const fits = options.filter((q) => !seen.has(q.skill));
      const q =
        fits.sort(
          (a, b) =>
            Number(g.weak === 'All skills' && !skills.some((s) => s === a.skill)) -
              Number(g.weak === 'All skills' && !skills.some((s) => s === b.skill)) ||
            (counts.get(a.skill) || 0) - (counts.get(b.skill) || 0) ||
            Number(!skills.some((s) => s === a.skill)) -
              Number(!skills.some((s) => s === b.skill)) ||
            Number(used.has(a.id)) - Number(used.has(b.id)),
        )[0] || (left === g.minutes ? ordered[0] : undefined);
      if (!q) break;
      seen.add(q.skill);
      daily.add(q.id);
      used.add(q.id);
      counts.set(q.skill, (counts.get(q.skill) || 0) + 1);
      add(
        q.id,
        (i === days - 1 && n === 0 ? 'Checkpoint · ' : '') + q.type + ' · ' + q.name,
        q.level + ' · ' + q.skill,
        q.minutes,
      );
      left -= q.minutes;
    }
  }
  return plan;
}

export async function panel(id: number): Promise<Panel & { timeZone: string }> {
  const db = getDb();
  const tzSql = sql`coalesce((select time_zone from students where id=${id}), 'Asia/Kathmandu')`;
  const localToday = sql`(now() AT TIME ZONE ${tzSql})::date`;
  const [profile, results, stats, finished, mistakeRows, dictRows] = await Promise.all([
    db.execute(
      sql`with days as (
        select (submitted AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date d from assessments where student_id=${id} and submitted is not null
        union
        select (r.created_at AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date from recalls r join dictionary c on c.id=r.card where c.student_id=${id}
      ), ranked as (select d,row_number() over(order by d desc)::int n,max(d) over() last_day from days)
      select
        (select jsonb_build_object(
          'ref',a.spec->>'id',
          'report',a.result->'acoustic',
          'day',(a.submitted AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date::text,
          'due',exists(select 1 from notebook n where n.student_id=${id} and n.ref='audio:'||(a.spec->>'id') and not n.resolved)
        )::text from assessments a where a.student_id=${id} and a.submitted is not null and a.result ? 'acoustic' order by a.submitted desc limit 1) audio,
        (select json_agg(w order by w.start)::text from (
          select (${localToday}-(n*7+6)) as start,count(a.submitted) as attempts,
          round(100.0*sum((a.result->>'correct')::int)/nullif(sum((a.result->>'total')::int),0)) as accuracy
          from generate_series(0,3) n
          left join assessments a on a.student_id=${id}
            and (a.submitted AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date >= (${localToday}-(n*7+6))
            and (a.submitted AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date < (${localToday}+1-n*7)
          group by n
        ) w) weeks,
        full_name,email,verified,band,xp,streak as stored_streak,time_zone,
        (select string_agg(d::text,',') from days where d >= ${localToday}-6) active_days,
        greatest(
          coalesce((select count(*) from ranked where last_day >= ${localToday}-1 and d=last_day-(n-1)), 0),
          case when last_active_date >= (${localToday}-1)::text then streak else 0 end
        ) as streak,
        level,g.preferences::text,g.plan::text,
        (select count(*) from notebook where student_id=${id} and not resolved) errors,
        (select count(*) from dictionary where student_id=${id} and due<=now()) due,
        (select count(*) from dictionary where student_id=${id} and run>0) learned,
        (select count(*) from assessments where student_id=${id} and submitted>now()-interval '7 days') studied,
        (select count(*) from dialogue where student_id=${id} and answer is not null and created_at>now()-interval '7 days') tutor_replies,
        (select sum((result->>'seconds')::int) from assessments where student_id=${id} and (submitted AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date >= ${localToday}) today_seconds,
        (select sum((result->>'seconds')::int) from assessments where student_id=${id} and submitted>now()-interval '7 days') seconds
      from students left join learning_goals g on g.student_id=students.id where students.id=${id}`,
    ),
    db.execute(
      sql`select kind,result->'acoustic'->>'accuracy' accuracy,result->'acoustic'->>'fluency' fluency,result->'acoustic'->>'completeness' completeness,result->>'title' title,result->>'correct' points,result->>'total' total,round(((result->'review'->>'grammar')::numeric+(result->'review'->>'task')::numeric+(result->'review'->>'organisation')::numeric+(result->'review'->>'vocabulary')::numeric)/4,1) rubric,(submitted AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date::text as day from assessments where student_id=${id} and submitted is not null order by submitted desc limit 8`,
    ),
    // B14: Group scored performance per (skill, level, pathway) + distinct practice days
    db.execute(
      sql`with samples as (
        select
          kind,
          coalesce(spec->>'level', 'B1') as lvl,
          coalesce(spec->>'path', 'General English') as pth,
          submitted,
          (submitted AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date as local_day,
          result,
          coalesce(result->'review',result->'rubric') feedback
        from assessments where student_id=${id} and submitted is not null
      ), rated as (
        select *,((feedback->>'grammar')::numeric+(feedback->>'task')::numeric+(feedback->>'organisation')::numeric+(feedback->>'vocabulary')::numeric)/4 grade
        from samples
      )
      select
        kind,
        lvl,
        pth,
        count(distinct local_day) as active_days,
        count(grade) graded,
        round(avg(grade),1) rubric,
        round(avg(grade) filter(where submitted>now()-interval '7 days')-avg(grade) filter(where submitted between now()-interval '14 days' and now()-interval '7 days'),1) delta,
        round(100*(sum((result->>'correct')::int) filter(where submitted>now()-interval '7 days')::numeric/nullif(sum((result->>'total')::int) filter(where submitted>now()-interval '7 days'),0)-sum((result->>'correct')::int) filter(where submitted between now()-interval '14 days' and now()-interval '7 days')::numeric/nullif(sum((result->>'total')::int) filter(where submitted between now()-interval '14 days' and now()-interval '7 days'),0))) as trend,
        count(*) attempts,
        sum((result->>'correct')::int) points,
        sum((result->>'total')::int) total
      from rated group by kind, lvl, pth`,
    ),
    db.execute(
      sql`select spec->>'id' ref, bool_or(case when (result->>'total')::int>0 then (result->>'total')::int=(result->>'correct')::int else least(coalesce((result->'review'->>'grammar')::int,0),coalesce((result->'review'->>'task')::int,0),coalesce((result->'review'->>'organisation')::int,0),coalesce((result->'review'->>'vocabulary')::int,0))>=2 end)::int passed from assessments where student_id=${id} and submitted is not null and spec ? 'id' group by spec->>'id'`,
    ),
    db.execute(
      sql`select id,entry::text,(updated AT TIME ZONE 'UTC' AT TIME ZONE ${tzSql})::date::text as day from notebook where student_id=${id} and not resolved order by misses desc,updated desc,id limit 3`,
    ),
    db.execute(
      sql`select word,card::text from dictionary where student_id=${id} order by due asc,id desc limit 4`,
    ),
  ]);
  const s = profile.rows[0],
    timeZone = String(s.time_zone || 'Asia/Kathmandu'),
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
          weak: 'All skills',
          words: 5,
        };
  const metrics = stats.rows.map((r) => ({
    skill: String(r.kind),
    level: String(r.lvl || 'B1'),
    path: String(r.pth || 'General English'),
    days: Number(r.active_days || 0),
    count: Number(r.attempts),
    graded: Number(r.graded),
    rubric: r.rubric == null ? null : Number(r.rubric),
    change: r.delta == null ? null : Number(r.delta),
    points: Number(r.points),
    trend: r.trend == null ? null : Number(r.trend),
    total: Number(r.total),
  }));
  const goalMetrics = metrics.filter((m) => m.level === goal.level || m.path === goal.path);
  const weakPool = goalMetrics.length ? goalMetrics : metrics;
  const weak =
    weakPool
      .filter((m) => m.rubric != null && m.rubric < 3 && skills.some((sk) => sk === m.skill))
      .sort((a, b) => Number(a.rubric) - Number(b.rubric))[0]?.skill ||
    weakPool
      .filter((m) => m.total && m.points < m.total && skills.some((v) => v === m.skill))
      .sort((a, b) => a.points / a.total - b.points / b.total)[0]?.skill ||
    '';
  const errors = Number(s.errors),
    due = Number(s.due),
    completed = finished.rows.map((r) => String(r.ref));
  return {
    timeZone,
    goal,
    audio: s.audio ? JSON.parse(String(s.audio)) : undefined,
    configured: !!s.preferences,
    name: String(s.full_name),
    weeks: JSON.parse(String(s.weeks || '[]')),
    xp: Number(s.xp),
    activeDays: String(s.active_days || '')
      .split(',')
      .filter(Boolean),
    streak: Number(s.streak),
    band: String(s.band || ''),
    weak,
    errors,
    due,
    learned: Number(s.learned),
    studied: Number(s.studied),
    tutorReplies: Number(s.tutor_replies),
    seconds: Number(s.seconds),
    todaySeconds: Number(s.today_seconds),
    stats: metrics,
    plan: s.plan ? JSON.parse(String(s.plan)) : schedule(goal, weak, errors, due, completed, timeZone),
    recent: results.rows.map((r) => ({
      title: String(r.title || r.kind),
      day: String(r.day),
      score:
        r.accuracy != null
          ? 'Pronunciation · Accuracy ' +
            r.accuracy +
            ' · Fluency ' +
            r.fluency +
            ' · Completeness ' +
            r.completeness
          : Number(r.total)
            ? r.points + ' / ' + r.total
            : r.rubric != null
              ? r.rubric + ' / 4 · text review'
              : 'Submitted',
    })),
    completed,
    passed: finished.rows.filter((r) => Number(r.passed)).map((r) => String(r.ref)),
    email: String(s.email || ''),
    verified: Boolean(s.verified),
    mistakesPreview: mistakeRows.rows.map((r) => {
      let parsed: { title?: string; skill?: string; prompt?: string } = {};
      try {
        parsed = JSON.parse(String(r.entry || '{}'));
      } catch {}
      return {
        id: Number(r.id),
        topic: String(parsed.title || parsed.skill || 'Practice question'),
        skill: String(parsed.skill || 'Practice'),
        prompt: String(parsed.prompt || ''),
        day: String(r.day || ''),
      };
    }),
    vocabPreview: dictRows.rows.map((r) => {
      let parsed: { meaning?: string; level?: string } = {};
      try {
        parsed = JSON.parse(String(r.card || '{}'));
      } catch {}
      return {
        word: String(r.word || ''),
        meaning: String(parsed.meaning || ''),
        level: String(parsed.level || 'Level not set'),
      };
    }),
  };
}
