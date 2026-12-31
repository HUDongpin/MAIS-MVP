# A08 session log: recreate missing lesson progress placeholders with the account's creation time

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/progress-placeholders-20261231` / `.worktrees/progress-placeholders`
- baseline: `main` at `74b05aa82` (the PR 354 merge), then `ebbda3d92` (the PR 356 merge)
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/357
- creation date: 2026-12-31
- expected closeout date: 2027-01-07
- problem: every account has one lesson progress record per topic, about 440, and almost all are untouched placeholders. In a state row built by the app they are nearly all of its 28 MB, and every save reads and rewrites that row. The fix is to stop storing them. This replaces PR 355, whose A11 review found the cause.
- why two releases: the first version of this PR did it in one step, and both reviews rejected it. (1) With `VERCEL_ENV` set, seeded accounts lost their rows in the projection table. (2) After a rollback, `main` recreates missing placeholders with the current time. Teacher analytics then ignore earlier practice on those topics, so mastery is too low. The owner chose on 2027-01-01 to split the work.
- this PR, first release: a missing placeholder is recreated with the account's creation time, as at registration. The demo student, and accounts without a valid creation time, still get the current time. Nothing is dropped, and stored records do not change. The row stays the same size, so this PR does not reduce memory use.
- second release, later PR: stop storing untouched placeholders. It must not go live before this one is live, so that a rollback lands on this version. Its code and tests, with the seeded accounts fixed, are in commit `4ce35c3d1` on this branch. A later commit takes that half out.
- rollback check, local PostgreSQL 16, row built by the app, `VERCEL_ENV=production`, a student with four correct answers from the day before on one topic: after the second half and then `main`, mastery reads 0. After the second half and then this version, it reads 97, and all 441 dates are the account's creation time.
- save check, fresh row with 229 accounts: six saves alternating this version, the second half and `main` kept all 100,989 projection rows, including 3,969 of seeded accounts. Peak database memory of a save by this version was 491 to 502 MB, `main` 504 MB, the second half about 147 MB.
- tests: PostgreSQL 16 lesson-save 14/14, with one new test. It fails when the creation times are not passed. One new unit test covers registration parity, the fallbacks and stored records.
- limits: the make-up of production's row is not confirmed. A lesson save still takes seconds and still sends every progress record to the projection table, so a concurrent save can still reach the 1000 ms lock timeout (`55P03`).
- other suites: type check, source regressions, components, analytics, MVP, accommodations, parent console, PostgreSQL readiness and compliance pass. Three composition tests that CI does not run (`userStoreDomainContracts`, `scopedLessonContext` and neighbours) fail the same way on `main`.
