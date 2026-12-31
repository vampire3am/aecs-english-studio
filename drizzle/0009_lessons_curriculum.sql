-- Additive Phase 4 curriculum tables (all authored/Nepali drafts remain unpublished until teacher approval).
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
);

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
);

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
);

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
);

CREATE INDEX IF NOT EXISTS "curriculum_lessons_unit_idx" ON "curriculum_lessons" ("unit_id", "sort_order");
CREATE INDEX IF NOT EXISTS "curriculum_activities_lesson_idx" ON "curriculum_activities" ("lesson_id", "kind", "sort_order");
