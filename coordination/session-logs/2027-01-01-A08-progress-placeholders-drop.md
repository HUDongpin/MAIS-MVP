# A08 session log: stop storing untouched lesson progress placeholders

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/progress-placeholders-drop-20270101` / `.worktrees/progress-placeholders-drop`
- baseline: `main` at `8bbf7de76` (the PR 357 merge)
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/358
- creation date: 2027-01-01
- expected closeout date: 2027-01-08
- problem: every account has one lesson progress record per topic, about 440, and almost all are untouched placeholders. In a state row built by the app with 229 accounts they are nearly all of its 28 MB, and every save reads and rewrites that row.
- change: this is the second of two releases. The stored `app_state` payload leaves out records that the app recreates when it reads the row. Any record with a difference is stored. So is every record of a seeded example account, because a deployment without demo backfill treats their missing records as removed.
- release order: PR 357 must be live first, and no older version may still be running when this one goes live. Do not roll back past PR 357. An older version recreates the placeholders with the current time, and PR 357 does not repair times that are already stored.
- effect on data: the projection table keeps every record. The time of an existing placeholder is not kept. It becomes the account's creation time in the projection table on the second save. Each switch between versions can rewrite almost the whole projection table once.
- save check, local PostgreSQL 16, row built by the app with 229 accounts, `VERCEL_ENV=production`, eight saves alternating the version before PR 357, PR 357 and this one: the table kept all 100,989 rows, including 3,969 of seeded accounts. The row was 28.2 MB before and 1.35 MB after a save by this version. Peak memory of the database process was 503 to 504 MB for the older versions and 145 to 147 MB for this one. That figure uses `shared_buffers=16MB` and leaves out shared memory.
- rollback check in the same run, four correct answers from the day before on one topic: mastery reads 97 after going back to PR 357, and 0 after going back to the version before it. Going forward to this version again reads 97.
- tests: PostgreSQL 16 lesson-save 15/15, with one new test that saves repeatedly with and without demo backfill. The new unit test fails when any one of the 15 conditions of the filter is removed. Type check, source regressions, components, analytics, MVP, accommodations, parent console, PostgreSQL readiness and compliance pass.
- correction to the PR 357 gate document: it says the first save stores every missing placeholder. With `VERCEL_ENV` set and demo backfill off, that is not true for seeded example accounts. `main` before PR 357 did the same.
- limits: the make-up of production's row is not confirmed. SQLite still stores every record. A lesson save still takes seconds and still sends every progress record to the projection table, so a concurrent save can still reach the 1000 ms lock timeout (`55P03`). The first save on a full-size row uses the full route.
- later fix, from the automated review of `fc126069a`: the filter also dropped a malformed record whose checklist was an empty array, or one where an unknown field stood in for `updated_at`. Both are now stored. The unit test fails when either new condition is removed. PostgreSQL 16 lesson-save 15/15 again. The size and memory figures above were not measured again.
