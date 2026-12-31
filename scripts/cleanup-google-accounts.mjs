#!/usr/bin/env node
/**
 * Reviewed clean-up script for B01 (legacy unverified/pre-takeover Google accounts).
 *
 * Dry-run by default. Pass `--apply` with `DATABASE_URL` set to execute.
 * Finds every student matching `audit.action = 'auth/google'` (subject = sha256('id:' + student.id)),
 * rotates password_hash to a fresh random scrypt hash, increments version (+1 to invalidate old sessions),
 * revokes unused verify/reset/welcome tokens, and marks age_confirmed = false.
 */
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { neon } from '@neondatabase/serverless';

const derive = promisify(crypto.scrypt);
const apply = process.argv.includes('--apply');

async function randomPasswordHash() {
  const secret = crypto.randomBytes(32).toString('hex');
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await derive(secret, salt, 64)).toString('hex');
  return `${salt}:${derived}`;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('Set DATABASE_URL before running this clean-up script.');
    process.exit(1);
  }
  const sql = neon(databaseUrl);
  const candidates = await sql`
    SELECT DISTINCT s.id, s.version, s.verified
    FROM students s
    WHERE EXISTS (
      SELECT 1 FROM audit a
      WHERE a.action = 'auth/google'
        AND a.subject = encode(sha256(('id:' || s.id::text)::bytea), 'hex')
    )
    ORDER BY s.id ASC
  `;

  console.log(
    JSON.stringify({
      mode: apply ? 'apply' : 'dry-run',
      matchedStudents: candidates.length,
      studentIds: candidates.map((r) => Number(r.id)),
    }),
  );

  if (!apply || candidates.length === 0) return;

  let updated = 0;
  for (const row of candidates) {
    const newHash = await randomPasswordHash();
    const res = await sql`
      WITH rotated AS (
        UPDATE students
        SET password_hash = ${newHash},
            version = version + 1,
            age_confirmed = false
        WHERE id = ${Number(row.id)}
          AND version = ${Number(row.version)}
        RETURNING id
      ),
      cancelled AS (
        UPDATE events
        SET used = true
        WHERE student_id IN (SELECT id FROM rotated)
          AND NOT used
          AND kind IN ('verify', 'reset', 'welcome')
      )
      SELECT id FROM rotated
    `;
    if (res.length) updated++;
  }
  console.log(JSON.stringify({ mode: 'apply', rotatedAccounts: updated }));
}

main().catch((err) => {
  console.error('Clean-up failed:', err instanceof Error ? err.message : 'unknown error');
  process.exit(1);
});
