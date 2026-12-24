import { getStudentSession } from '@/lib/auth';
import { events } from '@/db/schema';
import { getDb } from '@/db';
import { fail, reward } from '@/lib/practice';
import { sql } from 'drizzle-orm';
import { KID_PHRASES, MASTER_PHRASES, SPELLING_WORDS } from '@/data/drills';
export async function POST(req: Request) {
  const s = await getStudentSession();
  if (!s) return fail('Sign in again.', 401);
  const { kind, index, text } = (await req.json().catch(() => null)) ?? {};
  const target = (kind === 'spell' ? SPELLING_WORDS : s.age < 13 ? KID_PHRASES : MASTER_PHRASES)[
    index
  ];
  if (!Number.isInteger(index) || !target || typeof text !== 'string' || text.length > 500)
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
    student: await reward(s.studentId, key, 15, sql`activity as (select student_id from claimed)`),
  });
}
