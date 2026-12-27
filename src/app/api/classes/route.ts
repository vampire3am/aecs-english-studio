import { guarded } from '@/lib/guard';
import { getDb } from '@/db';
import { getStudentSession } from '@/lib/auth';
import { fail } from '@/lib/practice';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
const id = z.coerce.number().int().positive(),
  name = z.string().trim().min(2).max(90),
  email = z.string().trim().toLowerCase().email(),
  body = z.string().trim().min(2).max(4000);
const actions = z.discriminatedUnion('action', [
  z.object({ action: z.literal('organisation'), name }),
  z.object({
    action: z.literal('member'),
    org: id,
    email,
    role: z.enum(['teacher', 'student', 'manager']),
  }),
  z.object({ action: z.literal('class'), org: id, name }),
  z.object({ action: z.literal('enrol'), group: id, email }),
  z.object({
    action: z.literal('assign'),
    group: id,
    kind: z.enum(['Lesson', 'Assessment', 'Writing', 'Speaking transcript']),
    body,
  }),
  z.object({ action: z.literal('submit'), task: id, body }),
  z.object({ action: z.literal('feedback'), work: id, body }),
]);
export const POST = guarded('classes', async (req) => {
  const u = await getStudentSession();
  if (!u) return fail('Sign in again.', 401);
  const data = actions.safeParse(await req.json());
  if (!data.success) return fail('Check the fields.');
  const db = getDb(),
    a = data.data,
    s = u.studentId;
  const owner = sql`exists(select 1 from students where id=${s} and verified)`;
  const staff = sql`(${owner} and ${
    !!u.email &&
    (process.env.STAFF_EMAILS || '')
      .toLowerCase()
      .split(',')
      .map((x) => x.trim())
      .includes(u.email)
  })`;
  const teach = sql`c.teacher=${s} and ${owner} and exists(select 1 from members where org_id=c.org_id and student_id=${s} and role in ('teacher','manager'))`;
  let query;
  switch (a.action) {
    case 'organisation':
      query = sql`insert into organisations(name) select ${a.name} where ${staff} on conflict do nothing`;
      break;
    case 'member':
      query = sql`insert into members(org_id,student_id,role) select o.id,p.id,${a.role} from organisations o join students p on p.email=${a.email} and p.verified where o.id=${a.org} and (${staff} or (${owner} and ${a.role}<>'manager' and exists(select 1 from members where org_id=o.id and student_id=${s} and role='manager'))) on conflict do nothing`;
      break;
    case 'class':
      query = sql`insert into classes(org_id,teacher,name) select org_id,${s},${a.name} from members where org_id=${a.org} and student_id=${s} and role in ('teacher','manager') and ${owner}`;
      break;
    case 'enrol':
      query = sql`insert into enrolments(class_id,student_id) select c.id,m.student_id from classes c join members m on m.org_id=c.org_id and m.role='student' join students p on p.id=m.student_id and p.email=${a.email} where c.id=${a.group} and ${teach} on conflict do nothing`;
      break;
    case 'assign':
      query = sql`insert into tasks(class_id,kind,instructions) select c.id,${a.kind},${a.body} from classes c where c.id=${a.group} and ${teach}`;
      break;
    case 'submit':
      query = sql`insert into class_work(task,student_id,submission) select t.id,${s},${a.body} from tasks t join enrolments e on e.class_id=t.class_id where e.student_id=${s} and t.id=${a.task} and ${owner} on conflict do nothing`;
      break;
    case 'feedback':
      query = sql`update class_work w set feedback=${a.body} from tasks t join classes c on c.id=t.class_id where t.id=w.task and w.id=${a.work} and ${teach}`;
      break;
  }
  const r = await db.execute(sql`${query} returning 1`);
  return r.rows.length
    ? Response.json({ ok: true })
    : fail('Check your role, verified email and existing entries.', 403);
});
