# A08 session log: repair two PostgreSQL test files and run them in CI

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/dark-postgres-tests-20270102` / `.claude/worktrees/zealous-spence-da56ca`
- baseline: `main` at `fb9ad85f5` (the PR 358 merge)
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/369
- creation date: 2027-01-02
- expected closeout date: 2027-01-09
- problem: `accountDataPostgresIntegration` (6 of 10) and `studentActivityPostgresIntegration` (26 of 29) failed on `main`, and CI did not run them. Both counts were reproduced on `fb9ad85f5` with local `postgres:16-alpine`. They include the parent test, which fails when any subtest fails.
- result: every failure was a stale test. No product bug was found and no product code changed.
- cause 1, missing helpers (all 5 failing account subtests, 24 of 25 failing student subtests): the tests copy named functions out of `userStore.ts` and `practiceAttemptStore.ts` into a sandbox. The learner-authority port (`baa5851c5`) made those functions call helpers that the sandbox did not have. The sandbox now gets the real helpers, not stubs.
- cause 2, catalog column read as DDL (1 student subtest): the "adapter runs no DDL" check searched for `DROP` anywhere, so the catalog column `attisdropped` in a read-only query matched. It now matches whole SQL keywords.
- cause 3, moved query (hidden behind cause 1): the student dashboard query now lives in a loader shared with Progress. The test runs the query from that loader and checks that both readers call it.
- cause 4, removed SQL patch (hidden behind cause 1): since PR 351 the writer always stores the whole payload, so an incomplete patch can no longer lose data. The old subtest is now two: an incomplete patch still stores the complete data, and a stored payload that differs from the sent one is rejected and rolled back.
- also: the lesson content subtest now checks the batched comparison that requests use, as well as its reference version.
- time limit: the student file takes 28 to 39 s locally, so its limit is 360 s instead of 90 s. The lesson-save suite was over six times slower on GitHub.
- CI: one new last step in `postgres-integration`. It creates a second database in the lesson-save service and runs the two files one after the other.
- local proof: 10/10 and 30/30, also on a fresh database, and the student file alone on a fresh database. Four faults planted together in the product code failed exactly the four matching subtests.
- order: on a new database the account file must run first. If the student file runs first, it creates the full `auth_users` table and the account fixture cannot fill it. The CI step uses the working order.
- limits: these tests cover the mode without the learner-authority tables. `learnerAuthorityPostgresIntegration` covers the installed mode and is still not run in CI.
