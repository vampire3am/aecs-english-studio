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
export function utcDailyProgressSql(xp = 0, wrong = false) {
  return {
    hearts: sql`greatest(0,(case when last_active_date=(now() at time zone 'UTC')::date::text then hearts else 5 end)-${wrong ? 1 : 0})`,
    streak: sql`case when last_active_date=(now() at time zone 'UTC')::date::text then streak when last_active_date=((now() at time zone 'UTC')::date-1)::text then streak+1 else 1 end`,
    lastActiveDate: sql`(now() at time zone 'UTC')::date::text`,
    xp: sql`xp+${xp}`,
  };
}
export async function reward(
  id: number,
  key: string,
  xp: number,
  changes: SQL,
  wrong = false,
  submission?: string,
) {
  if (!Number.isSafeInteger(xp) || xp < 0 || xp > 200) throw Error('Invalid reward');
  const daily = utcDailyProgressSql(xp, wrong);
  const { rows } = await getDb().execute(sql`
 with claimed as (update events set used=true,points=${xp},claimed_at=now(),data=case when ${submission ?? ''}<>'' then ${submission ?? ''} else data end where key=${key} and student_id=${id} and not used returning student_id,created_at),
 ${changes}
 update students set xp=${daily.xp}, hearts=${daily.hearts}, streak=${daily.streak},
 last_active_date=${daily.lastActiveDate} where id in(select student_id from claimed) returning xp,hearts,streak`);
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
    sql`with expired as (delete from events where student_id=${session.studentId} and (kind in ('request','verify','reset','drill') or (not used and kind in ('quiz','exam'))) and created_at<now()-interval '1 day') insert into events(key,student_id,kind) select ${crypto.randomUUID()},${session.studentId},'request' where (select count(*) from events where student_id=${session.studentId} and kind='request' and created_at>now()-interval '1 hour')<120 returning key`,
  );
  if (!rows.length) return fail('Hourly practice limit reached. Try later.', 429);
  return handler(session.studentId, session.age);
}
