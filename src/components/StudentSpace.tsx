import Link from 'next/link';
import { classFeed } from '@/lib/centre';
import ClassForm from './ClassForm';
import StudioHeader from './StudioHeader';
import { CalendarDays, BookOpen, Mic, Headphones, PenLine } from 'lucide-react';
import { panel } from '@/lib/activity';
import { destination } from './Overview';
import { today } from '@/data/journey';

export async function MyCentre({ id, age }: { id: number; age: number }) {
  const groups = await classFeed(id);
  return (
    <>
      <StudioHeader label="Consultancy" title="My Centre">
        Your assignments, upcoming classes and mentor feedback.
      </StudioHeader>
      {!groups.length && (
        <section className="box">
          <h2>Connect your centre</h2>
          <p>
            Verify your account email, then give that address to your centre for enrolment. Your
            classes appear here once your teacher adds you.
          </p>
          <Link href="/account">Check email verification →</Link>
        </section>
      )}
      {groups.map((g) => (
        <section key={g.id} className="centreLayout">
          <div>
            <section className="box">
              <span className="sectionKicker">{g.school}</span>
              <h2>{g.name}</h2>
              <p>Mentor · {g.mentor}</p>
            </section>
            <h2 className="sectionGap">Assignments</h2>
            {!g.tasks.length && <p>No assignments yet.</p>}
            {g.tasks.map((t) => (
              <article className="box" id={'work-' + t.id} key={t.id}>
                <div className="bar">
                  <h3>{t.kind}</h3>
                  <small>{t.feedback ? 'Reviewed' : t.submission ? 'Submitted' : 'To do'}</small>
                </div>
                <p className="whitespace-pre-wrap">{t.instructions}</p>
                {t.submission ? (
                  <>
                    <details>
                      <summary>Your submission</summary>
                      <p className="whitespace-pre-wrap">{t.submission}</p>
                    </details>
                    {t.feedback ? (
                      <div className="mentorNote">
                        <b>Feedback from {g.mentor}</b>
                        <p className="whitespace-pre-wrap">{t.feedback}</p>
                      </div>
                    ) : (
                      <small>Waiting for feedback</small>
                    )}
                  </>
                ) : (
                  <ClassForm action="submit" scope={{ task: t.id }} />
                )}
              </article>
            ))}
          </div>
          <div>
            <section className="box">
              <h2>Upcoming classes</h2>
              {g.sessions.length ? (
                g.sessions.map((t) => (
                  <div className="mentorNote" key={t.id}>
                    <CalendarDays /> <time dateTime={t.date}>{new Date(t.date).toUTCString()}</time>
                    <p>{t.details}</p>
                  </div>
                ))
              ) : (
                <p>No upcoming classes scheduled.</p>
              )}
            </section>
            <section className="box">
              <h2>Sharing</h2>
              <p>
                Your mentor sees the work you submit here. Tutor conversations and recordings stay
                private.
              </p>
              {age >= 18 && (
                <>
                  <p>
                    Sharing the number of activities completed in the last seven days is{' '}
                    {g.sharing ? 'on' : 'off'} for this class.
                  </p>
                  <ClassForm
                    action={g.sharing ? 'stopSharing' : 'share'}
                    scope={{ group: g.group }}
                  />
                </>
              )}
            </section>
          </div>
        </section>
      ))}
      <Link href="/classes">Classroom and teacher tools →</Link>
    </>
  );
}

