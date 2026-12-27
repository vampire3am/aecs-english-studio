# Engineering audit · 2410d69

Baseline includes 15 APIs, six legacy domain tables and events, App Router pages, shared learning components, Drizzle migrations, Vercel config, the CI job and one production-server integration test. The previous hotfix handles rejected sessions. No separate server actions or gateway guard were present. See inventory below. Version evidence from npm ls includes Next 16.5.3, React 19.3.1, Neon 1.2.2, Drizzle 0.45.4, Google GenAI 3.12.0, jose 6.3.1 and Zod 4.6.7. No production write is part of this review.

|ID|Severity|Location at baseline|Behaviour and impact|Required behaviour and implementation|Dependencies|Acceptance test|
|---|---|---|---|---|---|---|
|AE-01|Critical|src/app/api/auth/register/route.ts POST|A guardian checkbox creates an active child login without independent approval|Gate login and cookie lookup on versioned consent and withdrawal|Mail, policy review, DB|Pending and withdrawn users cannot log in|
|AE-02|High|src/components/Access.tsx register|Form supplies only a declaration, no guardian contact|Request guardian contact and describe purpose|Consent endpoint|Same email rejected|
|AE-03|High|src/app/api/auth/login/route.ts POST|Unbounded synchronous scrypt and no account cooldown can exhaust workers|Async hash and durable request limits|Postgres|Parallel retries hit 429|
|AE-04|High|src/app/api/auth/account/route.ts POST|Reset requests have a cooldown but other actions lack shared controls|Apply same-origin checks, caps and security audit|Postgres|Cross-origin mutation denied|
|AE-05|High|src/app/api/auth/logout/route.ts POST|Removing a cookie leaves the old session valid|Revoke version on logout|Existing version|Old session returns 401|
|AE-06|High|src/lib/practice.ts practice|Count then insert races, excludes other POST routes|Atomic counter shared across instances|Migration|Concurrent requests respect quota|
|AE-07|High|src/app/api/drill/route.ts POST|Accepts public practice facts without attempt provenance|Bind rewards to issued tasks and throttle drills|Attempt IDs|Replayed answer cannot earn XP twice|
|AE-08|Medium|src/lib/practice.ts reward|One-heart floor and DB timezone differ from UTC login|Zero hearts allowed, UTC day reset, ledger|Migration|Five wrong answers and overnight recovery|
|AE-09|High|src/app/api/progress/submit/route.ts POST|Additive mastery ignores retention and mistakes|Use accuracy, time and spaced review|Schedule state|Wrong answer reduces score and schedules review|
|AE-10|High|src/app/api/ai/writing-feedback/route.ts POST|Paid request precedes deduplication and persists only a fragment|Reserve hash first and save rubric with model and correction|Migration, Gemini|Two matching requests use one model call|
|AE-11|Medium|src/app/history/page.tsx History|Thirty entries only, no revision comparison|Paginate by owner and render drafts and corrections|Feedback storage|Two revisions visible to owner only|
|AE-12|High|src/lib/gemini.ts evaluateWritingWithAI|Untrusted input embedded in rubric and a Band 8 rewrite requested|Separate policy, validate structured criteria and explain edits|Gemini|Malformed model response receives no grade|
|AE-13|High|src/app/api/ai/conversation/route.ts POST|Text-based fluency may imply acoustic evidence|Label estimates and save rubric feedback separately|Consent|No pronunciation grade from text|
|AE-14|Medium|src/app/api/ai/vocab-pack/route.ts POST|Cards lack contextual review schedule|Save vocabulary, context and due dates|Review storage|Due word returns after error|
|AE-15|High|src/app/api/ai/generate-question/route.ts POST|Question key removes answer but prompts and errors lack unified policy|Centralise model transport and validate tasks|SDK|Rejected output has safe fallback|
|AE-16|High|src/app/api/exam/generate/route.ts POST|Only generic MCQs, no timing or productive evidence|Versioned skills and exam blueprints|Question bank|Each blueprint starts a timed attempt|
|AE-17|High|src/app/api/exam/submit/route.ts POST|Temporary event is sole record of answers|Persist details and duration separately|Migration|Review survives event expiry|
|AE-18|High|src/components/learn/ListeningLabTab.tsx ListeningLabTab|Visible text and speech synthesis cannot establish listening comprehension|Separate audio-only tasks and reveal after submit|Speech provider|Pre-submit response excludes transcript|
|AE-19|Medium|src/components/learn/SpeakingStudioTab.tsx SpeakingStudioTab|Word overlap ignores order and acoustics|Label direct measures, add explicit prompt modes|Speech recognition|Mic unavailable and text-only paths work|
|AE-20|High|src/app/admin/page.tsx Reports|Email allowlist gives global visibility without tenant roles|Scope staff authority and restrict global access|Organisation membership|Other organisation cannot read class|
|AE-21|Medium|src/components/learn/LearnDashboard.tsx LearnDashboard|Lifetime stats lack actionable targets|Show recent work, weak areas, due items and goals|Ledger, review data|Empty and active student|
|AE-22|Medium|src/data/curriculum.ts GRAMMAR_TOPICS|Difficulty does not establish CEFR progression|Track internal placement and performance gates|Assessment results|Completion alone cannot unlock advancement|
|AE-23|Medium|src/db/schema.ts|History scans lack compound indexes and events mix purposes|Add history indexes and durable records|Additive SQL|Apply on populated baseline|
|AE-24|Medium|src/app/api/books/progress/route.ts POST|Chapter completion is self-reported|Keep participation separate from proficiency|Ledger|Repeat chapter yields no bonus|
|AE-25|High|src/app/privacy/page.tsx Privacy|Notices omit guardian withdrawal process|Explain access, processors and retention|Legal review|Guardian can suspend account|
|AE-26|Medium|src/app/api/auth/me/route.ts GET|No pagination on progress lists|Bound by curriculum and page histories|Session|Cross-student profile denied|
|AE-27|Medium|src/app/api/health/route.ts GET|Readiness checks only old schema|Check new relations and service readiness|Migration|Missing schema returns 503|
|AE-28|Medium|src/components/learn/MockExamTab.tsx MockExamTab|Full answer explanations not available after leaving|Provide durable exam review|Result details|Review after reload|
|AE-29|High|src/app/api/auth/register/route.ts duplicate check|409 discloses existing email|Generic response and out-of-band verification|Mail configuration|Indistinguishable signup response|
|AE-30|Medium|src/app/api/ai/writing-feedback/route.ts catch|Raw errors may contain private parameters|Sanitise logging and track failure categories|Logging|No text or credentials in logs|
|AE-31|Medium|src/components/learn/VocabPhonicsTab.tsx checkSpelling|Six static words and no adaptive review|Use due vocabulary practice|Review engine|Owner sees own words|
|AE-32|Medium|src/components/learn/WritingCoachTab.tsx handleSubmit|Feedback vanishes after navigation|Persist full feedback and allow revision|History|Compare successive corrections|
|AE-33|Medium|src/app/learn/page.tsx Studio|Shared imports load inactive tabs|Split inactive modules|Next dynamic|Production navigation test|

