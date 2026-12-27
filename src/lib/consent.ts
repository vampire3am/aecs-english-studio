import { createHash, randomBytes } from 'node:crypto';
import { getDb } from '@/db';
import { events } from '@/db/schema';
import { sql } from 'drizzle-orm';
export const policy = process.env.CONSENT_POLICY_VERSION || 'v1';
const configured = Number(process.env.CONSENT_AGE || 13);
export const threshold =
  Number.isInteger(configured) && configured >= 13 && configured <= 18 ? configured : 18;
export function admitted(s: { age: number; blocked: boolean; consent: string | null }) {
  return (
    !s.blocked &&
    (s.age >= threshold || (process.env.GUARDIAN_FLOW_APPROVED === 'true' && s.consent === policy))
  );
}
const digest = (v: string) => createHash('sha256').update(v).digest('hex');
export async function invite(id: number, email: string, version: number, kind = 'guardian') {
  const { RESEND_API_KEY, MAIL_FROM, APP_URL } = process.env;
  if (!RESEND_API_KEY || !MAIL_FROM || !APP_URL) throw Error('mail unavailable');
  const code = randomBytes(32).toString('hex');
  await getDb()
    .insert(events)
    .values({ key: digest(code), studentId: id, kind, data: JSON.stringify({ policy, version }) });
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: MAIL_FROM,
      to: [email],
      subject: 'AECS guardian request',
      text:
        'Review the request with your child. Do not approve an unfamiliar request. This private link expires in 24 hours. ' +
        new URL('/guardian#' + code, APP_URL),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw Error('delivery failed');
}
export async function decision(code: string, approve: boolean) {
  if (approve && process.env.GUARDIAN_FLOW_APPROVED !== 'true') return false;
  const change = approve
    ? sql`consent=${policy},consented_at=now(),withdrawn_at=null`
    : sql`consent=null,withdrawn_at=now()`;
  const { rows } = await getDb()
    .execute(sql`with accepted as (update events set used=true,claimed_at=now() where key=${digest(code)} and not used and kind='guardian' and created_at>now()-interval '24 hours' returning student_id,data)
 update students set ${change},version=version+1 from accepted a where students.id=a.student_id and students.version=(a.data::jsonb->>'version')::int and (${!approve} or a.data::jsonb->>'policy'=${policy}) returning students.id`);
  return !!rows.length;
}
