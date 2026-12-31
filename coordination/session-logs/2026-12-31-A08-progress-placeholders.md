# A08 session log: do not store untouched lesson progress placeholders

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/progress-placeholders-20261231` / `.worktrees/progress-placeholders`
- baseline: `main` at `74b05aa82` (the PR 354 merge)
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/357
- creation date: 2026-12-31
- expected closeout date: 2027-01-07
- problem: every account has one lesson progress record per topic, about 440, and almost all are untouched placeholders. In a state row built by the app with 229 accounts they are 100,927 of 100,989 records and nearly all of its 28 MB. Every save reads and rewrites that row. This replaces PR 355, whose A11 review found the cause.
- change: the stored `app_state` payload leaves out records that are exactly what the app recreates when it reads the row. Any record with a difference is stored. Recreated placeholders get the account's creation time, as at registration. The current time would count as study today in two activity charts. The time of an existing placeholder is not kept.
- unchanged: `projection_lesson_progress`, which most pages read, still has every record. The two queries that read the payload directly already treat a missing record as not started. SQLite storage still keeps every record.
- memory, row seeded by `main` with 229 accounts, lesson save, `main` then this change: peak of the database process 504 MB, 147 MB; row after the save 28.2 MB, 0.3 MB. Under an address-space limit `main` fails with `53200` at 500 MB and passes at 600 MB; this change passes at 260 MB from a full-size row and at 200 MB from a small one.
- mixed versions: an older version reads the small row, recreates the placeholders and stores them again; the next new save removes them. Two old and two new writers at once kept all 8 completed lessons.
- tests: PostgreSQL 16 lesson-save 13/13, Nova 14/14, practice attempts 2/2, notice outbox 14/14. Type check, components, source regressions, MVP, parent console, analytics, accommodations, compliance and PostgreSQL readiness pass. The new unit test fails for each of five deliberate faults.
- limits: a lesson save still takes about 3 seconds locally, mostly outside the row write, and still sends every progress record to the projection table. In the mixed-version test many attempts hit the 1000 ms lock timeout (`55P03`) and were retried by the test. Row reads in production were not measured, and the make-up of production's row is not confirmed.
