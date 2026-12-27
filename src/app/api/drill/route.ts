import { guarded } from '@/lib/guard';
import { getStudentSession } from '@/lib/auth';
import { events } from '@/db/schema';
import { getDb } from '@/db';
import { fail, reward, issue, attempt } from '@/lib/practice';
import { sql } from 'drizzle-orm';
import { KID_PHRASES, MASTER_PHRASES, SPELLING_WORDS } from '@/data/drills';
async function handle(req: Request) {
  const s = await getStudentSession();
  if (!s) return fail('Sign in again.', 401);
  const { kind, index, text, action, ticket } = (await req.json().catch(() => null)) ?? {};
  const target = (kind === 'spell' ? SPELLING_WORDS : s.age < 13 ? KID_PHRASES : MASTER_PHRASES)[
    index
  ];
  if (!Number.isInteger(index) || !target || !['spell', 'speak'].includes(kind)) return fail();
  if (action === 'start')
    return Response.json({ ticket: await issue(s.studentId, 'drill', { index, kind }) });
  if (typeof ticket !== 'string' || ticket.length !== 36) return fail();
  const assigned = await attempt(s.studentId, 'drill', ticket);
  if (
    assigned?.kind !== kind ||
    assigned.index !== index ||
    typeof text !== 'string' ||
    text.length > 500
  )
    return fail();
  const words = (v: string) =>
    v
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
  const expected = words(target);
  if (
    kind === 'spell'
      ? target !== text.trim().toLowerCase()
      : kind !== 'speak' ||
        expected.filter((w) => words(text).includes(w)).length / expected.length < 0.7
  )
    return fail();
  const key = [kind, s.studentId, index, new Date().toISOString().slice(0, 10)].join(':');
  await getDb().insert(events).values({ key, studentId: s.studentId, kind }).onConflictDoNothing();
  return Response.json({
    student: await reward(
      s.studentId,
      key,
      15,
      kind === 'spell'
        ? sql`activity as(insert into reviews(student_id,topic,skill,prompt,solution,difficulty,attempts,correct,run,duration,due)
 select student_id,'spelling','vocabulary',${'Spell: ' + target[0] + '…' + target.slice(-1) + ' (' + target.length + ' letters) · ' + ['an exciting journey', 'an insect with colourful wings', 'what we know', 'a very high natural peak', 'sure of yourself', 'a place of higher study'][index]},${target},'easy',1,1,1,0,now()+interval '1 day' from claimed on conflict do nothing)`
        : sql`activity as (select student_id from claimed)`,
    ),
  });
}

export const POST = guarded('drill', handle);
