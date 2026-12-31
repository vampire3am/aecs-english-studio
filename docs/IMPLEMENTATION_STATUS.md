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
| **B07** | P0 | **FIXED — TEST PASSING** | `src/app/api/assessment/route.ts`: keeps all attempts in `assessments`, updates `students.band` cleanly on retake, returns `priorBand` + `suggestPlanUpdate` without overwriting study plans automatically. Tested in `tests/phase2-quality-scoring.test.cjs`. | Phase 2 |
| **B08** | P0 | **FIXED — TEST PASSING** | `src/lib/bank.ts`: rotated `placementAlternate` pool across variants; `place()` handles single slips using cumulative tier scoring (`11/12` with 1 A2 slip stays C2). Tested in `tests/bank.test.cjs` & `tests/phase2-quality-scoring.test.cjs`. *(Full adaptive `/placement` built in Phase 3).* | Phase 2 / 3 |
| **B09** | P0 | **FIXED — TEST PASSING** | `src/lib/answer.ts`, `src/app/api/session/route.ts`: Longest Common Subsequence word alignment scores `Write from Dictation` accurately even when early words are skipped (`7/8` tested in `tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B10** | P0 | **FIXED — TEST PASSING** | `src/lib/answer.ts`, `src/app/api/session/route.ts`: `Listen and Type`, `Listen and Repeat`, and `Dictation` award aligned partial word credit and show missed/changed words cleanly (`tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B11** | P0 | **FIXED — TEST PASSING** | `src/lib/answer.ts`, `src/app/api/session/route.ts`: `matchShortAnswer` normalizes numbers (`"7"`/`"seven"`), hyphens, punctuation, and UK/US spelling pairs + `acceptedAnswers` without loose fuzzy matching (`tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B12** | P0 | **FIXED — TEST PASSING** | `src/lib/adaptive.ts`: typed `examRigor` exhaustively over `ExamPath` (`Duolingo English Test`, `IELTS General Training`, etc.) and matched calibrated CEFR difficulty instead of forcing C2. Tested in `tests/phase2-quality-scoring.test.cjs`. | Phase 2 |
| **B13** | P0 | **FIXED — TEST PASSING** | `src/lib/academic.ts`, `src/components/Mock.tsx`, `src/data/mock.ts`: calibrated Listening (`700–800w` prompt / `650w` validation) and Reading (`850–950w` prompt / `760w` validation), mixed TFNG/completion/matching, and displays `bandRange` + `"Unofficial practice estimate"` (`tests/phase5-exams.test.cjs`). | Phase 2 / 5 |
| **B14** | P0 | **FIXED — TEST PASSING** | `src/lib/mastery.ts`, `src/lib/activity.ts`, `src/components/Overview.tsx`: groups skill progress per `(skill, level, pathway)` with central mastery config (`>=10` answers across `>=2` days at `>=80%`); displays `"Not enough practice yet (N of 10)"` below 10 attempts. | Phase 2 |
| **B15** | P0 | **FIXED — TEST PASSING** | `drizzle/0008_timezone_streaks_mastery.sql`, `src/lib/time.ts`, `src/data/journey.ts`, `src/lib/activity.ts`, `src/app/learn/[section]/page.tsx`: stored `time_zone` (`Asia/Kathmandu` default) and unified local date calculation across plans, streaks, words, and dashboards (`tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B16** | P0 | **FIXED — TEST PASSING** | `src/lib/streak.ts`, `src/lib/practice.ts`, `src/app/api/session/route.ts`: shared `dailyProgressSql` updates `students.xp`, `streak`, `hearts`, and `last_active_date` on session submissions cleanly (`tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B17** | P0 | **FIXED — TEST PASSING** | `src/lib/catalog.ts`, `src/lib/extended.ts`, `src/lib/adaptive.ts`: upgraded all 40 non-`Read and Select` 2-option items to 3 (A1) / 4 (A2–C2) plausible options and stripped answer-locating tips (`tests/catalogue.test.cjs` + `tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B18** | P0 | **FIXED — TEST PASSING** | `src/lib/lexicon.ts`, `src/lib/adaptive.ts`: validates `Read and Select` against reviewed CEFR real lexicon and rejects nonwords found in dictionary or within 1 edit / stem edit (`vellicant` rejected in `tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B19** | P0 | **FIXED (20 PTE DIAGRAMS) / DET PHOTOS PENDING OWNER** | `src/data/images.ts`, `public/diagrams/pte-01..20.svg`, `src/components/Centre.tsx`, `src/components/Lab.tsx`: shipped 20 original PTE diagrams + 10-attempt non-repeating selector; awaiting 30 licensed real-world DET photos from studio owner (`DET_VERIFIED_PHOTO_COUNT = 0`). | Phase 2 |
| **B20** | P0 | **FIXED — TEST PASSING** | `src/app/api/session/route.ts`, `src/components/Centre.tsx`: falls back to an unseen approved static bank question labelled `"Practice bank"` when Gemini is unavailable (`tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B21** | P1 | **FIXED — TEST PASSING** | `src/lib/provider.ts`, `src/lib/academic.ts`, `src/lib/neuralAudio.ts`, `src/app/api/academic/route.ts`: separated `system:academic` budget from student allowance (`hasQuotaHeadroom` reserves marking calls; provider errors refund `hits`; `tests/phase3-studio.test.cjs`). | Phase 3 |
| **B22** | P1 | **FIXED — TEST PASSING** | `src/components/Mock.tsx`, `src/app/api/academic/route.ts`, `src/lib/provider.ts`: detects WebM/MP4/Ogg support, adds pre-exam mic test, verifies container magic bytes + MIME type on server (`tests/phase3-studio.test.cjs`). | Phase 3 / 5 |
| **B23** | P1 | **FIXED — TEST PASSING** | `src/app/library/page.tsx`, `src/components/BookReader.tsx`, `src/app/learn/[section]/page.tsx`: book cards link to `/learn/resources?book=<slug>` preserved across login, with inline chapter reader (`tests/phase3-studio.test.cjs`). | Phase 3 |
| **B24** | P1 | **FIXED — TEST PASSING** | `src/lib/returnPath.ts`: allowlists `/lab`, `/placement`, `/study`, `/history`, `/classes`, `/library`, `/admin` and safe `?book=` query (`tests/phase3-studio.test.cjs`). | Phase 3 |
| **B25** | P1 | **FIXED — TEST PASSING** | `src/app/api/ai/conversation/route.ts`, `src/components/learn/SpeakingStudioTab.tsx`: returns `503` honest unavailable error and restores drafted user message on failure instead of canned `"That sounds great!"` (`tests/studio.test.cjs` & `tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B26** | P1 | **FIXED — TEST PASSING** | `src/app/api/ai/vocab-pack/route.ts`: uses reviewed level-keyed fallback deck excluding `avoidWords` and already saved words (`tests/phase2-quality-scoring.test.cjs` & `tests/studio.test.cjs`). | Phase 2 |
| **B27** | P1 | **FIXED — TEST PASSING** | `src/lib/exercise.ts`: replaces target cloze blank by word-token index rather than substring match (`tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B28** | P1 | **FIXED — TEST PASSING** | `src/lib/accent.ts`, `src/components/Dictate.tsx`, `src/components/Centre.tsx`, `src/components/Lab.tsx`: shared UK (`en-GB`), US (`en-US`), AU (`en-AU`), and IN (`en-IN`) accent preference saved per learner (`tests/phase3-studio.test.cjs`). | Phase 3 |
| **B29** | P1 | **FIXED — TEST PASSING** | `src/components/Access.tsx`: always displays `Advanced` (`hard`) option with clear under-13 consent notice (`tests/phase3-studio.test.cjs`). | Phase 3 |
| **B30** | P1 | **FIXED — TEST PASSING** | `src/lib/mastery.ts`, `src/components/Overview.tsx`: unified `formatDuration()` prints `"under 1 min"` consistently for `< 60s` (`tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B31** | P1 | **FIXED — TEST PASSING** | `src/components/Tools.tsx`, `src/app/api/journey/route.ts`: added explicit `"Level not set"` option instead of silently defaulting vocabulary items to `A1` (`tests/phase2-quality-scoring.test.cjs`). | Phase 2 |
| **B32** | P1 | **FIXED — TEST PASSING** | `src/components/Access.tsx`, `src/app/api/auth/register/route.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/account/route.ts`: replaced developer config instructions (`Vercel Environment Variables`, `GOOGLE_CLIENT_ID`, `Neon Postgres`) with learner-friendly copy while keeping server diagnostics in logs. Verified in `tests/phase1-security.test.cjs`. | Phase 1 |
| **B33** | P1 | **FIXED — TEST PASSING** | `src/app/robots.ts`, `src/app/sitemap.ts`, page/layout metadata: added `/robots.txt`, `/sitemap.xml`, unique public route `<title>` tags, and `noindex, nofollow` across private/auth routes (`tests/phase7-public.test.cjs`). | Phase 7 |
| **B34** | P1 | **FIXED — TEST PASSING** | `.github/workflows/checks.yml`, `package.json`, `src/app/layout.tsx`, `src/app/fonts/*.woff2`: added `typecheck`, `test:catalogue`, `test:phases`, Playwright `test:browser`, and `npm audit` to CI, plus self-hosted WOFF2 fonts via `next/font/local` so builds run offline (`tests/phase8-qa.test.cjs`). | Phase 8 |
| **B35** | P1 | **FIXED (CSS TOKENS + UNUSED SVGS) / `.gemini/` AWAITING OWNER PERMISSION** | `src/app/tokens.css`, `src/app/layout.tsx`, `README.md`: introduced unified CSS token layer (`tokens.css`) and removed unused Next starter SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`). Kept `.gemini/` untouched per hard rule until owner confirms deletion (`tests/phase8-qa.test.cjs`). | Phase 8 |

---

## Product Findings (F01–F14)

| ID | Status | Summary (`8b3752c`) | Phase |
|---|---|---|---|
| **F01** | **FIXED — TEST PASSING** | `drizzle/0009_lessons_curriculum.sql`, `src/lib/lessons.ts`, `src/lib/curriculumService.ts`, `src/components/LessonPlayer.tsx`, `src/app/classes/curriculum/page.tsx`, `src/components/GrammarExplorer.tsx`: built relational `level -> unit -> lesson -> activity` curriculum with 8-stage lesson player, teacher approval console (`/classes/curriculum`), A1 "Daily routines" draft unit (3 lessons), and all 34 grammar module links (`tests/phase4-teach.test.cjs`). | Phase 4 |
| **F02** | **FIXED — TEST PASSING** | `src/proxy.ts`, `src/app/learn/page.tsx`: legacy `/learn?tab=...` links redirect synchronously (`307`) to the unified studio sections (`tests/phase3-studio.test.cjs`). | Phase 3 |
| **F03** | **FIXED — TEST PASSING** | `src/app/learn/[section]/page.tsx`: grouped Resources into Core workshops, Language & books, and Assessments & classes with zero `?tab=` URLs (`tests/phase3-studio.test.cjs`). | Phase 3 |
| **F04** | **FIXED — TEST PASSING** | `src/lib/placement.ts`, `src/app/api/placement/route.ts`, `src/components/PlacementRunner.tsx`, `src/app/placement/page.tsx`, `src/components/Access.tsx`: 15-question adaptive A1–C2 placement test with optional writing/speaking, strengths, focus areas, and direct `"Start here"` onboarding (`tests/phase3-studio.test.cjs`). | Phase 3 |
| **F05** | **FIXED — TEST PASSING** | `src/components/Tools.tsx`: replaced open text target field with calibrated score pickers (DET `10–160` step 5, IELTS `0.0–9.0` step 0.5, PTE `10–90`, TOEFL `0–120`, CEFR `A1–C2`; `tests/phase3-studio.test.cjs`). | Phase 3 |
| **F06** | **FIXED — TEST PASSING** | `src/components/WorkspaceShell.tsx`, `src/app/cabin.css`: desktop sidebar grouped under `Learning` and `My space`, and mobile bottom bar updated to `Home, Learn, Practice, Exams, More` (`tests/phase3-studio.test.cjs`). | Phase 3 |
| **F07** | **FIXED — TEST PASSING** | `src/components/Trial.tsx`: open sample Writing (live draft analysis) and Speaking (local `MediaRecorder` playback) work directly on `/` without login (`tests/phase7-public.test.cjs`). | Phase 7 |
| **F08** | **FIXED — TEST PASSING** | `docs/exam-formats.md`, `src/data/examBlueprints.ts`, `src/app/api/exams/mock/route.ts`, `src/components/ExamRoom.tsx`, `src/components/AudioPractice.tsx`: added all 13 official DET task types (9 new), all 22 official PTE Academic types (18 new incl. Summarize Group Discussion & Respond to a Situation), updated TOEFL iBT types, and real audio recording across all speaking tasks (`tests/phase5-exams.test.cjs`). | Phase 5 |
| **F09** | **FIXED — TEST PASSING** | `src/data/examBlueprints.ts`, `src/components/ExamMockRunner.tsx`, `src/app/api/exams/mock/route.ts`, `src/app/learn/[section]/page.tsx`: added full resumable practice mocks for Duolingo English Test, PTE Academic, IELTS General Training, and TOEFL iBT with strategy guides, untimed/timed modes, and `"unofficial practice estimate"` labels (`tests/phase5-exams.test.cjs`). | Phase 5 |
| **F10** | **FIXED — TEST PASSING** | `src/data/siteSettings.ts`, `src/app/page.tsx`: moved business credentials/contact/trainers/pricing into a central settings file hiding unconfirmed blocks and stripped technical jargon (`tests/phase7-public.test.cjs`). | Phase 7 |
| **F11** | **FIXED — TEST PASSING** | `src/app/api/journey/route.ts`, `src/components/Tools.tsx`: expanded tutor context to 12 prior turns plus level, active structured lesson progress, and unresolved `notebook` mistakes, with `"Explain in Nepali"` toggle (`tests/phase4-teach.test.cjs`). | Phase 4 |
| **F12** | **FIXED — TEST PASSING** | `src/lib/lessons.ts`: authored all 10 lessons of the 10-day English booster curriculum in draft (sentence building, tenses, stories, articles/prepositions, dictation, pronunciation contrasts, 60s picture description, 100w linking, summarising, final review/mini-test) gated until teacher approval (`tests/phase4-teach.test.cjs`). | Phase 4 |
| **F13** | **FIXED — TEST PASSING** | `src/app/cabin.css`: aligned student workspace accent tokens (`#1754d8`, `#1748c2`, `#edf3ff`) and display heading font (`--font-display`) with public studio theme (`tests/phase7-public.test.cjs`). | Phase 7 |
| **F14** | **FIXED — TEST PASSING** | `src/components/KineticText.tsx`, `src/app/atlas.css`: removed SSR `is-pending` `opacity: 0` & scroll-timeline low-opacity hide so sections render visible immediately without JS (`tests/phase7-public.test.cjs`). | Phase 7 |

---

## Phase 6 Trustworthy AI Feedback & Calibration Status

| Requirement | Status | Summary & Evidence |
|---|---|---|
| Structured AI feedback (`scoreRange`, 2 strengths, 3 quoted priority fixes, rewrite, exercise, beta label, answer preservation) | **FIXED — TEST PASSING** | `src/lib/feedbackFormat.ts`, `src/app/api/session/route.ts`, `src/app/api/ai/writing-feedback/route.ts`, `src/components/Centre.tsx`, `src/components/ExamMockRunner.tsx` (`tests/phase6-ai-eval.test.cjs`). |
| Teacher calibration (`30` writing + `30` speaking teacher-marked samples) | **BLOCKED — REASON DOCUMENTED** | `scripts/eval-teacher-calibration.mjs` & `docs/calibration/README.md` implemented and verified (`MAE` evaluation passes with `samples.json` fixtures); production dataset (`docs/calibration/samples.json`) requires 30 writing and 30 speaking samples graded by AECS teachers. AI estimates remain labelled `"beta"` & `"unofficial practice estimate"`. |
| `"Ask a teacher to review"` workflow | **FIXED — TEST PASSING** | `src/app/api/classes/review-request/route.ts`, `src/components/Centre.tsx`: verifies active class enrolment (`403` otherwise) and files pending submission under teacher queue on `/classes` (`tests/phase6-ai-eval.test.cjs`). |

---

## Owner / Teacher / External Blockers Remaining

1. **`B19` (30 Licensed DET Real-World Photos):** 20 original PTE charts/diagrams are shipped and wired cleanly; `DET_VERIFIED_PHOTO_COUNT` stays `0` until the studio owner supplies 30 licensed photographic scenes with alt text and teacher key points.
2. **Phase 6 Calibration Dataset (`30` writing + `30` speaking samples):** Calibration harness (`scripts/eval-teacher-calibration.mjs`) is ready; awaiting real AECS teacher-graded samples in `docs/calibration/samples.json`. AI scoring stays marked `"beta"` and `"unofficial practice estimate"`.
3. **Phase 4 Draft Publishing (`F01`, `F12`):** Full A1 Unit (`Daily routines`, 3 lessons) and 10-day English booster (10 lessons + Nepali notes) remain in `'draft'` until an AECS teacher/staff member reviews and approves them at `/classes/curriculum`.
4. **`F10` (Confirmed Centre Details):** Unconfirmed business claims (`Official DET Partner`, certified trainer badge, `Bagbazar, Kathmandu`, `9851350163`, trainer roster, pricing) are hidden via `src/data/siteSettings.ts` until confirmed.
5. **`B35` (`.gemini/` Directory):** Retained untouched until owner explicitly confirms deletion.
6. **Production Database Cleanup (`B01`):** Reviewed dry-run-first script `scripts/cleanup-google-accounts.mjs` must be run manually by the operator against production with `DATABASE_URL` when ready (along with resetting `STAFF_EMAILS` passwords).
7. **Browser & E2E Notes (Phase 8):** Tested `/`, `/register`, `/login`, `/placement`, `/learn`, `/learn/course`, `/learn/exams`, `/learn/exams?path=Duolingo%20English%20Test&preset=full`, and `/classes/curriculum` on `1280x800` and `390x844` in light & dark mode with `0` console errors and `0` horizontal overflow. Also note `npm run test:browser` (`tests/browser.cjs`) is wired in `.github/workflows/checks.yml` (runs headless Chromium after installing `playwright-core` in CI; `playwright-core` is not installed locally in `devDependencies` per zero-extra-dependency rule).
