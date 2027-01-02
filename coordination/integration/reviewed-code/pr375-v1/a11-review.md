# A11 independent review of PR375 (classroom save load report)

Reviewer: `claude-code-subagent/a11_pr375`. I am an AI subagent, not a human. I did not write this change, and I did not read the A23 review.

**Decision: approved for the exact PR375 required check only.** I found no blocking problem. This is not approval to deploy, to use the scripts on any other database, or of the storage proposal.

- BASE `2f636eebe533ae1021f8c781b3a24967f1bdea88`
- SOURCE `72ff45f47fb5bdf2fb152cc8086a83ca2d0f3eab`
- TOOLING `2ceb99ee073e8c367b4ec7eb9cdb9fe66b90f937`

## Blocking findings

None.

## Medium

1. **The database address check can be bypassed by a crafted URL** (`scripts/classroom-save-load/config.mjs:13-24`; used at `run.mjs:106`, `seed.mts:27`, and by the app's own clients). `postgres://u@db.example,@127.0.0.1:5/mais_classroom_load` passes, because `new URL` sees host `127.0.0.1`. The `postgres` driver parses the raw text itself and resolves the hosts to `db.example` and `@127.0.0.1`. I confirmed this from the driver's parsed options and did not connect. The gate document's statement that the script "accepts only `127.0.0.1`" is therefore not strictly true.
   - Effect: seed writes and load traffic could go to the other host. The DROP and the connection termination would not, because `adminUrl` is re-serialized and resolves to `127.0.0.1`.
   - Why it does not block: someone must put this unusual URL in `POSTGRES_URL` on purpose, the other server must have a database named `mais_classroom_load` or `mais_classroom_load_<suffix>`, and nothing in the app or CI runs these scripts.
   - Fix before the scripts are next used: reject `,` and any extra `@`, or pass the driver explicit host, port and database values. Add a test.

## Low

2. **Local tunnels.** A tunnel listening on `127.0.0.1` is accepted. Only a database with the load name can be dropped there. `--template` (`run.mjs:19,36`) is not checked, so it could copy any database on that server into the load database. The run stops if the copy lacks the synthetic accounts, but the copy remains. Limit `--template` to the load name pattern.
3. **Inherited settings reach the app copies** (`run.mjs:45`). They get the whole shell environment, and Next.js also reads local env files. If `LRS_*` or `SENTRY_DSN` is set, synthetic events or errors could be sent to those services. Clear them in the runner.
4. **Timeout counts can silently be zero** (`run.mjs:72-88`). Nothing checks that `--container` is the measured database or that its log prefix has `%e`. The report mentions only the prefix. Failure counts do not depend on this.
5. **Raw results are not in the PR.** Save times, row sizes, single-save costs and per-statement database times cannot be recomputed from the repository.
6. **"Lost" and "failed" include unconfirmed lesson saves.** A request cut off at 30 s may still commit later. In the 60-student "together" runs, 306 lesson saves failed but only 276 table-lock timeouts were logged, so 30 have another cause. The p95 of 30.01 s suggests the cut-off. The table of what saves waited on does not say this. Also, the limit applies to the GET and the POST separately, so one lesson save can take up to about 60 s.
7. **One student alone was not tested for failed answers during their own lesson save.** Two students is the smallest class measured, not a proven threshold.

## Checks on the measurement

- **Counting is correct.** I ran `runClass` with a fake server for 60 students. It injected answers with `persisted: false`, HTTP 500 on both lesson requests, dropped event batches and hung requests. Every count matched what I injected: 67 answers (13 not stored, 8 no response), 120 lesson saves (53 HTTP 500, 17 no response) and 46 events (11 not stored).
- **The tables agree.** I recomputed every count, percentage and timeout total in the results tables from the 32 per-run rows. All match. In every run, events sent equals answers saved, and failed answers plus failed events equals activity-lock timeouts.
- **Other arithmetic agrees:** the 31% to 54% range, 480 control saves, about 1.1 s of database time, and 105,399 progress records (239 accounts x 441).
- **The lock claims match the code:**
  - A lesson save locks nine tables in `SHARE ROW EXCLUSIVE` mode, then the `app_state` row, then takes the activity lock exclusively, and holds them to commit (`userStore.ts:8201-8217`, `8219-8230`, `9546-9549`).
  - Answers and events take the same activity lock shared (`accountDataPostgres.ts:12-18,32-37`). Both use a 1,000 ms lock timeout (`accountDataPostgres.ts:54-62`).
  - A failed answer returns feedback with `persisted: false` (`practiceAttemptStore.ts:628-654`).
  - Lesson saves queue inside each app copy without a time limit (`userStore.ts`, `postgresLessonMutationQueue`).
  - The full writer sends all progress records, and sends attempts and events to both live and projection tables (`userStore.ts:6760-6875`, `studentActivityPostgres.ts`, `syncPostgresStudentActivity`).
- **For the lesson save fix:** these claims describe the path without the learner authority installed, as the report says. With it installed, `mutateLessonProgressDatabase` takes a different path that was not measured.
- No application code under `lib`, `app` or `components` changed between the measured commit and SOURCE, apart from two integration tests. `package.json`, the lockfile and `vercel.json` did change.

## Safety, build and packaging

- App requests accept only `127.0.0.1` origins, and redirects in the load are not followed. I found no real data or secrets. The one password is for synthetic accounts.
- `tsconfig.json` and `tsconfig.next.json` select none of the new files; `seed.mts` is not matched by `**/*.ts`. So the required type check does not cover it. No app code imports the scripts. I read `.vercelignore` but did not build a staging package.

## Gate comparison with PR370

- The checker differs only in PR-specific pins, names, paths, identities and test lists. No rule is removed or weakened. The source tests are now 13 in two files (35 in three before), which fits this change.
- The contract tests keep the same cases and add two assertions that the PR370 files count as earlier files.
- The workflow equals the checker's expected output from BASE exactly. It adds one selector branch, one allowed mode and two steps, and turns the PR370 `if` into `elif`. No earlier step changes.

## Digests I recomputed

- SOURCE tree: `8a5a55cccb946915902a42a62eef19fcd4d826e6` (matches)
- Source inventory: `fe820f9d4af50947e18e1e05c60445114bed61a1f2cff96a539762671aba3688` (matches)
- Tooling inventory: `2554f33dc36c0a1ea96cf48952e2bde69112106ea6315b2b573af3285cf8c731` (matches)
- Tooling tree: `5f77dd2525480970540d4363fbc920c04c235367`
- SHA-256 of `source-checks.json`: `c8076fa3b54270c1fbca918fd1921e1e724405449498282a5e2ac69f57ae8cb3`

I computed both inventory digests with my own code as well as the checker's. `source-inventory.json` matches my result.

## What I ran

| Check | Result |
|---|---|
| `scripts/classroom-save-load/load.test.mjs` | 6 of 6 pass |
| `scripts/release-build-gate.test.mjs` | 7 of 7 pass |
| `scripts/promotion-reviewed-code-pr375.test.mjs` | 27 of 27 pass |
| `scripts/classroom-load-smoke.test.mjs` | 71 of 71 pass |
| `scripts/release-governance.test.mjs` | 86 pass, 11 skipped, 0 fail |
| `scripts/release-package-gate.mjs --json` | valid, 45 resolution checks |

The worktree was clean and still at TOOLING afterwards.

## What I did not check

- I did not start Docker or a database, run the load or the seed, run a full build, or run the full type check. The measured numbers are the author's.
- I did not check the live GitHub state of the PR or main, or anything in production.
