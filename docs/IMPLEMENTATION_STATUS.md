# AECS English Studio — Implementation Status & Audit Tracker

Audited against repository `vampire3am/aecs-english-studio` at commit `8b3752c` (`main`).

## Baseline Checks (Phase 0)

| Check | Command | Baseline Result |
|---|---|---|
| TypeScript | `node_modules\.bin\tsc.cmd --noEmit` | **PASS** (0 errors) |
| ESLint | `npm run lint` | **PASS** (`eslint src --max-warnings=0`) |
| Production build | `npm run build` | **PASS** (`next build`, 53 routes compiled; relies on Google Fonts network) |
| Unit & API suite | `npm test` | **PASS** (9/9 passing on in-memory `@electric-sql/pglite`) |
| Catalogue suite | `node --test tests/catalogue.test.cjs` | **PASS** (1/1 passing; 198 catalogue activities graded) |
| Dependency audit | `npm audit --omit=dev` | **PASS** (0 production vulnerabilities) |

---

## Technical Findings (B01–B35)

| ID | Priority | Status | Location & Verification Evidence (`8b3752c`) | Phase |
|---|---|---|---|---|
| **B01** | P0 | **FIXED — TEST PASSING** | `src/app/api/auth/google/callback/route.ts`, `src/db/schema.ts`, `drizzle/0007_google_security_identity.sql`, `scripts/cleanup-google-accounts.mjs`: matches unique `google_sub` first, atomically replaces password hash + increments `version` + revokes unused `verify`/`reset`/`welcome` events + forces `ageConfirmed=false` on unverified claim. Tested in `tests/phase1-security.test.cjs` (attacker password & old cookie invalidated; `/admin` blocked). | Phase 1 |
| **B02** | P0 | **FIXED — TEST PASSING** | `src/app/api/auth/google/callback/route.ts`, `src/app/api/auth/google/complete/route.ts`, `src/app/register/page.tsx`, `src/components/Access.tsx`, `src/lib/auth.ts`, `src/lib/provider.ts`: holds uncreated Google users in `aecs_google_pending` sealed cookie until age & level confirmed; `<threshold` triggers guardian flow; `ageConfirmed` gates AI/recording endpoints. Tested in `tests/phase1-security.test.cjs`. | Phase 1 |
| **B03** | P0 | **FIXED — TEST PASSING** | `src/app/api/auth/account/route.ts`, `src/app/api/auth/google/route.ts`, `src/app/api/auth/google/callback/route.ts`, `src/lib/mail.ts`, `src/components/Access.tsx`: accepts valid password OR fresh Google re-auth (`purpose=delete`) OR single-use emailed `delete` link. Both passwordless paths tested in `tests/phase1-security.test.cjs`. | Phase 1 |
| **B04** | P0 | **FIXED — TEST PASSING** | `src/lib/consent.ts`: enforces 10-minute cooldown and 5/24h daily cap per student atomically in `invite()` while `/api/auth/guardian` keeps its generic `200` message. Tested in `tests/phase1-security.test.cjs` & `tests/studio.test.cjs`. | Phase 1 |
| **B05** | P0 | **FIXED — TEST PASSING** | `src/components/learn/LearnDashboard.tsx`: removed student age and `(<13)` from workspace header. Verified via source assertion in `tests/phase1-security.test.cjs`. | Phase 1 |
| **B06** | P0 | **FIXED — TEST PASSING** | `next.config.ts`: added `Content-Security-Policy-Report-Only`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy: microphone=(self), camera=(), geolocation=()`. Verified on `/login` in `tests/phase1-security.test.cjs`. | Phase 1 |
| **B07** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/app/api/assessment/route.ts:141`: `band=coalesce(band, ...)` prevents updating placement level on retake. | Phase 2 |
| **B08** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/bank.ts:4-47, 250+`: `placement` static array always presents same items; `place()` is overly sensitive to a single early slip. | Phase 2 |
| **B09** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/app/api/session/route.ts:265-270`: `Write from Dictation` scores `expected.filter((word, i) => actual[i] === word)` strictly by array index. | Phase 2 |
| **B10** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/app/api/session/route.ts:271-274`: other listening `script` tasks return strict binary `Number(norm(solution) === norm(response))`. | Phase 2 |
| **B11** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/app/api/session/route.ts:278-281`: exact equality lacks number/hyphen/US-UK spelling normalisation and per-question accepted-answer variants. | Phase 2 |
| **B12** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/adaptive.ts:90-100`: `examRigor` keys `'IELTS General'` and `'DET'` fail to match catalog paths `'IELTS General Training'` and `'Duolingo English Test'`; IELTS Academic & TOEFL hardcode `difficulty.C2`. | Phase 2 |
| **B13** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/academic.ts:44-50, 91`: prompts request `"Ultra-hard IELTS Band 9"` listening, 3 fixed options for all 80 objective items, and 700–800 / 850–950 words while rejecting only `< 430` / `< 640`. | Phase 2 / 5 |
| **B14** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/activity.ts:99-100`: `panel()` groups accuracy by `kind` (skill) across all CEFR levels and pathways without minimum-sample (`<10`) or 2-day mastery gates. | Phase 2 |
| **B15** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/practice.ts:19-26`, `src/lib/activity.ts:89-93`, `src/app/api/session/route.ts:355`, `src/data/journey.ts`: all compute day boundaries in `UTC` / Postgres `current_date`, ignoring `Asia/Kathmandu`. | Phase 2 |
| **B16** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/app/api/session/route.ts:350` updates `xp` only (`streak` and `last_active_date` untouched), while `activity.ts:89-93` calculates streak dynamically. | Phase 2 |
| **B17** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/catalog.ts`, `src/lib/extended.ts`, `src/lib/adaptive.ts`: reading items include 2-option prompts passed through with 2 options; tips sometimes point to answer sentences. | Phase 2 |
| **B18** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/adaptive.ts:171-183`: `Read and Select` accepts any alphabetic word from Gemini and trusts its `real` boolean with no dictionary/edit-distance check. | Phase 2 |
| **B19** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/bank.ts` / `src/components/Centre.tsx` / `Lab.tsx`: picture tasks reference `/range.svg` without a curated, non-repeating 30-photo / 20-diagram bank. | Phase 2 |
| **B20** | P0 | **INVESTIGATING / CODE CONFIRMED** | `src/app/api/session/route.ts:157-166`: returns `503` when Gemini fails `newQuestion()` rather than serving an unseen approved static bank item labelled `"Practice bank"`. | Phase 2 |
| **B21** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/provider.ts:71-79`: every failed retry and mock paper build deducts from `provider:<studentId>` daily budget. | Phase 3 |
| **B22** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/components/Mock.tsx:382-385`: requires `'audio/webm;codecs=opus'` exclusively, blocking Safari/iOS MP4/AAC recording. | Phase 3 / 5 |
| **B23** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/app/library/page.tsx:53, 99`: book links hardcode `href="/learn"`. | Phase 3 |
| **B24** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/returnPath.ts:5`: regex omits `/lab`, `/study`, `/history`, `/classes`, `/library`, and `/admin`. | Phase 3 |
| **B25** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/app/api/ai/conversation/route.ts:115`: returns hardcoded `'That sounds great!...'` fallback on AI failure. | Phase 2 |
| **B26** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/app/api/ai/vocab-pack/route.ts:111-126`: always returns the same 2 static cards (`resilient`, `articulate`) on failure. | Phase 2 |
| **B27** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/lib/exercise.ts:34`: `example.replace(target, '____')` can match substrings inside longer words. | Phase 2 |
| **B28** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/components/Centre.tsx:218`, `Lab.tsx:67`, `Dictate.tsx:51`: recognition hardcodes `r.lang = 'en-US'`. | Phase 3 |
| **B29** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/components/Access.tsx:230`: `Advanced` (`hard`) option only renders when `(profile?.age ?? age) >= 13`. | Phase 3 |
| **B30** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/components/Overview.tsx:159, 306`: renders `0m` in KPI pill and `0m 30s` in progress detail without shared formatting. | Phase 2 |
| **B31** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/components/Tools.tsx:806` & `src/app/api/journey/route.ts`: word form defaults level to `bands[0]` (`A1`) instead of requiring choice or `'Level not set'`. | Phase 2 |
| **B32** | P1 | **FIXED — TEST PASSING** | `src/components/Access.tsx`, `src/app/api/auth/register/route.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/account/route.ts`: replaced developer config instructions (`Vercel Environment Variables`, `GOOGLE_CLIENT_ID`, `Neon Postgres`) with learner-friendly copy while keeping server diagnostics in logs. Verified in `tests/phase1-security.test.cjs`. | Phase 1 |
| **B33** | P1 | **INVESTIGATING / CODE CONFIRMED** | `src/app/robots.ts` and `src/app/sitemap.ts` absent (`404`); private workspace pages lack unified unique titles/`noindex`. | Phase 7 |
| **B34** | P1 | **INVESTIGATING / CODE CONFIRMED** | `.github/workflows/checks.yml`: only runs `lint`, `build`, `npm test` (omits `tsc`, `catalogue.test.cjs`, `test:browser`, `npm audit`). | Phase 8 |
| **B35** | P1 | **INVESTIGATING / CODE CONFIRMED** | 7 separate CSS files (~126 KB total in `src/app/` & `components/`), unused Next starter SVGs (`next.svg`, `vercel.svg`, etc.) in `public/`, vendored `.gemini/` folder. | Phase 8 |

---

## Product Findings (F01–F14)

| ID | Status | Summary (`8b3752c`) | Phase |
|---|---|---|---|
| **F01** | **INVESTIGATING** | `/learn/course` jumps straight into quizzes; no structured guided lesson sequence with Nepali draft support. | Phase 4 |
| **F02** | **INVESTIGATING** | Dual studios (`/learn?tab=...` `LearnDashboard.tsx` vs `/learn/[section]` workspace) coexist. | Phase 3 |
| **F03** | **INVESTIGATING** | Resources view duplicates sidebar navigation tiles. | Phase 3 |
| **F04** | **INVESTIGATING** | Placement lives inside `/lab` instead of a dedicated adaptive `/placement` route & first-run step. | Phase 3 |
| **F05** | **INVESTIGATING** | `Tools.tsx:380` target score is free-form `<input>` instead of exam-calibrated numeric/band pickers. | Phase 3 |
| **F06** | **INVESTIGATING** | Mobile bottom navigation omits direct `Learn` tab. | Phase 3 |
| **F07** | **INVESTIGATING** | Landing/public sample asks for sign-in or converts open Writing/Speaking tasks to multiple choice. | Phase 7 |
| **F08** | **INVESTIGATING** | Missing 9 DET task types and 18 PTE Academic task types + TOEFL coverage gaps. | Phase 5 |
| **F09** | **INVESTIGATING** | Full timed mock exists for IELTS Academic only (DET, PTE, IELTS General mocks missing). | Phase 5 |
| **F10** | **INVESTIGATING** | Public homepage lacks centrally configured pricing, trainers, contact, and verified partner details. | Phase 7 |
| **F11** | **INVESTIGATING** | Tutor context remembers only short exchanges and lacks level/lesson/mistake context + `"Explain in Nepali"`. | Phase 4 |
| **F12** | **INVESTIGATING** | Referenced "10-day English booster" structured curriculum is not yet built. | Phase 4 |
| **F13** | **INVESTIGATING** | Public blue editorial pages and student workspace tokens need full design-system unification. | Phase 7 |
| **F14** | **INVESTIGATING** | Scroll-reveal sections risk staying invisible without JS/motion. | Phase 7 |
