# AECS English Studio · release review

Local engineering/learning-safety branch, based on 2410d69. **Hold public rollout.** No changes were made to live student records, Vercel or the GitHub branch. This is a tested implementation increment. Significant curriculum, operational and policy work remains.

## Findings and disposition

The [audit](MASTER_AUDIT.md) is the issue register, with baseline locations, severity, impact and acceptance checks. The [roadmap](IMPLEMENTATION_ROADMAP.md) records phase results. These dispositions cover all 33 findings. An implemented control still requires staging verification.

| Findings | Implemented | Remaining work |
|---|---|---|
| AE-01, 02, 25 | Separate guardian address, pending access, versioned approval, one-use 24-hour links, withdrawal revokes sessions, privacy notice | Identity and authority verification, legacy child accounts, export, erasure and retention policy require review. Email access alone cannot prove guardianship. |
| AE-03–06, 29–30 | Async scrypt, account and IP limits in Postgres, origin and size checks, session version revocation, generic signup and login responses, redacted event records | Verify trusted proxy behaviour and distributed load. Delivery timing and errors can still reveal differences. New users sign in after registering. Email verification gates classroom and staff access only. Logout invalidates other sessions and version-bound links. |
| AE-07–09, 24 | Account-bound drill tickets, once per day per drill, transactional reward claims, UTC rollover, zero hearts, error-sensitive mastery, interval reviews | Tickets do not establish microphone use. Book completion is participation. Welcome XP predates the activity ledger. Mastery and interval rules need longitudinal evaluation. |
| AE-10–12, 32 | Essay reservation before provider call, Zod rubric, four dimensions, persisted model, version, corrections, examples and practice. Cached feedback earns zero extra XP. Owner history paginates and displays drafts and feedback | No line-by-line revision comparison or calibrated human scoring. Concurrent duplicate requests may return 409 while pending. |
| AE-13–15, 19, 31 | Shared Gemini transport, validated results, contextual vocabulary recall, spelling, conversation and transcript practice. Timed productive tasks retain responses and rubric when available | No acoustic scoring or verified accent recognition. Conversation turns and entire coach plans lack durable threads. Vocabulary recall uses meaning and initial. |
| AE-16–18, 22, 28 | Legacy exam review and separate timed skills lab, stored answer keys and results, delayed listening transcript, short placement screen | Seven tracks share a small original bank. Two reading passages and four listening scripts cannot support full mock exams. No official scores, validated equivalence, adaptive multi-section simulation or complete A1–C2 progression. Initial band is provisional. |
| AE-20, 21 | Organisation membership, verified staff, managers, teachers, enrolled learners, assignments, manual responses and feedback, CSV status export. Goals, due reviews, skill evidence, recent XP and topic accuracy | No full CMS, delegated settings, roster removal, bulk import, automated teacher weakness reports or guardian dashboard. Class submissions are shared explicitly and do not link private assessments automatically. |
| AE-23, 26–27, 33 | Indexed history, durable records, schema readiness check, paginated work and lazy dashboard modules | Profile returns current curriculum progress without pagination. Class lists are unbounded and staff report capped. Health does not probe every service. No production latency, capacity or bundle improvement measured. |

Additional regression addressed during review — login now updates hearts and streak from the locked row to avoid resetting concurrent progress. A simulated midnight rollover with parallel logins passed. Quota, audit and unsubmitted assessment retention still need a scheduled cleanup policy. Assessments can make duplicate rubric calls under simultaneous submissions even though only one result persists.

## Data and release procedure

Drizzle migration **0002_learning_safety.sql** extends students, events, writing submissions and exam results. Adds limits, audit, ai_usage, reviews, assessments, organisations, members, classes, enrolments, tasks and class_work. Foreign keys, unique membership, submission and review constraints and history indexes are in the SQL and snapshot. Courses and questions remain source-controlled. Student identities are reused for institutional roles. Detailed attempt snapshots use JSONB. No payment system was introduced.

