# A08 session log: a lesson save sends only the entries it changed

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/lesson-row-patch-20261231` / `.worktrees/lesson-row-patch`
- baseline: `main` at `15f9395f1` (the PR 353 merge)
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/355
- creation date: 2026-12-31
- expected closeout date: 2027-01-07
- problem: after PR 351 and PR 353, the `UPDATE public.app_state` is the memory peak of a lesson save. It sends the whole row, about 27 MB in production, although a lesson save changes only a few top-level entries.
- change: a lesson save sends the changed entries. Postgres merges them into the row version (`ctid`) they were computed from. If the row has any other version, nothing is written and the save rolls back. The full payload is still validated in the app, Postgres still compares the stored row with the merged value, and the final row-version check is unchanged. Other saves still send the whole row.
- `ORDER BY 1` in the statement is deliberate. Merging unpacks the whole row in memory. Without the sort that memory stayed in use during the UPDATE and its triggers, and the peak was 513 MB, worse than before.
- PostgreSQL 16 tests (local, synthetic data, `HK_MATH_STORAGE_PROVIDER=postgres`): `scopedLessonPostgresIntegration` 14/14 including a new case where the row changes after it was read. That case fails without the row-version condition, and five cases fail if the merge order is reversed. Nova integration 14/14, including the three fault-injection modes.
- memory, 27.7 MB synthetic row with 0.1 MB of changes, peak resident size of the database process, `main` then this change:
  - lesson save, both routes: about 443 MB, 337 MB.
  - other full saves: 446 MB, 445 MB.
  - with `plan_cache_mode=force_generic_plan`: lesson save 568 MB, 352 MB; other full saves 572 MB, 395 MB. The sort helps there too.
- address-space limit, normal lesson route: `main` passes at 500 MB and fails at 480 MB; this change passes at 380 MB and fails at 350 MB. Other full saves have the same limit before and after (500 MB passes, 480 MB fails).
- limits: Postgres must unpack the whole row to change any part of it, so memory still grows with the row. The saving depends on the make-up of the row and is smaller if the changed entries are large. A save still holds the row lock for seconds, so `55P03` lock timeouts can still happen. Production's memory limit is unknown.
