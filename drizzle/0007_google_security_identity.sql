ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "google_sub" text;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "students_google_sub_idx" ON "students"("google_sub");
--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "age_confirmed" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
UPDATE "students"
SET "age_confirmed" = false
WHERE EXISTS (
  SELECT 1 FROM "audit" a
  WHERE a."action" = 'auth/google'
    AND a."subject" = encode(sha256(('id:' || "students"."id"::text)::bytea), 'hex')
);
--> statement-breakpoint
ALTER TABLE "students" ALTER COLUMN "age_confirmed" SET DEFAULT false;