1. Snapshot and restore to isolated Neon staging. Confirm migration journal and counts, test representative legacy users and assess index locking. Apply only outstanding reviewed migrations in order before starting this build. Check /api/health, history, email links and role boundaries. Never use a reset or destructive schema sync.
2. Configure secrets through the host using .env.example. Supply DATABASE_URL, a high-entropy AUTH_SECRET of at least 32 characters, APP_URL, MAIL_FROM, RESEND_API_KEY and an explicit verified STAFF_EMAILS list. Check the domain and cookie behaviour over HTTPS.
3. Keep GUARDIAN_FLOW_APPROVED false until counsel and safeguarding leads approve consent age, notices, data processing, withdrawal, retention, classroom sharing and legacy migration. CONSENT_AGE defaults to 13 and accepts 13–18. Changing CONSENT_POLICY_VERSION requires renewed approval. Existing affected accounts without a guardian need a verified support process before rollout.
4. Configure GEMINI_API_KEY server-side and check model access against the [Google catalog](https://ai.google.dev/gemini-api/docs/models) and [speech documentation](https://ai.google.dev/gemini-api/docs/speech-generation). GEMINI_MODEL and GEMINI_SPEECH_MODEL override defaults. Verify intelligibility, accuracy, school suitability and provider data handling with approved samples. Browser dictation may use an external speech service.
5. Run the checks below in staging, get academic and privacy sign-off, then canary. Monitor request errors, rate-limit events, usage and cost. On regression suspend affected flows, retain additive data and restore a compatible application build. An older build lacks the guardian gate, so isolate access before any rollback.

## AI and operations

The tutor uses profile, due count and recent error evidence for plans, explanations, practice, passages, vocabulary and scripts. Inputs are length limited, with basic identifier redaction. Text uses JSON mode and application validation. The shared provider sets an 18-second per-call timeout, one retry for eligible server errors, a rolling per-user quota and usage telemetry. The per-student daily cap is optional. Set AI_DAILY_CALLS to a positive integer to enforce it. Provider quotas and route rate limits still apply. Pricing variables are optional blended estimates per million tokens. Unknown cost stays unavailable. Provider success does not guarantee a usable grade. Missing grading returns an unavailable state, while some practice routes offer local content. No live billing or instructional quality was tested.

## Verification evidence

- Production build passed. TypeScript no-emit and ESLint with zero warnings passed. Git whitespace checks passed.
- npm test passed three top-level tests, two unit tests and one multi-step production-server integration test. The unit tests check placement continuity and track variants. PGlite applied migrations 0000–0002 with an existing student fixture before 0002. The suite verified retained XP, account and guardian lifecycle, signed expiry, repeated links, cross-origin rejection, throttling, class and student isolation, reward replay, rollover, spelling, due vocabulary scheduling, writing cache, failed grading, tutor output, exams and all lab skills. Simulated Google and Resend traffic. PGlite cannot establish Neon network or concurrency behaviour.
- npm run test:browser ran with Playwright Core 1.66.1 available via NODE_PATH and installed Edge. For a fresh checkout install playwright-core@1.66.1 separately with npm install --no-save --package-lock=false. Run after npm run build. Registration, login, dashboard, study, classes, history, lab and reading submission passed at 360 and 1280 CSS pixels. No physical microphone, audio quality, screen reader or multi-browser validation.
- npm audit --omit=dev found zero advisories. Full npm audit reported four moderate development findings in drizzle-kit, @esbuild-kit/esm-loader, @esbuild-kit/core-utils and esbuild. No high or critical findings. Review compatible tooling upgrades and retest generated SQL before adoption. No forced downgrade. Dependency scans cannot certify application security.

## Priority follow-up

Resolve consent and legacy access first. Validate the provider and migration in staging. Add teacher-reviewed level-specific materials, more independent forms, rubric calibration, assignment linking, content management, privacy operations and retention jobs. Load-test simultaneous assessment submissions, large rosters and shared school networks before increasing traffic.

## Changed and new endpoints

- POST /api/ai/conversation
- POST /api/ai/generate-question
- POST /api/ai/vocab-pack
- POST /api/ai/writing-feedback
- POST /api/assessment
- POST /api/auth/account
- POST /api/auth/guardian
- POST /api/auth/login
- POST /api/auth/logout
- POST /api/auth/register
- POST /api/books/progress
- POST /api/classes
- POST /api/drill
- POST /api/exam/generate
- POST /api/exam/submit
- GET /api/health
- POST /api/progress/submit
- POST /api/study

## Changed and new files relative to 2410d69

- .env.example
- docs/FINAL_IMPLEMENTATION_REPORT.md
- docs/IMPLEMENTATION_ROADMAP.md
- docs/MASTER_AUDIT.md
- drizzle/0002_learning_safety.sql
- drizzle/meta/_journal.json
- drizzle/meta/0002_snapshot.json
- package.json
- src/app/admin/page.tsx
- src/app/api/ai/conversation/route.ts
- src/app/api/ai/generate-question/route.ts
- src/app/api/ai/vocab-pack/route.ts
- src/app/api/ai/writing-feedback/route.ts
- src/app/api/assessment/route.ts
- src/app/api/auth/account/route.ts
- src/app/api/auth/guardian/route.ts
- src/app/api/auth/login/route.ts
- src/app/api/auth/logout/route.ts
- src/app/api/auth/register/route.ts
- src/app/api/books/progress/route.ts
- src/app/api/classes/route.ts
- src/app/api/drill/route.ts
- src/app/api/exam/generate/route.ts
- src/app/api/exam/submit/route.ts
- src/app/api/health/route.ts
- src/app/api/progress/submit/route.ts
- src/app/api/study/route.ts
- src/app/classes/page.tsx
- src/app/guardian/page.tsx
- src/app/history/page.tsx
- src/app/lab/page.tsx
- src/app/privacy/page.tsx
- src/app/study/page.tsx
- src/components/Access.tsx
- src/components/ClassExport.tsx
- src/components/ClassForm.tsx
- src/components/Lab.tsx
- src/components/learn/LearnDashboard.tsx
- src/components/learn/SpeakingStudioTab.tsx
- src/components/learn/VocabPhonicsTab.tsx
- src/components/Study.tsx
- src/data/paths.ts
- src/db/schema.ts
- src/lib/auth.ts
- src/lib/bank.ts
- src/lib/consent.ts
- src/lib/gemini.ts
- src/lib/guard.ts
- src/lib/practice.ts
- src/lib/provider.ts
- tests/bank.test.cjs
- tests/browser.cjs
- tests/local.cjs
- tests/studio.test.cjs