## Baseline inventory

Tracked source, configuration, dependencies, tests and local design tooling. Counts are bytes.
- .env.example (205)
- .gemini/settings.json (927)
- .gemini/skills/impeccable/SKILL.md (7976)
- .gemini/skills/impeccable/reference/adapt.md (11693)
- .gemini/skills/impeccable/reference/adapt.native.md (3968)
- .gemini/skills/impeccable/reference/android.md (4249)
- .gemini/skills/impeccable/reference/animate.md (8867)
- .gemini/skills/impeccable/reference/audit.md (12824)
- .gemini/skills/impeccable/reference/audit.native.md (9388)
- .gemini/skills/impeccable/reference/bolder.md (3498)
- .gemini/skills/impeccable/reference/clarify.md (4684)
- .gemini/skills/impeccable/reference/colorize.md (4623)
- .gemini/skills/impeccable/reference/component-review.md (8080)
- .gemini/skills/impeccable/reference/craft-floor.md (4072)
- .gemini/skills/impeccable/reference/craft.md (560)
- .gemini/skills/impeccable/reference/critique-rubric.md (20433)
- .gemini/skills/impeccable/reference/critique.md (20201)
- .gemini/skills/impeccable/reference/degraded/asset-producer.md (8519)
- .gemini/skills/impeccable/reference/degraded/documenter.md (3857)
- .gemini/skills/impeccable/reference/degraded/finish-reviewer.md (16788)
- .gemini/skills/impeccable/reference/degraded/manual-edit-applier.md (6788)
- .gemini/skills/impeccable/reference/degraded/motion-reviewer.md (6694)
- .gemini/skills/impeccable/reference/delight.md (3786)
- .gemini/skills/impeccable/reference/distill.md (5716)
- .gemini/skills/impeccable/reference/doctor.md (3908)
- .gemini/skills/impeccable/reference/document.md (14042)
- .gemini/skills/impeccable/reference/extract.md (3385)
- .gemini/skills/impeccable/reference/generate.md (8219)
- .gemini/skills/impeccable/reference/harden.md (11708)
- .gemini/skills/impeccable/reference/hooks.md (10662)
- .gemini/skills/impeccable/reference/init.md (8854)
- .gemini/skills/impeccable/reference/ios.md (3863)
- .gemini/skills/impeccable/reference/layout.md (5265)
- .gemini/skills/impeccable/reference/live-setup.md (6018)
- .gemini/skills/impeccable/reference/live.md (24276)
- .gemini/skills/impeccable/reference/mode-operate.md (4737)
- .gemini/skills/impeccable/reference/mode-persuade.md (3657)
- .gemini/skills/impeccable/reference/mode-read.md (4417)
- .gemini/skills/impeccable/reference/new-work-comp.md (14614)
- .gemini/skills/impeccable/reference/new-work-world.md (20931)
- .gemini/skills/impeccable/reference/new-work.md (23155)
- .gemini/skills/impeccable/reference/onboard.md (8201)
- .gemini/skills/impeccable/reference/operate.md (4368)
- .gemini/skills/impeccable/reference/optimize.md (7834)
- .gemini/skills/impeccable/reference/overdrive.md (9298)
- .gemini/skills/impeccable/reference/polish.md (5885)
- .gemini/skills/impeccable/reference/quieter.md (5074)
- .gemini/skills/impeccable/reference/region-map.md (3387)
- .gemini/skills/impeccable/reference/routing.md (3493)
- .gemini/skills/impeccable/reference/shape.md (3743)
- .gemini/skills/impeccable/reference/typeset.md (7151)
- .gemini/skills/impeccable/reference/visualize.md (14143)
- .gemini/skills/impeccable/scripts/VERSION (8)
- .gemini/skills/impeccable/scripts/command-metadata.json (8416)
- .gemini/skills/impeccable/scripts/data/font-index-failures.json (2557)
- .gemini/skills/impeccable/scripts/data/font-index.json (1100013)
- .gemini/skills/impeccable/scripts/engine-checksums.txt (796)
- .gemini/skills/impeccable/scripts/impeccable (33387)
- .gemini/skills/impeccable/scripts/impeccable.cmd (32500)
- .gemini/skills/impeccable/scripts/live-browser-dom.js (12603)
- .gemini/skills/impeccable/scripts/live-browser-ignores.js (10669)
- .gemini/skills/impeccable/scripts/live-browser-session.js (6021)
- .gemini/skills/impeccable/scripts/live-browser.js (583563)
- .gemini/skills/impeccable/scripts/modern-screenshot.umd.js (29304)
- .github/workflows/checks.yml (355)
- .gitignore (580)
- .impeccable/config.json (119)
- .impeccable/design.json (9446)
- DESIGN.md (5097)
- PRODUCT.md (772)
- README.md (3712)
- drizzle.config.ts (226)
- drizzle/0000_baseline.sql (3622)
- drizzle/0001_studio.sql (1603)
- drizzle/meta/0000_snapshot.json (14061)
- drizzle/meta/0001_snapshot.json (17135)
- drizzle/meta/_journal.json (336)
- eslint.config.mjs (483)
- next.config.ts (335)
- package-lock.json (304933)
- package.json (924)
- public/aecs-logo.jpg (66940)
- public/file.svg (391)
- public/flight.svg (609)
- public/globe.svg (1035)
- public/next.svg (1375)
- public/range.svg (43146)
- public/vercel.svg (128)
- public/window.svg (385)
- src/app/account/page.tsx (1331)
- src/app/admin/page.tsx (3538)
- src/app/api/ai/conversation/route.ts (4690)
- src/app/api/ai/generate-question/route.ts (4227)
- src/app/api/ai/vocab-pack/route.ts (3385)
- src/app/api/ai/writing-feedback/route.ts (2466)
- src/app/api/auth/account/route.ts (4475)
- src/app/api/auth/login/route.ts (2454)
- src/app/api/auth/logout/route.ts (213)
- src/app/api/auth/me/route.ts (1543)
- src/app/api/auth/register/route.ts (3301)
- src/app/api/books/progress/route.ts (1614)
- src/app/api/drill/route.ts (1409)
- src/app/api/exam/generate/route.ts (14995)
- src/app/api/exam/submit/route.ts (1811)
- src/app/api/health/route.ts (563)
- src/app/api/progress/submit/route.ts (2069)
- src/app/courses/page.tsx (1614)
- src/app/favicon.ico (15086)
- src/app/globals.css (2227)
- src/app/grammar/page.tsx (485)
- src/app/history/page.tsx (2961)
- src/app/layout.tsx (1295)
- src/app/learn/error.tsx (330)
- src/app/learn/page.tsx (1766)
- src/app/library/page.tsx (4864)
- src/app/login/page.tsx (273)
- src/app/page.tsx (4846)
- src/app/practice/page.tsx (1383)
- src/app/privacy/page.tsx (1732)
- src/app/recover/page.tsx (275)
- src/app/register/page.tsx (276)
- src/app/reset/page.tsx (273)
- src/app/studio.css (11354)
- src/app/verify/page.tsx (274)
- src/components/Access.tsx (6555)
- src/components/AecsBrand.tsx (503)
- src/components/GrammarExplorer.tsx (10141)
- src/components/LandingDemo.tsx (7698)
- src/components/Site.tsx (2023)
- src/components/learn/BookLibraryTab.tsx (10176)
- src/components/learn/ChallengeModal.tsx (16322)
- src/components/learn/LearnDashboard.tsx (18492)
- src/components/learn/ListeningLabTab.tsx (9184)
- src/components/learn/MockExamTab.tsx (3969)
- src/components/learn/SpeakingStudioTab.tsx (15747)
- src/components/learn/VocabPhonicsTab.tsx (12240)
- src/components/learn/WritingCoachTab.tsx (10593)
- src/data/books.ts (14741)
- src/data/curriculum.ts (27945)
- src/data/drills.ts (658)
- src/db/index.ts (642)
- src/db/schema.ts (4492)
- src/lib/auth.ts (3263)
- src/lib/exercise.ts (1410)
- src/lib/gemini.ts (10467)
- src/lib/practice.ts (2656)
- tests/local.cjs (1422)
- tests/studio.test.cjs (6138)
- tsconfig.json (704)
