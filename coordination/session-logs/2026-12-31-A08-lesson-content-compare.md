# A08 session log: compare the curriculum content in small batches

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/lesson-content-compare-20261231` / `.worktrees/lesson-content-compare`
- baseline: the PR 351 head `ab8e7e394`, which `main` now contains (`cb85ea368`).
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/353
- creation date: 2026-12-31
- expected closeout date: 2027-01-07
- problem: before a lesson save writes, it checks that the stored curriculum content still equals the built-in content. It sent all of that content, about 26 MB, to Postgres in one statement. The PR 351 A23 review found that this step can run out of memory (`53200`) before the save itself.
- change: the content goes in batches of about 2 million characters with the same record-by-record rules, after one check of the row counts. The full-fallback route now uses this comparison too. It used a heavier one that also built the whole stored content inside Postgres.
- PostgreSQL 16 tests (local, synthetic data): `scopedLessonPostgresIntegration` 13/13 with `HK_MATH_STORAGE_PROVIDER=postgres`. It compares the batched and the original comparison on the same drift cases, now including the last batch. Nova integration 14/14, including the three fault-injection modes.
- memory, 27.7 MB synthetic row, highest process memory reached by the end of the comparison, PR 351 then this change: normal route 341 MB, at most 148 MB; fallback route 489 MB, at most 148 MB. The 148 MB is already reached by reading the row.
- under a 520 MB address-space limit the fallback route fails in the comparison with PR 351 (`53200`) and passes with this change.
- not solved: the `app_state` UPDATE is now the peak of a lesson save, at about 440 MB for this row. With this row the normal route has the same limit before and after this change: it passes at 510 MB and fails at 480 MB, in that UPDATE.
- the memory figures depend on the make-up of the row.
- not known: which route production's lesson saves take, and production's memory limit.
