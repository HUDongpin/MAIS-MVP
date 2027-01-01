# A08 session log: run five learner-authority PostgreSQL files in CI

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/learner-authority-dark-tests-20270102` / `.claude/worktrees/bold-nightingale-9eba8f`
- baseline: `main` at `fb9ad85f5` (the PR 358 merge)
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/374
- creation date: 2027-01-02
- expected closeout date: 2027-01-09
- problem: no CI job ran `learnerAuthorityApplication`, `CourseIdentity`, `Migration`, `Participants` or `Transactions` (`lib/server/*.test.mjs`). Without `MAIS_LEARNER_AUTHORITY_TEST_URL` they skip. An earlier survey saw failures in two of them.
- result: with the settings of `scripts/learner-authority/run-native.py` all five pass, 41 of 41 with none skipped, each on a new `postgres:16-alpine` database. There was no stale test and no product bug. No product code or assertion changed.
- cause 1, Application (9 of 11 in the survey): the PostgreSQL server did not preload `pg_stat_statements`. The Progress subtest reads that view to prove that Progress does not load the whole `app_state` payload.
- cause 2, Participants (5 of 7 in the survey): `HK_MATH_POSTGRES_HOT_AUTH_TABLES` was not `true`. AI Tutor sign-in refuses to run without it, on purpose, and the production schema gate requires the same value.
- proof of both causes: with every other setting in place, removing only that one setting brings back the same failing subtest. The failure counts include the parent test, which fails when any subtest fails.
- CI: one new step in `postgres-integration`. It preloads `pg_stat_statements`, then recreates the database before each file, because the files accept only one address and database name. It leaves an empty database behind.
- time limits: Application, CourseIdentity, Migration and Participants go from 120 or 180 s to 360 s, and the job from 30 to 50 minutes. The files take 18 to 35 s locally, and the lesson-save suite was over six times slower on GitHub.
- other open PRs: PR 370 adds the same service, so its block is copied exactly. A simulated merge of this branch with PR 370 and PR 369 has no conflicts, and the PR 370 test passes on the database that this step leaves.
- limits: with the CPU throttled, the whole step took about 1.7 times as long and still passed, 41 of 41. Some subtests use 10-second save deadlines, and a machine six times slower was not reproduced locally.
