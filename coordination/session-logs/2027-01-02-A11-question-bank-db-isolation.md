# A11 session log: give each question bank test file its own database

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/question-bank-db-isolation-20270102` / `.claude/worktrees/lucid-hermann-b5f1a6`
- baseline: `main` at `1deea76db` (the PR 369 merge)
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/378
- creation date: 2027-01-02
- expected closeout date: 2027-01-09
- problem: `validate` sometimes failed in `test:question-bank` with "database is locked" (CI job 164675874064, `mainlandBnuJuniorQuestionBank`).
- cause: `node --test` runs the eight files in parallel processes. Three of them (`mainlandPepHigh`, `mainlandBnuPrimary`, `mainlandBnuJunior`) opened the same `.tmp/question-bank-db/hk-math-db.sqlite`. SQLite allows one writer and the app waits 5 seconds. A lock held for longer by another process reproduced the CI error in the same test.
- fix: `lib/testing/isolatedTestDatabase.ts` gives the process its own folder and removes it at exit. It is the first import of the three files, because `userStore.ts` reads the folder setting once when it loads.
- guard: a new test in `mainlandPepHighQuestionBank.test.ts` fails if a listed file imports the user store or a route without importing the helper first. It also checks that separate processes get separate folders and remove them.
- not changed: production storage code, `package.json` (its command bodies are pinned by hash in `scripts/release-governance.test.mjs`), test counts and timeouts.
- proof: four runs of the eight files, two at a time, passed 106 of 106 each while another process held a write lock on the old shared file. A trace of every SQLite open showed one database per process.
- other parallel scripts: the same trace on the other parallel test scripts that `validate` runs found no database shared between test files. `components` and the demo-link gate share one only between a single test and the child processes it starts on purpose.
