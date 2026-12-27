import { guarded } from '@/lib/guard';
import { getStudentSession } from '@/lib/auth';
import { getDb } from '@/db';
import { rehearsals } from '@/db/schema';
import { bands, exams } from '@/data/journey';
import { blueprint } from '@/lib/rehearsal';
import { z } from 'zod';
import { fail } from '@/lib/practice';
export const POST = guarded('rehearsal', async (req) => {
  const u = await getStudentSession();
  if (!u) return fail('Sign in again.', 401);
  const input = z.object({ path: z.enum(exams), level: z.enum(bands) }).safeParse(await req.json());
  if (!input.success || input.data.path === exams[0]) return fail('Choose an exam pathway.');
  const { path, level } = input.data,
    key = crypto.randomUUID(),
    sequence = blueprint(path, level).map((q) => q.id);
  await getDb().insert(rehearsals).values({ studentId: u.studentId, key, path, sequence });
  return Response.json({ key });
});
