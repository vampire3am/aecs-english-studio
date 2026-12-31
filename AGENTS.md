# AGENTS.md — AECS English Studio

- **Stack:** Next.js 16.5 App Router, React 19, TypeScript, Neon Postgres (`drizzle-orm`), Gemini (`@google/genai`), Resend.
- **Verification commands:**
  - `npx tsc --noEmit` (or `node_modules\.bin\tsc.cmd --noEmit` on Windows)
  - `npm run lint` (`eslint src --max-warnings=0`)
  - `npm run build` (`next build`)
  - `npm test` (`tests/bank.test.cjs` + `tests/studio.test.cjs` using disposable in-memory `@electric-sql/pglite`)
  - `node --test tests/catalogue.test.cjs`
  - `npm audit --omit=dev`
- **Hard rules:**
  - Never connect to production databases, push/deploy without explicit authorisation, or expose secrets.
  - All SQL migrations in `drizzle/` must be additive with documented rollback steps in `docs/migrations/`.
  - Never delete student data or weaken guardian consent, RBAC, session versioning, rate limits, or same-origin checks.
  - Keep correct answers server-side until submission; label estimates "unofficial practice estimate"; use British English in content while accepting legitimate US spelling variants.
  - Keep Nepali text and new lessons in draft until teacher approval.
  - Track every finding (B01–B35, F01–F14) with reproducible test/code evidence in `docs/IMPLEMENTATION_STATUS.md`.
