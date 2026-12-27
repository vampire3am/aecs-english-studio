import { guarded } from '@/lib/guard';
import { getDb } from '@/db';
import { sql } from 'drizzle-orm';
import { getStudentSession } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { clearStudentSessionCookie } from '@/lib/auth';

async function handle() {
  const session = await getStudentSession();
  if (session)
    await getDb().execute(sql`update students set version=version+1 where id=${session.studentId}`);
  await clearStudentSessionCookie();
  return NextResponse.json({ ok: true });
}

export const POST = guarded('auth/logout', handle);
