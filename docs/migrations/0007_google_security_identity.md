# Migration `0007_google_security_identity.sql`

## Purpose
- **B01:** Add `students.google_sub` (`text`, unique index `students_google_sub_idx`) so Google logins match immutable OpenID `sub` claims first.
- **B02:** Add `students.age_confirmed` (`boolean NOT NULL`) defaulting to `true` for existing non-Google rows, backfilling historical Google-created accounts (`audit.action = 'auth/google'`) to `false` so they must confirm their age before using AI/recording, then setting future row default to `false`.

## Additive SQL
Applied via [drizzle/0007_google_security_identity.sql](../../../drizzle/0007_google_security_identity.sql).

## Rollback Steps
> Note: Only run rollback if reverting code to pre-Phase-1 before any new `google_sub` accounts are relied upon. No student profile or learning progress rows are removed by forward migration or rollback.

```sql
ALTER TABLE "students" DROP COLUMN IF EXISTS "age_confirmed";
DROP INDEX IF EXISTS "students_google_sub_idx";
ALTER TABLE "students" DROP COLUMN IF EXISTS "google_sub";
```
