import { sql, type SQL } from 'drizzle-orm';
import { getDb } from '@/db';
import { events } from '@/db/schema';
import { getStudentSession } from './auth';

export async function issue(studentId: number, kind: string, data: unknown) {
  const key = crypto.randomUUID();
  await getDb()
    .insert(events)
    .values({ key, studentId, kind, data: JSON.stringify(data) });
  return key;
}
export async function attempt(id: number, kind: string, key: string) {
  const { rows } = await getDb().execute(
    sql`select data from events where key=${key} and student_id=${id} and kind=${kind} and created_at>now()-interval '4 hours'`,
  );
  return rows.length ? JSON.parse(String(rows[0].data)) : null;
}
export async function reward(
  id: number,
  key: string,
  xp: number,
  changes: SQL,
  wrong = false,
  submission?: string,
) {
  const { rows } = await getDb().execute(sql`
 with claimed as (update events set used=true, data=case when ${submission ?? ''}<>'' then ${submission ?? ''} else data end where key=${key} and student_id=${id} and not used returning student_id),
 ${changes}
 update students set xp=xp+${xp}, hearts=greatest(1,(case when last_active_date=current_date::text then hearts else 5 end)-${wrong ? 1 : 0}),
 streak=case when last_active_date=current_date::text then streak when last_active_date=(current_date-1)::text then streak+1 else 1 end,
 last_active_date=current_date::text where id in(select student_id from claimed) returning xp,hearts,streak`);
  const row = rows[0];
  return row
    ? { xp: Number(row.xp), hearts: Number(row.hearts), streak: Number(row.streak) }
    : null;
}
export const fail = (error = 'This activity expired. Start again.', status = 400) =>
  Response.json({ error }, { status });
export async function practice(
  req: Request,
  handler: (id: number, age: number) => Promise<Response>,
) {
  const session = await getStudentSession();
  if (!session) return fail('Sign in again.', 401);
  if (Number(req.headers.get('content-length')) > 50000) return fail('Input too long.', 413);
  const { rows } = await getDb().execute(
    sql`with expired as (delete from events where student_id=${session.studentId} and kind in ('request','quiz','exam','verify','reset') and created_at<now()-interval '1 day') insert into events(key,student_id,kind) select ${crypto.randomUUID()},${session.studentId},'request' where (select count(*) from events where student_id=${session.studentId} and kind='request' and created_at>now()-interval '1 hour')<120 returning key`,
  );
  if (!rows.length) return fail('Hourly practice limit reached. Try later.', 429);
  return handler(session.studentId, session.age);
}
