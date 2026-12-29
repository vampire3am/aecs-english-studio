import { sql } from 'drizzle-orm';
import { createHmac } from 'node:crypto';
import { getDb } from '@/db';
import { getStudentSession } from './auth';

const deny = (error: string, status: number) => Response.json({ error }, { status });
export async function consume(key: string, maximum: number, seconds = 600) {
  const { rows } = await getDb()
    .execute(sql`with pruned as (delete from limits where expires < now() - interval '1 hour' and key <> ${key})
 insert into limits(key,expires) values(${key},now()+make_interval(secs=>${seconds}::int))
 on conflict(key) do update set hits=case when limits.expires<=now() then 1 else limits.hits+1 end,
 expires=case when limits.expires<=now() then excluded.expires else limits.expires end
 returning hits`);
  return Number(rows[0].hits) <= maximum;
}
export function guarded(name: string, handler: (req: Request) => Promise<Response>) {
  return async function POST(req: Request) {
    const started = Date.now();
    const auth = name.startsWith('auth/');
    const origin = req.headers.get('origin');
    const host = req.headers.get('host') || new URL(req.url).host;
    if (
      req.headers.get('sec-fetch-site') === 'cross-site' ||
      (origin &&
        origin !== process.env.APP_URL &&
        origin !== (process.env.VERCEL ? 'https:' : new URL(req.url).protocol) + '//' + host)
    )
      return deny('Open this form in the studio.', 403);
    const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
    if (!secret || secret.length < 32) return deny('Service unavailable.', 503);
    const hash = (v: string) => createHmac('sha256', secret).update(v).digest('hex');
    try {
      if (
        Number(req.headers.get('content-length')) >
        (name === 'academic' ? 4000000 : name === 'pronunciation' ? 1280200 : 50000)
      )
        return deny('Request too large.', 413);
      const ip = hash(
        process.env.VERCEL
          ? req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
          : 'local',
      );
      const raw = await req.clone().text();
      if (raw.length > (name === 'academic' ? 4000000 : name === 'pronunciation' ? 1280200 : 50000))
        return deny('Request too large.', 413);
      let body;
      try {
        body = JSON.parse(raw || '{}');
      } catch {
        return deny('Invalid JSON.', 400);
      }
      if (!body || Array.isArray(body) || typeof body !== 'object')
        return deny('Invalid request.', 400);
      const action =
        name === 'auth/account'
          ? name +
            '/' +
            (['account', 'send', 'verify', 'delete', 'reset', 'recover', 'password'].includes(
              body.action,
            )
              ? body.action
              : 'unknown')
          : name;
      const s = auth && name !== 'auth/account' ? null : await getStudentSession();
      const actor = s
        ? hash('id:' + s.studentId)
        : auth && typeof body.email === 'string'
          ? hash(body.email.trim().toLowerCase())
          : ip;
      const cap =
        name === 'auth/login'
          ? 10
          : name === 'auth/register'
            ? 8
            : auth
              ? 24
              : name.startsWith('ai/')
                ? 50
                : 150;
      const allowed =
        (await consume('ip:' + name + ip, auth ? 70 : 500)) &&
        (await consume('actor:' + name + actor, cap));
      const result = allowed
        ? await handler(req)
        : deny('Too many attempts. Try again in ten minutes.', 429);
      if (auth || name === 'classes' || !allowed) {
        await getDb().execute(
          sql`with pruned as (delete from audit where created_at < now() - interval '30 days') insert into audit(action,subject,status) values(${action},${actor},${result.status})`,
        );
      }
      if (!result.ok || Date.now() - started > 2500)
        console.info('studio.request', { name, status: result.status, ms: Date.now() - started });
      return result;
    } catch {
      console.error('studio.request.failed', { name, ms: Date.now() - started });
      return deny('Request failed. Please retry.', 503);
    }
  };
}
