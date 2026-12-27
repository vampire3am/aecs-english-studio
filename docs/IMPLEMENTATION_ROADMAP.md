# Release gates
1. Security and data integrity · AE-01–07, 25, 29–30. Deny unapproved accounts, bound requests and prove revocation.
2. Backend and database · AE-08–11, 17, 23–24, 26–27. Apply forward-only migrations to isolated data, check duplicates, retention and UTC.
3. AI architecture · AE-10, 12–15. Validate model responses, quotas and failure behaviour with a fake provider.
4. Four-skill learning · AE-13–15, 18–19, 31–32. Test evidence, accessibility and learner control.
5. Assessments · AE-16–17, 22, 28. Validate timing, keys, internal rubrics and attempt history.
6. Student experience · AE-09, 11, 21–22, 33. Use actual recent activity and empty states.
7. Teacher and administrator systems · AE-20. Verify tenant membership, enrolment and assignments.
8. Performance, accessibility and deployment · AE-23, 26–27, 30, 33. Build, lint, dependency review, navigation and integration checks. Public deployment requires child privacy review and staged service verification.

Results and remaining gates are recorded in FINAL_IMPLEMENTATION_REPORT.md.

Phase 1 · Isolated production-build suite passed after guardian lifecycle, logout revocation and cross-origin tests. Consent approval remains externally gated.

Phase 2 · Integration tests passed on all three migrations, including concurrent chapter writes and duplicate quizzes and tests. Review records now use UTC deadlines.

Phase 3 · Production-build tests exercised mocked writing (75/100), repeat deduplication, malformed output fallback and conversational feedback. External availability and cost are unverified.

Phase 4 · Reading, listening, writing and speaking submissions passed with simulated provider responses. Speech quality and pronunciation remain unverified.

Phase 5 · Placement and track unit tests passed. Repeated submissions returned the persisted assessment. External calibration remains open.

Phase 6 · Dashboard routes and reading submission passed in Edge at mobile and desktop widths. Goal and scheduled recall passed in the API suite.

Phase 7 · Verified staff, teacher and student workflows passed including denial of cross-school assignment and unauthorised feedback. Export and admin tools still require manual browser review.

Phase 8 · See FINAL_IMPLEMENTATION_REPORT.md for build, audit and release gates. Deployment held.
