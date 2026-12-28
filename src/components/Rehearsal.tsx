import StudioHeader from '@/components/StudioHeader';
import Link from 'next/link';
import { getDb } from '@/db';
import { sql } from 'drizzle-orm';
import { exams, bands, type Mark } from '@/data/journey';
import { listings } from '@/lib/catalog';
import { blueprint } from '@/lib/rehearsal';
import StartSet from './StartSet';
import Centre, { Feedback } from './Centre';
import { notFound } from 'next/navigation';
export default async function Rehearsal({
  id,
  mic,
  query: q,
}: {
  id: number;
  mic: boolean;
  query: Record<string, string>;
}) {
  const db = getDb();
  if (q.key) {
    const row = (
      await db.execute(
        sql`select path,sequence::text,position,finished from rehearsals where key=${q.key} and student_id=${id}`,
      )
    ).rows[0];
    if (!row) notFound();
    const ids: string[] = JSON.parse(String(row.sequence)),
      position = Number(row.position),
      current = listings.find((t) => t.id === ids[position]);
    const previous = (
      await db.execute(
        sql`select result::text, submitted::date::text as day from assessments where spec->>'series'=${q.key} and student_id=${id} and submitted is not null order by submitted`,
      )
    ).rows.map((t) => JSON.parse(String(t.result)) as Mark & { seconds: number });
    const total = previous.reduce((a, b) => a + b.total, 0),
      points = previous.reduce((a, b) => a + b.correct, 0),
      seconds = previous.reduce((a, b) => a + b.seconds, 0);
    return (
      <>
        <Link href="/learn/rehearsal">← My rehearsals</Link>
        <StudioHeader label="Timed rehearsal" title={String(row.path)}>
          Review your session below.
        </StudioHeader>
        <p>
          {position} of {ids.length} submitted · {Math.floor(seconds / 60)} min {seconds % 60} s
          spent
        </p>
        <progress value={position} max={ids.length} />
        {current ? (
          <Centre
            key={position}
            series={q.key}
            catalog={[current]}
            initial={current.id}
            preset
            mic={mic}
            path={current.path}
          />
        ) : (
          <section className="spot">
            <h2>Rehearsal complete</h2>
            <p>
              {total ? points + ' / ' + total + ' objective points' : 'No objective questions'} ·{' '}
              {previous.filter((r) => r.review).length} language reviews. This is an internal
              practice result.
            </p>
            <Link className="go" href="/learn/notebook">
              Review mistakes →
            </Link>
          </section>
        )}
        {previous.map((r) => (
          <details className="box" key={r.id}>
            <summary>
              {r.skill} · {r.name} · {r.seconds}s
            </summary>
            <p>{r.prompt}</p>
            <Feedback r={r} />
          </details>
        ))}
      </>
    );
  }
  const path = exams.slice(1).find((v) => v === q.path),
    level = bands.find((v) => v === q.level) || 'B1',
    set = path ? blueprint(path, level) : [];
  const page = Math.min(10000, Math.max(1, Math.floor(Number(q.page) || 1)));
  const { rows } = await db.execute(
    sql`select key,path,position,jsonb_array_length(sequence) as size,created_at::date::text as day,finished from rehearsals where student_id=${id} order by created_at desc limit 21 offset ${(page - 1) * 20}`,
  );
  return (
    <>
      <StudioHeader label="Exam practice" title="Timed rehearsals">
        Work against the clock or revisit a previous result.
      </StudioHeader>
      <p>
        These are short, original practice sets. The clock starts separately for each question.
        Submitted work is saved. Resume between items. Listening requires the speech service.
      </p>
      {path ? (
        <section className="box">
          <h2>
            {path} {path === 'CEFR' ? level : ''}
          </h2>
          {set.map((t, i) => (
            <div className="bar line" key={t.id}>
              <span>
                {i + 1} · {t.skill} · {t.type}
              </span>
              <small>{t.minutes} min</small>
            </div>
          ))}
          <StartSet path={path} level={level} />
        </section>
      ) : (
        <Link href="/learn/exams">Choose an exam →</Link>
      )}
      <section className="box">
        <h2>My attempts</h2>
        {!rows.length && <p>Start your first timed rehearsal to see it here.</p>}
        {rows.slice(0, 20).map((t) => (
          <div className="bar line" key={String(t.key)}>
            <span>
              {String(t.day)} · {String(t.path)} · {String(t.position)}/{String(t.size)}
            </span>
            <Link href={'/learn/rehearsal?key=' + t.key}>
              {t.finished ? 'Results' : 'Resume'} →
            </Link>
          </div>
        ))}
        <div className="bar">
          {page > 1 && <Link href={'/learn/rehearsal?page=' + (page - 1)}>Newer</Link>}
          {rows.length > 20 && <Link href={'/learn/rehearsal?page=' + (page + 1)}>Older</Link>}
        </div>
      </section>
    </>
  );
}
