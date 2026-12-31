import Link from 'next/link';
import { notFound } from 'next/navigation';
import { exams, skills, bands } from '@/data/journey';
import { listings } from '@/lib/catalog';
import { ALL_EXAM_BLUEPRINTS } from '@/data/examBlueprints';
import { SkillIcon } from './SkillIcon';
import StudioHeader from './StudioHeader';
import Centre from './Centre';

export default function ExamRoom({
  query: q,
  mic,
}: {
  query: Record<string, string>;
  mic: boolean;
}) {
  const path = exams.slice(1).find((p) => p === q.path);
  if (!path) notFound();
  const cefr = path === 'CEFR';
  const level = cefr ? bands.find((b) => b === q.level) || 'A1' : '';
  const base = '/learn/exams?path=' + encodeURIComponent(path);
  const url = base + (level ? '&level=' + level : '');
  const pool = listings.filter((t) => t.path === path && (!level || t.level === level));
  const skill = skills.find((s) => s === q.skill);
  if (q.skill && !skill) notFound();
  const moduleTasks = pool.filter((t) => t.skill === skill);
  const selected = moduleTasks.find((t) => t.id === q.item);
  if ((q.item && !selected) || (skill && !moduleTasks.length)) notFound();
  const pair = skill === 'Writing' && path.startsWith('IELTS') && q.preset === 'timed';
  const blueprints = ALL_EXAM_BLUEPRINTS.filter((b) => b.exam === path);
  const fullMockSupported = path !== 'CEFR';
  return (
    <>
      <div className="examTrail">
        <Link href="/learn/exams">← Exams</Link>
        {skill && <Link href={url}>{path} modules</Link>}
      </div>
      <StudioHeader title={path + (skill ? ' · ' + skill : '')} label="Exam practice">
        {skill
          ? 'Answer each question to see feedback. These are unofficial practice estimates.'
          : 'Choose an official task type with instructions & worked examples, or take a full timed mock.'}
      </StudioHeader>
      {!skill && fullMockSupported && (
        <Link className="go" href={base + '&preset=full'}>
          Full mock · Timed {path} simulation →
        </Link>
      )}
      {skill ? (
        <Centre
          key={JSON.stringify(q)}
          examRoom={url}
          path={path}
          skill={skill}
          level={level}
          mic={mic}
          catalog={moduleTasks}
          initial={selected?.id}
          preset={pair}
        />
      ) : (
        <>
          {cefr && (
            <div className="actionStrip">
              {bands.map((b) => (
                <Link
                  key={b}
                  aria-current={b === level ? 'page' : undefined}
                  href={base + '&level=' + b}
                >
                  {b}
                </Link>
              ))}
            </div>
          )}
          <div className="moduleChoices">
            {(['Listening', 'Reading', 'Writing', 'Speaking'] as const).map((s) => {
              const items = pool.filter((t) => t.skill === s);
              const link = url + '&skill=' + s;
              return (
                <section key={s} className="box">
                  <h2>
                    <SkillIcon name={s} />
                    {s}
                  </h2>
                  <p>{[...new Set(items.map((t) => t.type))].join(' · ')}</p>
                  <Link className="btn" href={link}>
                    Practise {s.toLowerCase()} →
                  </Link>
                  {items.length > 1 && (
                    <details>
                      <summary>Choose a task</summary>
                      {items.map((t) => (
                        <Link key={t.id} href={link + '&item=' + encodeURIComponent(t.id)}>
                          {t.type} · {t.minutes} min
                        </Link>
                      ))}
                    </details>
                  )}
                </section>
              );
            })}
          </div>
          <div className="actionStrip">
            <Link
              href={
                '/learn/rehearsal?path=' +
                encodeURIComponent(path) +
                (level ? '&level=' + level : '')
              }
            >
              Timed rehearsal →
            </Link>
            {path.startsWith('IELTS') && (
              <Link href={url + '&skill=Writing&preset=timed'}>
                Timed writing pair · 20 + 40 min →
              </Link>
            )}
          </div>
          {blueprints.length > 0 && (
            <section className="box space-y-4" style={{ marginTop: 18 }}>
              <div>
                <span className="levelTag">{blueprints.length} Official formats covered</span>
                <h2>All {path} Task Types &amp; Interactive Guides</h2>
                <p>
                  Every task includes step-by-step instructions, strategy, a worked example,
                  untimed or timed practice, and speaking microphone recording.
                </p>
              </div>
              <div className="en-split">
                {blueprints.map((bp) => (
                  <Link
                    key={bp.id}
                    className="box"
                    href={base + '&task=' + encodeURIComponent(bp.id)}
                  >
                    <div className="bar">
                      <span className="levelTag">{bp.skill}</span>
                      <small>{bp.timedSeconds}s target</small>
                    </div>
                    <b>{bp.name}</b>
                    {bp.officialCount && <small>{bp.officialCount}</small>}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
