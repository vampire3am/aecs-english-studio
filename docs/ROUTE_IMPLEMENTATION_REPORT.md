# AECS English learning workspace verification

Branch `feature/learner-evidence` from `8f794e2`. The production baseline was https://acs-english-platform.vercel.app/. This branch has not been deployed. No schema, dependency, secret or configuration changes are required.

## Production evidence and diagnosis

A signed-out browser at 390 px reached login from every protected route below. Production first returned a streamed 200 response. A temporary adult account registered, logged in and reached every learning page and account at 390 × 830 without horizontal overflow. Each page showed its own heading and interactive content and cleared the loader in 0.94–1.96 seconds on this run. The account was deleted and the session endpoint then returned 401. Normal operational logs may remain.

“Opening your workspace” is the fallback in LearningLoader, used during server session checks and streamed Suspense rendering. An HTML snapshot or interrupted script/stream can leave the initial shell visible. I found no permanent authenticated hang in the live checks. The branch redirects missing cookies before streaming, preserves approved destinations and task parameters across login, and retains database verification of session and consent. An expired or invalid cookie still requires server verification. A slow hydrated request now offers reload after eight seconds. JavaScript is required for interaction. The existing learn error boundary offers retry.

## Route matrix

Each learning route below passed signed-in rendering and guest redirection on production. The local production build passed browser layout checks at 360, 768, 1024 and 1440 px for the homepage and all ten learning routes. All learning sections share loading and retry handling. Empty states and save boundaries are distinguished below. No per-route database outage or physical device testing was performed.

| Route | Rendering, data and actions | Evidence, empty state and limits |
| --- | --- | --- |
| / | Existing public platform introduction links to study plans, courses, exams and tutor. Static content needs no student data. | Public 200. Responsive layout checked. No progress writes. |
| /register, /login | Public Access forms use auth endpoints and surface pending, validation and connection states. Login checks a restricted return path. | Production registration and login worked. Isolated tests cover invalid input, guardian controls and redirects. Live email delivery was not tested. |
| /account | Protected profile and account management with a new explicit sign-out control. | Production profile rendered and account deletion invalidated the session. Local browser verified logout. |
| /learn | Reads goals, assessments, recalls, vocabulary and notebook. Shows a starting level or placement estimate, target, daily elapsed time, submitted work, rubric and accuracy trends, actual practice streak and recent results. Links open the selected item or revision area. | Production empty and returning learner inspected. The branch shows missing grades explicitly. Local browser verified 18 distinct links and matched all three initial recommended task IDs to session requests. |
| /learn/plan | Saved goals and calendar include level, target, exam path, date, focus, time and study days. Generation distributes available skills and schedules revision. Skip, move and regenerate are supported. | Production plan saved. Browser generated and skipped tasks. Integration confirmed completion on reload. Future tasks must be moved to today to start from the plan. Without saved goals the schedule is a suggestion. Regeneration is manual. |
| /learn/practice | Catalogue plus student pathway. A selected item opens a focused start screen. Timers, response validation, objective explanations, AI reviews, attempt history and notebook updates use the session endpoint. | Live wrong and correct answers persisted. Live writing saved ungraded and listening returned 503. Local tests covered all 198 items, a forced audio outage, search/filter selection and an injected 503 followed by retry. |
| /learn/course | Structured A1–C2 lessons use submitted item IDs and pass criteria to select the next exercise. | Zero milestones until criteria are met. Correct objective answers or at least 2/4 in every text criterion count. Ungraded work does not pass. No official certification. |
| /learn/exams | Separate exam guides and task filters, timed sets, saved rehearsal sequence and new submitted activity counts per path. | Empty pathways show zero submissions. Browser tested timed writing and resumed a four-skill CEFR rehearsal. These are practice pathways, not full official exams. |
| /learn/tutor | Owner-scoped saved dialogue, recent results, goals, open mistakes and due work feed Gemini. A question can start an empty conversation. | Live tutor returned a lesson and exercise. Isolated tests checked repeated requests. Dashboard Gemini selection is limited to due items with evidence. The server builds the numerical explanation. Freeform chat remains generative. |
| /learn/progress | Same saved assessment and recall queries as the dashboard, with recent results and history. Compares the last seven days with the preceding seven when both have grades. | Live view changed after submissions. Local checks verified text reviews and returning results. Time measures elapsed assessment seconds, including pauses. Missing grades never become zero accuracy. |
| /learn/notebook | Owner-filtered errors, retry links and reviewed status. Incorrect answers reopen notes. A successful retry resolves them. Text reviews with any criterion below 3/4 prompt revision. | Production wrong answer appeared, then resolved on correct retry. Empty view links to practice. Cross-account exclusion tested. |
| /learn/words | Stored dictionary and recall history, edits, due dates and spaced review. Saves recall and applicable plan completion in the same SQL statement. | Production save and recall worked. Local tests rejected early repeats and checked isolation. Empty state opens the add form. |
| /learn/resources | Static reference and workshop directory with a return to the plan. | No independent progress or AI call. The linked tools own their records. All 14 resource links were present. Individual legacy workshops were not exhaustively exercised or merged into assessment statistics. |

