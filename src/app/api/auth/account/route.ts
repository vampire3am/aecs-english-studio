import { guarded } from '@/lib/guard';
import { z } from 'zod';
import {
  getStudentSession,
  verifyPassword,
  clearStudentSessionCookie,
  hashPassword,
} from '@/lib/auth';
import { getDb } from '@/db';
import { students } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { fail } from '@/lib/practice';
import { createHash, randomBytes } from 'node:crypto';
const digest = (v: string) => createHash('sha256').update(v).digest('hex');
async function handle(req: Request) {
  const input = z
    .object({
      action: z.enum(['recover', 'send', 'reset', 'verify', 'account', 'delete']),
      email: z.string().trim().email().optional(),
      password: z.string().max(256).optional(),
      token: z.string().max(100).optional(),
      level: z.enum(['beginner', 'easy', 'intermediate', 'hard']).optional(),
      fullName: z.string().trim().min(2).max(80).optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!input.success) return fail('Check your details.');
  const { action, email, token, password, level, fullName } = input.data;
  const db = getDb();
  if (action === 'reset' || action === 'verify') {
    if (!token || (action === 'reset' && (!password || password.length < 10)))
      return fail('Invalid link or password.');
    const change =
      action === 'reset'
        ? sql`password_hash=${await hashPassword(password!)},version=version+1`
        : sql`verified=true`;
    const { rows } = await db.execute(
      sql`with claim as(update events set used=true where key=${digest(token)} and kind=${action} and not used and created_at>now()-interval '30 minutes' returning student_id,data) update students set ${change} from claim where id=claim.student_id and version::text=claim.data returning id`,
    );
    if (!rows.length) return fail('Link expired or already used. Request a new email.');
    await clearStudentSessionCookie();
    return Response.json({ ok: true });
  }
  const s = await getStudentSession();
  if (!s && action !== 'recover') return fail('Sign in first.', 401);
  if (action === 'send' || action === 'recover') {
    const { RESEND_API_KEY, MAIL_FROM, APP_URL } = process.env;
    if (!RESEND_API_KEY || !MAIL_FROM || !APP_URL)
      return fail('Email delivery is not configured. Contact the studio.', 503);
    const [student] = await db
      .select()
      .from(students)
      .where(
        action === 'send'
          ? eq(students.id, s!.studentId)
          : eq(students.email, email?.toLowerCase() ?? ''),
      );
    const kind = action === 'send' ? 'verify' : 'reset';
    if (student) {
      const code = randomBytes(32).toString('hex');
      const { rows } = await db.execute(
        sql`insert into events(key,student_id,kind,data) select ${digest(code)},${student.id},${kind},${String(student.version)} where not exists(select 1 from events where student_id=${student.id} and kind=${kind} and created_at>now()-interval '2 minutes') returning key`,
      );
      if (rows.length) {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + RESEND_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: MAIL_FROM,
            to: [student.email],
            subject: kind === 'reset' ? 'Reset your AECS password' : 'Verify your AECS email',
            text:
              'Open this single-use link within 30 minutes. Ignore this message if you did not request it. ' +
              new URL('/' + kind + '#' + code, APP_URL),
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) return fail('Email could not be sent. Retry later.', 503);
      }
    }
    return Response.json({
      message: 'If eligible, check your inbox for a link valid for 30 minutes.',
    });
  }
  if (!s) return fail();
  if (action === 'delete') {
    const [row] = await db.select().from(students).where(eq(students.id, s.studentId));
    if (!password || !(await verifyPassword(password, row.passwordHash)))
      return fail('Check your current password.');
    await db.delete(students).where(eq(students.id, s.studentId));
    await clearStudentSessionCookie();
  } else {
    if (!level || !fullName || (s.age < 13 && level === 'hard'))
      return fail('Check your name and level.');
    await db.update(students).set({ level, fullName }).where(eq(students.id, s.studentId));
  }
  return Response.json({ ok: true });
}

export const POST = guarded('auth/account', handle);
