import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { getStudentSession } from '@/lib/auth';
import { guarded } from '@/lib/guard';
import { fail } from '@/lib/practice';

const schema = z.object({
  prompt: z.string().trim().min(2).max(600),
  response: z.string().trim().min(5).max(8000),
  aiSummary: z.string().trim().max(600).optional().default(''),
});

export const POST = guarded('classes/review-request', async (req) => {
  const session = await getStudentSession();
  if (!session) return fail('Sign in again.', 401);

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('Provide your task prompt and answer to request a teacher review.', 400);

  const db = getDb();
  const enrol = (
    await db.execute(
      sql`select c.id as class_id, c.name as class_name
          from enrolments e
          join classes c on c.id = e.class_id
          where e.student_id = ${session.studentId}
          order by e.id desc
          limit 1`,
    )
  ).rows[0];

  if (!enrol) {
    return fail('Enrol in an AECS class first before requesting teacher review.', 403);
  }

  const classId = Number(enrol.class_id);
  const existingTask = (
    await db.execute(
      sql`select id from tasks where class_id = ${classId} and kind = 'Writing' and instructions = 'Student-requested AI review checks' order by id desc limit 1`,
    )
  ).rows[0];

  let taskId: number;
  if (existingTask) {
    taskId = Number(existingTask.id);
  } else {
    const created = (
      await db.execute(
        sql`insert into tasks(class_id, kind, instructions) values(${classId}, 'Writing', 'Student-requested AI review checks') returning id`,
      )
    ).rows[0];
    taskId = Number(created.id);
  }

  const submissionPayload =
    `Prompt: ${parsed.data.prompt}\n` +
    (parsed.data.aiSummary ? `AI Estimate: ${parsed.data.aiSummary}\n\n` : '\n') +
    `Student Answer:\n${parsed.data.response}`;

  await db.execute(
    sql`insert into class_work(task, student_id, submission) values(${taskId}, ${session.studentId}, ${submissionPayload}) on conflict do nothing`,
  );

  return Response.json({
    ok: true,
    className: String(enrol.class_name),
    message: `Sent to your teacher in ${String(enrol.class_name)}. Check /classes for their comments.`,
  });
});