## Verification on the branch

- `npm run build` passed with Next.js 16.5.3 and the request proxy.
- `node_modules/.bin/tsc.cmd --noEmit` and `npm run lint` exited 0.
- `npm test` passed 5/5 with no skips, including the isolated database integration suite.
- `node --test tests/catalogue.test.cjs` passed 1/1. All 198 tasks started, accepted a submission and returned the expected objective grade or validated mock text review. This exercises server handlers, not 198 individual browser sessions.
- `node tests/browser.cjs` passed in Edge with Playwright Core supplied from the external test workspace. Covered slow loading, reduced motion, mobile menu, empty dashboard, navigation, task selection, error recovery, submission, progress, recordings, rehearsal resume, tutor, recall and logout.
- Test backend used disposable PGlite with provider doubles. Production checks ran on the pre-change application with real services. They do not establish that the new build works with live provider credentials.

## Release checks still open

Live writing returned no rubric. The branch sends a JSON schema for assessment and recommendation responses and retains ungraded submissions on failure. The live provider failure cause was not confirmed. Verify real Gemini grading and dashboard selection after deployment. Listening now falls back to 27 synthetic English recordings generated locally with Windows Zira and encoded with FFmpeg from the existing catalogue scripts. Filenames use the first 16 hex digits of the script SHA-256. The bank test requires a matching recording for every script. A simulated outage verified the served file. Audio quality and real Azure microphone grading were not evaluated on production. No credentials or student recordings are included.

## Exact changed files

- `docs/ROUTE_IMPLEMENTATION_REPORT.md`
- `public/listening/1c1afe457cb2eecd.mp3`
- `public/listening/1c1bdec07c451846.mp3`
- `public/listening/1e368e94d0580356.mp3`
- `public/listening/207d944aaba23397.mp3`
- `public/listening/3c596569d37e53b1.mp3`
- `public/listening/3f55acea116414b0.mp3`
- `public/listening/424bce4ccedd5948.mp3`
- `public/listening/44912820a433f051.mp3`
- `public/listening/537425a2d7450839.mp3`
- `public/listening/69cfeb00875994e9.mp3`
- `public/listening/6aa483f4df950678.mp3`
- `public/listening/6b7a55063dd3c681.mp3`
- `public/listening/71e1e2a28a628d76.mp3`
- `public/listening/76a6902a8e030b63.mp3`
- `public/listening/821aad538960f0ee.mp3`
- `public/listening/823b993623095e5a.mp3`
- `public/listening/87ec6c6ce97f4e65.mp3`
- `public/listening/a019386bd5ff8d60.mp3`
- `public/listening/c3ce8d301e0ff9bf.mp3`
- `public/listening/cd33959d8ba0a772.mp3`
- `public/listening/de4031c4ee22888c.mp3`
- `public/listening/e296f7a6b9f48ed4.mp3`
- `public/listening/e3061a9675ceb8dd.mp3`
- `public/listening/e6f2618ff7370459.mp3`
- `public/listening/e955e01f4259b521.mp3`
- `public/listening/f47e541514b393fe.mp3`
- `public/listening/f97a24a300d5e6c5.mp3`
- `src/app/account/page.tsx`
- `src/app/api/journey/route.ts`
- `src/app/api/session/route.ts`
- `src/app/learn/[section]/page.tsx`
- `src/components/Access.tsx`
- `src/components/Centre.tsx`
- `src/components/Insight.tsx`
- `src/components/LearningLoader.tsx`
- `src/components/Overview.tsx`
- `src/components/SlowLoading.tsx`
- `src/data/journey.ts`
- `src/lib/activity.ts`
- `src/lib/provider.ts`
- `src/lib/returnPath.ts`
- `src/proxy.ts`
- `tests/bank.test.cjs`
- `tests/browser.cjs`
- `tests/catalogue.test.cjs`
- `tests/local.cjs`
- `tests/studio.test.cjs`
