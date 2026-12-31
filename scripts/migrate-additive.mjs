#!/usr/bin/env node
/**
 * Idempotent additive migration runner for Vercel production builds (0007–0009).
 *
 * Skips cleanly during offline CI/local builds where DATABASE_URL is unset or mocked.
 * Never prints DATABASE_URL or credentials. Each migration runs at most once using
 * an internal `aecs_migrations` ledger table plus safe IF NOT EXISTS DDL.
 */
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL || '';
const shouldRun =
  (process.env.VERCEL === '1' ||
    process.env.RUN_MIGRATIONS === '1' ||
    process.argv.includes('--apply')) &&
  databaseUrl.length > 0 &&
  !databaseUrl.includes('db.audit.invalid');

if (!shouldRun) {
  console.log('Skipping additive DB migrations (offline build or disabled).');
  process.exit(0);
}

const sql = neon(databaseUrl);

async function run() {
  await sql`
    CREATE TABLE IF NOT EXISTS "aecs_migrations" (
      "id" text PRIMARY KEY,
      "applied_at" timestamp DEFAULT now() NOT NULL
    )
  `;

  // 0007_google_security_identity
  const m7 = await sql`SELECT 1 FROM "aecs_migrations" WHERE "id" = '0007_google_security_identity'`;
  if (m7.length === 0) {
    const colCheck = await sql`
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'students' AND column_name = 'age_confirmed'
    `;
    await sql`ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "google_sub" text`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS "students_google_sub_idx" ON "students"("google_sub")`;
    await sql`ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "age_confirmed" boolean DEFAULT true NOT NULL`;
    if (colCheck.length === 0) {
      await sql`
        UPDATE "students"
        SET "age_confirmed" = false
        WHERE EXISTS (
          SELECT 1 FROM "audit" a
          WHERE a."action" = 'auth/google'
            AND a."subject" = encode(sha256(('id:' || "students"."id"::text)::bytea), 'hex')
        )
      `;
    }
    await sql`ALTER TABLE "students" ALTER COLUMN "age_confirmed" SET DEFAULT false`;
    await sql`INSERT INTO "aecs_migrations"("id") VALUES ('0007_google_security_identity') ON CONFLICT DO NOTHING`;
    console.log('Applied additive migration 0007_google_security_identity.');
  }

  // 0008_timezone_streaks_mastery
  const m8 = await sql`SELECT 1 FROM "aecs_migrations" WHERE "id" = '0008_timezone_streaks_mastery'`;
  if (m8.length === 0) {
    await sql`ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "time_zone" text DEFAULT 'Asia/Kathmandu' NOT NULL`;
    await sql`INSERT INTO "aecs_migrations"("id") VALUES ('0008_timezone_streaks_mastery') ON CONFLICT DO NOTHING`;
    console.log('Applied additive migration 0008_timezone_streaks_mastery.');
  }

  // 0009_lessons_curriculum
  const m9 = await sql`SELECT 1 FROM "aecs_migrations" WHERE "id" = '0009_lessons_curriculum'`;
  if (m9.length === 0) {
    await sql`
      CREATE TABLE IF NOT EXISTS "curriculum_units" (
        "id" serial PRIMARY KEY,
        "slug" text NOT NULL UNIQUE,
        "level" text NOT NULL,
        "track" text NOT NULL DEFAULT 'CEFR',
        "title" text NOT NULL,
        "description" text NOT NULL,
        "nepali_notes" text NOT NULL DEFAULT '',
        "author_id" integer REFERENCES "students"("id") ON DELETE SET NULL,
        "reviewer_id" integer REFERENCES "students"("id") ON DELETE SET NULL,
        "status" text NOT NULL DEFAULT 'draft',
        "version" integer NOT NULL DEFAULT 1,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS "curriculum_lessons" (
        "id" serial PRIMARY KEY,
        "unit_id" integer NOT NULL REFERENCES "curriculum_units"("id") ON DELETE CASCADE,
        "slug" text NOT NULL UNIQUE,
        "sort_order" integer NOT NULL DEFAULT 1,
        "title" text NOT NULL,
        "goal" text NOT NULL,
        "warmup" text NOT NULL,
        "explanation" text NOT NULL,
        "explanation_nepali" text NOT NULL DEFAULT '',
        "audio_url" text NOT NULL DEFAULT '',
        "worked_example" text NOT NULL,
        "speaking_writing_prompt" text NOT NULL,
        "grammar_slugs" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "author_id" integer REFERENCES "students"("id") ON DELETE SET NULL,
        "reviewer_id" integer REFERENCES "students"("id") ON DELETE SET NULL,
        "status" text NOT NULL DEFAULT 'draft',
        "version" integer NOT NULL DEFAULT 1,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS "curriculum_activities" (
        "id" serial PRIMARY KEY,
        "lesson_id" integer NOT NULL REFERENCES "curriculum_lessons"("id") ON DELETE CASCADE,
        "kind" text NOT NULL,
        "sort_order" integer NOT NULL DEFAULT 1,
        "prompt" text NOT NULL,
        "options" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "answer" text NOT NULL,
        "tip" text NOT NULL DEFAULT '',
        "nepali_notes" text NOT NULL DEFAULT '',
        "author_id" integer REFERENCES "students"("id") ON DELETE SET NULL,
        "reviewer_id" integer REFERENCES "students"("id") ON DELETE SET NULL,
        "status" text NOT NULL DEFAULT 'draft',
        "version" integer NOT NULL DEFAULT 1
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS "lesson_progress" (
        "id" serial PRIMARY KEY,
        "student_id" integer NOT NULL REFERENCES "students"("id") ON DELETE CASCADE,
        "lesson_slug" text NOT NULL,
        "stage" text NOT NULL DEFAULT 'goal',
        "guided_score" integer NOT NULL DEFAULT 0,
        "unit_test_score" integer NOT NULL DEFAULT 0,
        "passed" boolean NOT NULL DEFAULT false,
        "production_response" text NOT NULL DEFAULT '',
        "spaced_review_due" timestamp,
        "updated_at" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "lesson_progress_student_lesson_uidx" UNIQUE ("student_id", "lesson_slug")
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS "curriculum_lessons_unit_idx" ON "curriculum_lessons" ("unit_id", "sort_order")`;
    await sql`CREATE INDEX IF NOT EXISTS "curriculum_activities_lesson_idx" ON "curriculum_activities" ("lesson_id", "kind", "sort_order")`;
    await sql`INSERT INTO "aecs_migrations"("id") VALUES ('0009_lessons_curriculum') ON CONFLICT DO NOTHING`;
    console.log('Applied additive migration 0009_lessons_curriculum.');
  }
}

run().catch((err) => {
  console.error('Additive migration check failed:', err instanceof Error ? err.message : 'unknown error');
  process.exit(1);
});
