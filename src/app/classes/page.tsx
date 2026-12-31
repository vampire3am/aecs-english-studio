import ClassExport from '@/components/ClassExport';
import { Header, Footer, Title } from '@/components/Site';

export const metadata = {
  title: 'Classes & Teacher Review | AECS English Studio',
  robots: { index: false, follow: false },
};
import Form from '@/components/ClassForm';
import { getStudentSession } from '@/lib/auth';
import { getDb } from '@/db';
import { sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
async function Groups() {
  const u = await getStudentSession();
  if (!u) redirect('/login');
  const s = u.studentId,
    db = getDb();
  const verified = await db.execute(sql`select id from students where verified and id=${s}`);
  if (!verified.rows.length) return <p>Verify your email in account settings to open classes.</p>;
  const staff =
    !!u.email &&
    (process.env.STAFF_EMAILS || '')
      .toLowerCase()
      .split(',')
      .map((x) => x.trim())
      .includes(u.email);
  const org = await db.execute(
    sql`select o.id,o.name,m.role from organisations o left join members m on m.org_id=o.id and m.student_id=${s} where m.id is not null or ${staff} order by o.name`,
  );
  const access = sql`from classes c join members m on m.org_id=c.org_id and m.student_id=${s} left join enrolments e on e.class_id=c.id and e.student_id=${s}`;
  const visible = sql`((m.role in ('teacher','manager') and c.teacher=${s}) or e.id is not null)`;
  const groups = await db.execute(
    sql`select c.id,c.name,c.teacher,c.org_id ${access} where ${visible}`,
  );
  const roster = await db.execute(
    sql`select c.id,p.full_name,case when p.age>=18 and exists(select 1 from events v where v.kind='share_week' and v.student_id=p.id and v.key='weekly:'||r.id and v.data='yes') then (select count(*) from assessments a where a.student_id=p.id and a.submitted>now()-interval '7 days') end as weekly ${access} join enrolments r on r.class_id=c.id join students p on p.id=r.student_id where ${visible} and c.teacher=${s}`,
  );
  const entries = await db.execute(
    sql`select c.id,t.id task,t.kind,t.instructions,w.id work,w.submission,w.feedback,p.full_name ${access} join tasks t on t.class_id=c.id left join class_work w on w.task=t.id and (c.teacher=${s} or w.student_id=${s}) left join students p on p.id=w.student_id where ${visible} order by t.id desc,w.id desc`,
  );
  return (
    <>
      <Title label="Classes" title="Shared work">
        Only responses you submit here are shared with your teacher.{' '}
        <Link href="/study">My study plan</Link>
        {(staff || org.rows.some((o) => ['teacher', 'manager'].includes(String(o.role)))) && (
          <>
            {' · '}
            <Link href="/classes/curriculum">Review draft curriculum &amp; Nepali notes →</Link>
          </>
        )}
      </Title>
      {staff && <Form action="organisation" />}
      {!org.rows.length && <p>Ask your school to add your verified email.</p>}
      {org.rows.map((o) => (
        <section className="sheet" key={Number(o.id)}>
          <h2>{String(o.name)}</h2>
          {(staff || o.role === 'manager') && (
            <Form
              action="member"
              options={staff ? ['student', 'teacher', 'manager'] : ['student', 'teacher']}
              scope={{ org: Number(o.id) }}
            />
          )}
          {['teacher', 'manager'].includes(String(o.role)) && (
            <Form action="class" scope={{ org: Number(o.id) }} />
          )}
          {groups.rows
            .filter((c) => c.org_id === o.id)
            .map((c) => {
              const teacher = Number(c.teacher) === s,
                group = Number(c.id),
                people = roster.rows.filter((p) => p.id === c.id);
              return (
                <article key={group} className="border-t py-5 break-words">
                  <h3>{String(c.name)}</h3>
                  {teacher && (
                    <>
                      <p>
                        <ClassExport
                          rows={entries.rows
                            .filter((t) => t.id === c.id && t.work)
                            .map((t) => [
                              String(t.full_name),
                              String(t.kind),
                              String(t.task),
                              t.feedback ? 'Reviewed' : 'Pending',
                            ])}
                        />{' '}
                        · {people.length} enrolled ·{' '}
                        {people
                          .map(
                            (p) =>
                              String(p.full_name) +
                              (p.weekly == null ? '' : ' (' + p.weekly + ' activities in 7 days)'),
                          )
                          .join(', ')}
                      </p>
                      <Form action="schedule" scope={{ group }} />
                      <Form action="enrol" scope={{ group }} />
                      <Form
                        action="assign"
                        options={['Lesson', 'Assessment', 'Writing', 'Speaking transcript']}
                        scope={{ group }}
                      />
                    </>
                  )}
                  {entries.rows
                    .filter((t) => t.id === c.id)
                    .map((t, i) =>
                      t.kind === 'Session' ? (
                        <div key={'session' + t.task}>
                          <b>
                            Class session ·{' '}
                            {String(t.instructions).replace('T', ' ').replace('.000Z', ' UTC')}
                          </b>
                          {teacher && <Form action="cancel" scope={{ task: Number(t.task) }} />}
                        </div>
                      ) : (
                        <details key={i}>
                          <summary>
                            {String(t.kind)} · {String(t.instructions)} {String(t.full_name || '')}
                          </summary>
                          <Link
                            href={
                              t.kind === 'Lesson'
                                ? '/learn/course'
                                : t.kind === 'Writing'
                                  ? '/learn/practice?skill=Writing'
                                  : t.kind === 'Speaking transcript'
                                    ? '/learn/practice?skill=Speaking'
                                    : '/learn/practice'
                            }
                          >
                            Open practice
                          </Link>
                          {t.work ? (
                            <>
                              <p>{String(t.submission)}</p>
                              <p>{String(t.feedback || 'Awaiting review')}</p>
                              {teacher && (
                                <Form action="feedback" scope={{ work: Number(t.work) }} />
                              )}
                            </>
                          ) : teacher ? (
                            <p>No responses yet.</p>
                          ) : (
                            <Form action="submit" scope={{ task: Number(t.task) }} />
                          )}
                        </details>
                      ),
                    )}
                </article>
              );
            })}
        </section>
      ))}
    </>
  );
}
export default function Page() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Suspense fallback="Loading classes…">
          <Groups />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
