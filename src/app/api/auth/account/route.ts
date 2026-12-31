import { guarded } from '@/lib/guard';
import { z } from 'zod';
import {
  getStudentSession,
  verifyPassword,
  clearStudentSessionCookie,
  hashPassword,
  setStudentSessionCookie,
} from '@/lib/auth';
import { getDb } from '@/db';
import { students } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { admitted, invite, threshold } from '@/lib/consent';
import { DELETE_REAUTH_COOKIE, readDeleteReauth } from '@/lib/googleAuth';
import { fail } from '@/lib/practice';
import { createHash, randomBytes } from 'node:crypto';
import { isMailConfigured, resolveAppUrl, sendAuthActionEmail } from '@/lib/mail';
import { NextResponse } from 'next/server';

const digest = (v: string) => createHash('sha256').update(v).digest('hex');

async function handle(req: Request) {
  const input = z
    .object({
      action: z.enum([
        'recover',
        'send',
        'reset',
        'verify',
        'account',
        'confirmAge',
        'sendDelete',
        'delete',
      ]),
      email: z.string().trim().email().optional(),
      guardian: z.union([z.literal(''), z.string().trim().email()]).optional(),
      password: z.string().max(256).optional(),
      token: z.string().max(100).optional(),
      age: z.coerce.number().int().min(6).max(99).optional(),
      level: z.enum(['beginner', 'easy', 'intermediate', 'hard']).optional(),
      fullName: z.string().trim().min(2).max(80).optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!input.success) return fail('Check your details.');
  const { action, email, guardian, token, password, age, level, fullName } = input.data;
  const db = getDb();

  if (action === 'reset' || action === 'verify') {
    if (!token || (action === 'reset' && (!password || password.length < 10)))
      return fail('Invalid link or password.');
    const change =
      action === 'reset'
        ? sql`password_hash=${await hashPassword(password!)},verified=true,version=version+1`
        : sql`verified=true`;
    const { rows } = await db.execute(
      action === 'reset'
        ? sql`with claim as(update events set used=true where key=${digest(token)} and kind in ('reset','welcome') and not used and created_at>now()-interval '30 minutes' returning student_id,data) update students set ${change} from claim where id=claim.student_id and version::text=claim.data returning id`
        : sql`with claim as(update events set used=true where key=${digest(token)} and kind='verify' and not used and created_at>now()-interval '30 minutes' returning student_id,data) update students set ${change} from claim where id=claim.student_id and version::text=claim.data returning id`,
    );
    if (!rows.length) return fail('Link expired or already used. Request a new email.');
    await clearStudentSessionCookie();
    return Response.json({ ok: true });
  }

  const s = await getStudentSession();
  if (!s && action !== 'recover') return fail('Sign in first.', 401);

  if (action === 'send' || action === 'recover' || action === 'sendDelete') {
    const appUrl = resolveAppUrl(req);
    if (!isMailConfigured() || !appUrl) {
      return fail('Email delivery is currently unavailable. Please try another sign-in option.', 503);
    }
    const [student] = await db
      .select()
      .from(students)
      .where(
        action === 'recover'
          ? eq(students.email, email?.toLowerCase() ?? '')
          : eq(students.id, s!.studentId),
      );
    const kind = action === 'send' ? 'verify' : action === 'sendDelete' ? 'delete' : 'reset';
    if (student) {
      const code = randomBytes(32).toString('hex');
      const { rows } = await db.execute(
        sql`insert into events(key,student_id,kind,data) select ${digest(code)},${student.id},${kind},${String(student.version)} where not exists(select 1 from events where student_id=${student.id} and kind=${kind} and created_at>now()-interval '2 minutes') returning key`,
      );
      if (rows.length) {
        const sent = await sendAuthActionEmail({
          kind,
          to: student.email,
          appUrl,
          token: code,
        });
        if (!sent) return fail('Email could not be sent right now. Retry later.', 503);
      }
    }
    return Response.json({
      message:
        action === 'sendDelete'
          ? 'Check your inbox for a single-use deletion link valid for 30 minutes.'
          : 'If eligible, check your inbox for a link valid for 30 minutes.',
    });
  }

  if (!s) return fail();

  if (action === 'confirmAge') {
    if (!age || !fullName) return fail('Confirm your full name and age.');
    const [row] = await db.select().from(students).where(eq(students.id, s.studentId)).limit(1);
    if (!row) return fail('Account not found.', 404);
    const nextLevel = level || row.level;
    const clampedLevel = age < 13 && nextLevel === 'hard' ? 'easy' : nextLevel;

    if (age < threshold && !admitted({ age, blocked: row.blocked, consent: row.consent })) {
      const guardianEmail = guardian?.trim().toLowerCase() || row.guardian?.toLowerCase();
      if (!guardianEmail || guardianEmail === row.email) {
        return fail('A separate guardian email is required for your age group.');
      }
      const appUrl = resolveAppUrl(req);
      if (process.env.GUARDIAN_FLOW_APPROVED !== 'true' || !isMailConfigured() || !appUrl) {
        return fail('Guardian approval is currently unavailable. Please contact the studio.', 503);
      }
      const [updated] = await db
        .update(students)
        .set({
          fullName: fullName.trim(),
          age,
          ageConfirmed: true,
          level: clampedLevel,
          guardian: guardianEmail,
          consent: null,
          version: row.version + 1,
        })
        .where(eq(students.id, row.id))
        .returning();
      if (updated) {
        await invite(updated.id, guardianEmail, updated.version);
      }
      await clearStudentSessionCookie();
      return NextResponse.json(
        {
          pending: true,
          message:
            'We sent a consent request to your guardian. Ask them to confirm before signing in.',
        },
        { status: 202 },
      );
    }

    const [updated] = await db
      .update(students)
      .set({
        fullName: fullName.trim(),
        age,
        ageConfirmed: true,
        level: clampedLevel,
      })
      .where(eq(students.id, row.id))
      .returning();
    if (!updated) return fail('Could not update profile.');
    await setStudentSessionCookie({
      studentId: updated.id,
      version: updated.version,
      email: updated.email,
      fullName: updated.fullName,
      age: updated.age,
      ageConfirmed: updated.ageConfirmed,
      level: updated.level,
    });
    return Response.json({ ok: true, message: 'Age and profile confirmed.' });
  }

  if (action === 'delete') {
    const [row] = await db.select().from(students).where(eq(students.id, s.studentId));
    if (!row) return fail('Account not found.', 404);

    let authorized = false;
    if (password && (await verifyPassword(password, row.passwordHash))) {
      authorized = true;
    } else {
      const reauth = await readDeleteReauth();
      if (reauth && reauth.studentId === row.id && reauth.version === row.version) {
        authorized = true;
      } else if (token) {
        const claimed = await db.execute(
          sql`update events set used=true where key=${digest(token)} and student_id=${row.id} and kind='delete' and data=${String(row.version)} and not used and created_at>now()-interval '30 minutes' returning key`,
        );
        if (claimed.rows.length) authorized = true;
      }
    }

    if (!authorized) {
      return fail(
        'Confirm with your password, a fresh Google sign-in, or an emailed deletion link.',
        403,
      );
    }

    await db.delete(students).where(eq(students.id, s.studentId));
    await clearStudentSessionCookie();
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(DELETE_REAUTH_COOKIE);
    return res;
  }

  if (!level || !fullName || (s.age < 13 && level === 'hard'))
    return fail('Check your name and level.');
  await db.update(students).set({ level, fullName }).where(eq(students.id, s.studentId));
  return Response.json({ ok: true });
}

export const POST = guarded('auth/account', handle);
