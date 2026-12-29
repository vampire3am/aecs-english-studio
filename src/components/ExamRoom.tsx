import Link from 'next/link';
import { notFound } from 'next/navigation';
import { exams, skills, bands } from '@/data/journey';
import { listings } from '@/lib/catalog';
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
  return (
    <>
      <div className="examTrail">
        <Link href="/learn/exams">← Exams</Link>
        {skill && <Link href={url}>{path} modules</Link>}
      </div>
      <StudioHeader title={path + (skill ? ' · ' + skill : '')} label="Exam practice">
        {skill
          ? 'Answer each question to see feedback. These are practice results.'
          : 'Choose a module for fresh Gemini questions, or rehearse against the clock.'}
      </StudioHeader>
      {!skill && path === 'IELTS Academic' && (
        <Link className="go" href={base + '&preset=full'}>
          Full mock · Four timed modules →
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
        </>
      )}
    </>
  );
}
