import { cache } from 'react';
import { getDb } from '@/db';
import { sql } from 'drizzle-orm';

// A centre is resolved from the active student's verified membership, never a URL or preference.
export const enrolmentsFor = cache(async (id: number) => {
  const result = await getDb()
    .execute(sql`select e.id, c.id as group_id, c.name, o.name as school,p.full_name as mentor,
 exists(select 1 from events v where v.kind='share_week' and v.key='weekly:'||e.id and v.student_id=e.student_id and v.data='yes') as sharing
 from enrolments e join students s on s.id=e.student_id and s.verified
 join classes c on c.id=e.class_id join organisations o on o.id=c.org_id
 join members m on m.org_id=o.id and m.student_id=s.id and m.role='student'
 join students p on p.id=c.teacher
 where e.student_id=${id} order by o.name,c.name`);
  return result.rows.map((r) => ({
    id: Number(r.id),
    group: Number(r.group_id),
    name: String(r.name),
    school: String(r.school),
    mentor: String(r.mentor),
    sharing: r.sharing === true,
  }));
});
export async function classFeed(id: number) {
  const groups = await enrolmentsFor(id);
  if (!groups.length) return [];
  const { rows } = await getDb()
    .execute(sql`select t.class_id,t.id,t.kind,t.instructions,w.submission,w.feedback
 from enrolments e join tasks t on t.class_id=e.class_id
 left join class_work w on w.task=t.id and w.student_id=e.student_id
 where e.student_id=${id} order by t.id desc`);
  return groups.map((group) => {
    const tasks = rows
      .filter((r) => Number(r.class_id) === group.group)
      .map((r) => ({
        id: Number(r.id),
        kind: String(r.kind),
        instructions: String(r.instructions),
        submission: String(r.submission || ''),
        feedback: String(r.feedback || ''),
      }));
    const sessions = tasks
      .filter((t) => t.kind === 'Session')
      .map((t) => {
        const [date, ...rest] = t.instructions.split('\n');
        return { id: t.id, date, details: rest.join('\n') };
      })
      .filter((t) => Date.parse(t.date) > Date.now())
      .sort((a, b) => a.date.localeCompare(b.date));
    return { ...group, sessions, tasks: tasks.filter((t) => t.kind !== 'Session') };
  });
}
