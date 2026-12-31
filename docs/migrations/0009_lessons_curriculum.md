# Migration `0009_lessons_curriculum.sql`

## Purpose
Adds the relational structured curriculum and lesson progress tables required by Phase 4 (`F01`, `F11`, `F12`):
- `curriculum_units` (`level -> unit`, with `status` `'draft' | 'published' | 'rejected'`, `author_id`, `reviewer_id`, `version`, `nepali_notes`)
- `curriculum_lessons` (`goal`, `warmup`, `explanation`, `explanation_nepali`, `audio_url`, `worked_example`, `speaking_writing_prompt`, `grammar_slugs`)
- `curriculum_activities` (`guided` 5–8 items and `unit_test` 10 items per lesson; answers kept server-side)
- `lesson_progress` (tracks student stage progression, guided practice accuracy, 80% unit-test pass flag, spoken/written response, and spaced review due timestamp)

## Safety
- Purely additive (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`).
- Does not touch or alter any existing `students`, `assessments`, `reviews`, `events`, or `notebook` records.
- Default `status` is `'draft'` across curriculum tables; students never see unpublished or unapproved Nepali content.

## Rollback
If reverting to pre-Phase-4 schema:
```sql
DROP TABLE IF EXISTS "lesson_progress";
DROP TABLE IF EXISTS "curriculum_activities";
DROP TABLE IF EXISTS "curriculum_lessons";
DROP TABLE IF EXISTS "curriculum_units";
```
