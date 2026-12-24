# AECS English Studio

Next.js, React, TypeScript, Neon PostgreSQL and Drizzle. The public site includes a grammar reference with local exercises, a book catalogue and a sample test. Student sessions add eight practice areas, account management and recent work.

## Local setup

Use Node 24 or 26 and npm. Run `npm ci`. Copy .env.example to .env.local for development. Set DATABASE_URL to a dedicated Neon database and AUTH_SECRET to a unique random value of at least 32 characters. Generate one with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Keep all credentials server-side. Google fonts require network access during builds.

- On an empty database run `npx dotenv -e .env.local -- drizzle-kit migrate`.
- For a database created directly from the old six-table schema, compare it with drizzle/0000_baseline.sql on a backed-up staging branch. Apply only drizzle/0001_studio.sql once if it matches. Do not run the initial CREATE TABLE statements again. Align migration tracking with your existing process before subsequent migrations. Legacy chapter progress recorded only the furthest chapter. The migration treats earlier chapters as read. It cannot reconstruct past answers or recover unsaved points. Legacy scores and mastery remain historical.
- Start with `npm run dev`. Check /api/health for database readiness. Existing users must sign in again because session cookies now include a version. Keep the server and database on UTC for daily streaks and rewards.

## Services and access

- GEMINI_API_KEY enables generated exercises and writing feedback for learners aged 13 and older. Set GEMINI_MODEL to a supported model for the account. The original model name remains the default. Without it, students can use offline exercises and download drafts. Writing grading is unavailable without a valid response.
- Set APP_URL to the deployment origin, MAIL_FROM to a verified sender and RESEND_API_KEY for verification and password recovery. Use HTTPS in production. Students request verification in Account. Links last 30 minutes. Password reset invalidates earlier sessions.
- STAFF_EMAILS is a comma-separated allowlist. Verified members can open /admin for read-only student activity and course inventory. Only include trusted staff authorized to view all students. This is not a course editor or a class-scoped teacher portal.
- Under-13 signup requires a guardian declaration. This is self-attestation. Confirm the required consent process with the operator before public onboarding. The minimum signup age is six, the youngest reading level. Browser speech features depend on the device and permission settings.
- Private practice generation is limited to 120 requests per student per hour. Apply deployment-level request limits and billing controls as well. Temporary request and exercise records older than a day are pruned on subsequent practice requests. Define a retention schedule for inactive accounts and backups before release.

## Verification

Run `npm run lint`, `npm run build`, and `npm test` in that order. Tests start the production build on the loopback interface at port 3469 with an in-memory PGlite database, both SQL migrations and a simulated mailbox. They create and remove a synthetic student and verify auth, staff access, grading, duplicate submissions, draft handling, and progress. No real database or provider credentials are needed. The GitHub Actions workflow runs these checks on pushes and pull requests.

Before deploying, exercise the actual Neon branch, provider model, mail sender, browser microphone and speech output in staging. Verify one ordinary student and one allowlisted staff account. No deployment is performed by these checks.