export async function Updates({ id }: { id: number }) {
  const [data, groups] = await Promise.all([panel(id), classFeed(id)]);
  const pending = data.plan.filter((t) => t.day <= today() && t.state === 'Planned');
  return (
    <>
      <StudioHeader label="My space" title="Notifications">
        Current reminders from your plan, revision queue and classes.
      </StudioHeader>
      {groups.map((g) => (
        <section className="box" key={g.id}>
          <h2>{g.name}</h2>
          {g.sessions.map((t) => (
            <p key={t.id}>
              <Link href="/learn/centre">
                {new Date(t.date).toUTCString()} · {t.details}
              </Link>
            </p>
          ))}
          {g.tasks
            .filter((t) => !t.submission || t.feedback)
            .map((t) => (
              <p key={t.id}>
                <Link href={'/learn/centre#work-' + t.id}>
                  {t.feedback ? 'Mentor feedback' : 'Assignment'} · {t.kind} ·{' '}
                  {t.instructions.slice(0, 100)}
                </Link>
              </p>
            ))}
          <Link href="/learn/centre">Open class →</Link>
        </section>
      ))}
      <section className="box">
        <h2>Learning reminders</h2>
        {data.due > 0 && (
          <p>
            <Link href="/learn/words">{data.due} words due for recall →</Link>
          </p>
        )}
        {data.errors > 0 && (
          <p>
            <Link href="/learn/notebook">{data.errors} corrections to review →</Link>
          </p>
        )}
        {pending.map((t) => (
          <p key={t.uid}>
            <Link href={destination(t.ref)}>
              {t.name} · {t.minutes} min →
            </Link>
          </p>
        ))}
        {!data.due && !data.errors && !pending.length && <p>You’re all caught up.</p>}
      </section>
    </>
  );
}

export function Help() {
  return (
    <>
      <StudioHeader label="Student space" title="Help">
        Choose what you want to do next.
      </StudioHeader>
      {[
        [
          'Where should I start?',
          'Take a placement check, then use My Journey to set your level, weekly schedule and goal.',
          '/lab',
          'Check my level',
        ],
        [
          'How do I practise for an exam?',
          'Choose your exam, then practise one module or start a timed rehearsal. Scores are estimates.',
          '/learn/exams',
          'Choose exam',
        ],
        [
          'How do I revise?',
          'Retry mistakes from your notebook or save words and recall them when due.',
          '/learn/notebook',
          'Open revision',
        ],
        [
          'How do I join my centre?',
          'Verify your email and ask your teacher to enrol that address. Only submitted work and any weekly count you choose to share are visible to your mentor.',
          '/learn/centre',
          'Check enrolment',
        ],
        [
          'Can I update my goals?',
          'Change your pathway, available time and focus in My Journey. Replacing your schedule keeps past results.',
          '/learn/plan',
          'Edit my plan',
        ],
        [
          'What if a session is interrupted?',
          'Retry the current step without closing your work. Timed rehearsals can be resumed from their history.',
          '/learn/rehearsal',
          'View timed sessions',
        ],
      ].map(([title, desc, to, label]) => (
        <details className="box" key={title}>
          <summary>{title}</summary>
          <p>{desc}</p>
          <Link href={to}>{label} →</Link>
        </details>
      ))}
    </>
  );
}

export function Guides() {
  return (
    <section className="box">
      <h2>Study guides</h2>
      {(
        [
          [
            BookOpen,
            'Reading',
            'Look for words such as “might” and “perhaps”. Compare “the route will work” with “the route looks promising”. Which is more certain?',
          ],
          [
            Headphones,
            'Listening',
            'Write down the first detail, then listen for a correction. In “nine, actually half past nine”, the second time replaces the first.',
          ],
          [
            PenLine,
            'Writing',
            'State a claim, give a reason and follow with a specific example. End by connecting your example to the claim.',
          ],
          [
            Mic,
            'Speaking',
            'Describe the situation, explain what changed and say why it mattered. Pause briefly between the three ideas.',
          ],
        ] as const
      ).map(([Icon, s, text]) => (
        <details className="mentorNote" key={String(s)}>
          <summary>
            <Icon /> {String(s)}
          </summary>
          <p>{String(text)}</p>
          <Link href={'/learn/practice?skill=' + s}>Practise {String(s).toLowerCase()} →</Link>
        </details>
      ))}
    </section>
  );
}
