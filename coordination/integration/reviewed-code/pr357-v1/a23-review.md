# A23 review of PR357, second version: time of missing lesson placeholders

Reviewer: `claude-code-subagent/a23_pr357`. I am an AI subagent started for this review, not a human reviewer. I did not write this change.

## Result: approved for the exact PR357 required check

There are no Critical or Important findings, and three Minor ones. In my tests no stored record was lost, changed or duplicated by this version. Releasing it alone, and rolling it back to `main`, was harmless. This approval covers only the pinned commits. It is not permission to deploy, and the owner decides whether to merge.

## Versions and digests

- BASE: `ebbda3d924da7ff371db0c8c36b8f79745dd54e7`
- SOURCE: `0a4ed031750ac0ff771bf7692b73ba789a5088ac`, tree `03d50b5f8a725a9fef78cc3553c13d0d62b82e83`
- TOOLING: `b13d28b7f249e248b20a40a0ad630227725c2402`
- Source inventory digest, computed by me: `8fbb4dc4ca1d8b8d079e99e6525632eeedf501015573107a8954a9edbd9cb7ca`. It equals the pinned value.
- Tooling inventory digest, computed by me: `c61aaa66452ebb1088ee95b49bc42606fd45b0f0eed8dcd1729ff9f1bf67f7bd`. It equals the value in the recorded checks.
- `source-checks.json`, raw SHA-256: `6df38f56beab8d94fb4729b561224d212b77209a24231796ce2d09a71cc6ae05`. Its test counts and result match my own runs.

## Findings

### Critical

None.

### Important

None.

### Minor

**M1. The data statements have an unstated exception for seeded accounts.** `docs/pr357-reviewed-code-gate.md:35-38` says all placeholders are still stored, and that the first save stores a missing one. With `VERCEL_ENV=production`, that is not true for seeded example accounts. I removed three topics' untouched records from the stored row. After a save, ordinary accounts had them again. The nine seeded accounts did not, and their 27 matching rows in `projection_lesson_progress` were deleted. `main` does exactly the same, so this change does not cause it. The later half in `4ce35c3d1` keeps seeded accounts' records, so a rollback from it does not trigger this. It can happen when a topic is new in the catalogue, and then there are no earlier rows to lose. One sentence in the later PR's document would be enough.

**M2. Placeholders that `main` has already stored with a later time are not repaired, and this is not stated.** This version only sets the time of missing records (`lib/server/userStore/studentActivityPersistence.ts:1072`). In my test, going from the later half to `main` and then to this version left mastery at 0. The rollback protection therefore works only if `main` does not write in between. The rule that this version must be live first (`docs/pr357-reviewed-code-gate.md:43`) is therefore essential. The deployment of the later half should start only when no `main` instance can still write, and a rollback must not go past this version.

**M3. The required gate would not notice if the creation times were no longer passed.** I removed the line at `lib/server/userStore.ts:7788`. The unit test file still passed, 66 of 66. Only the real PostgreSQL test failed, and `main` does not require that job. The document says so at line 76. `postgres-integration` had passed on GitHub for the tooling commit when I looked. Confirm it again on the evidence commit.

## Data safety, release and rollback

I built a row with `main`: 60 ordinary and 9 seeded accounts, with 30,429 progress records. All later steps used `VERCEL_ENV=production` unless stated. After each step I compared the state row with the projection table.

| Test | Result |
|---|---|
| This version alone, after `main` | A write with no change left the whole row identical. Saves added only the new completions. |
| Back to `main` | Same record counts. A write with no change left the row identical. |
| Later half, then `main` | Placeholders of ordinary accounts got the current time. Mastery after four correct answers yesterday: 0. |
| Later half, then this version | Placeholders of ordinary accounts had the account's creation time. Mastery: 97. |
| The same, then back to `main` | Times kept. Mastery still 97. |
| Two `main` and two of this version writing at once | All 24 saves completed and their 24 completed lessons were kept. No duplicates. |
| Two of the later half and two of this version at once | The same: 24 saves, 24 completed lessons, no duplicates. Mastery 97. |
| Demo backfill on (`VERCEL_ENV` not set), three topics missing | All records came back, including those of seeded accounts. A second write changed nothing. |

- The claim about rollback is therefore correct, for this version and for `main`.
- Lock timeouts occurred with concurrent writers. My test retried them, 63 times in each run. The documents state this limit.
- In every step the row and the table held the same records, except where the later half does not store placeholders by design.
- Privacy: no new data is collected or shown. The creation time is already stored for the account, and registration already writes it to these records.
- Export: `main` and this version exported identical progress records for one account.
- Deletion: a deleted account disappeared from the row, the table and the export, and later writes did not bring its records back.
- With learner authority installed, the migration test passed. The application test gave the same result on `main` and SOURCE: one subtest failed on both because my database did not load `pg_stat_statements`.

## Admission tooling

- After replacing PR numbers, the checker differs from the PR356 one only in pins, names, the storage test list and counts, and the runtime-change flag, which is correctly `true`. I found no loosened rule.
- The seven pinned commits have exactly the pinned parents. The five source files and four tooling files are as listed.
- The workflow equals the `main` workflow plus the expected insertion. Earlier steps are byte-identical. The selector line and the list of known modes are extended, as in earlier PRs.
- All six permission flags are false.
- The contract tests confirm that another PR, a later commit, a squash merge, a moved base, an extra file and a changed source file are rejected.
- The history is described truthfully: `00b907c58` removes exactly the first tooling, `4ce35c3d1` holds the seeded-account fix, and the documents say that the first version was rejected and why.
- `main` requires only `validate` and `promotion-shadow-gate`, as the document says.
- I found no credentials, personal data or production data in the changed files.

## What I ran

- Contract tests: 27 of 27 passed.
- The seven storage test files: 174 of 174 passed.
- `node scripts/release-package-gate.mjs --json`: valid, no errors.
- Type check: passed.
- PostgreSQL 16 lesson-save test, with only the port changed: 14 of 14 passed. It fails when the creation times are not passed.
- Three deliberate faults in the new normalization code: the unit test file failed for each.
- `userStoreDomainContracts` and `scopedLessonContext`: the same single failure on `main` and SOURCE, which supports the session log.
- The release, rollback, concurrency, export and deletion tests above.

By mistake I also started the repository's whole test suite once in my clone and stopped it. It left no changes in the clone's tracked files, and I used nothing from it.

## What I did not check

- Production: its data, settings or hardware.
- The complete gate `check`, because the evidence commit does not exist yet and the command cannot finish on macOS.
- The memory figures, and the session log's run with 229 accounts. My row was smaller.
- The teacher page itself. I called the function that calculates mastery on the stored row, with synthetic answers.
- Mixed versions writing at once with learner authority installed.
- A browser, a deployment, or backup and restore.
- GitHub's `validate` job, which was still running when I looked. `promotion-shadow-gate` failed there, as expected without the evidence commit.
