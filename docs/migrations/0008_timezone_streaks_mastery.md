# Migration `0008_timezone_streaks_mastery.sql`

## Purpose
- **B15 / B16:** Add `students.time_zone` (`text NOT NULL DEFAULT 'Asia/Kathmandu'`) so all daily streaks, study plan calendars, daily goal timers, review queues, and weekly summaries use consistent IANA local dates instead of UTC.

## Additive SQL
Applied via [drizzle/0008_timezone_streaks_mastery.sql](../../../drizzle/0008_timezone_streaks_mastery.sql).

## Rollback Steps
```sql
ALTER TABLE "students" DROP COLUMN IF EXISTS "time_zone";
```
