import { guarded } from '@/lib/guard';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { students } from '@/db/schema';
import { invite, decision } from '@/lib/consent';
async function handle(req: Request) {
  const body = z
    .discriminatedUnion('action', [
      z.object({ action: z.literal('request'), email: z.string().email() }),
      z.object({
        action: z.enum(['approve', 'withdraw']),
        code: z.string().regex(/^[a-f0-9]{64}$/),
      }),
    ])
    .safeParse(await req.json());
  if (!body.success)
    return Response.json({ error: 'Check your email address or link.' }, { status: 400 });
  const input = body.data;
  if (input.action === 'request') {
    const [row] = await getDb()
      .select()
      .from(students)
      .where(eq(students.email, input.email.trim().toLowerCase()));
    if (row?.guardian) await invite(row.id, row.guardian, row.version);
    return Response.json({ message: 'If a guardian is registered, check their inbox.' });
  }
  if (!(await decision(input.code, input.action === 'approve')))
    return Response.json(
      { error: 'This link expired or consent is unavailable.' },
      { status: 400 },
    );
  return Response.json({
    message:
      input.action === 'approve'
        ? 'Consent recorded. The student can sign in.'
        : 'Access suspended and sessions revoked.',
  });
}
export const POST = guarded('auth/guardian', handle);
