# A11 review of PR 374 (QA and regression)

Reviewer: an AI subagent, not a human. Identity: `claude-code-subagent/a11_pr374`.
I did not write this change. I did not read the other reviewer's work.

**Decision: approve** for the exact PR 374 required check only. This is not a deployment approval.

- BASE `2cfe45b8691e1b3753291184d13a9bef48854d19`
- SOURCE `29bb4f3deb42d4af7f6a9338ba0b21cd384f4073`
- TOOLING `8f22fe41b6782c33562cae7257f53910ee800b14`

## Blocking findings

None.

## Other findings

**Condition before merging (medium).** The exact merged step order has not run on GitHub. The
green GitHub run is for `bdcf50f70`, which was made before BASE. It did not have the PR 370
schema step (`.github/workflows/ci.yml:407`) or the account-data step (line 431). The PR 370
step now uses the database server that the new step restarted. I read both and expect it to
work: that test needs an empty database and line 395 leaves one. `postgres-integration` must
be seen passing on the evidence head before merging. `main` does not require that check.

**Low.**

1. `.github/workflows/ci.yml:368-395`: the new step runs before four older steps. If it fails,
   those steps do not run, so one failure can hide another. The job still fails.
2. `lib/server/learnerAuthorityApplication.test.mjs:7`, and the same comment in
   CourseIdentity (line 15), Migration (line 6) and Participants (line 8): the comment says
   GitHub runners have been over six times slower. In the GitHub run these files took 19 to 36
   seconds, about the same as the laptop times given. 360 seconds is therefore about 10 times
   the observed time. A large slowdown could pass unnoticed, but a hang still fails.
3. `.github/workflows/ci.yml:366`: the comment says the settings come from `run-native.py`.
   That script also sets `pg_stat_statements.track='all'` and `track_planning=on`; CI uses the
   defaults. The query being counted is sent directly by the application, so I do not expect
   this to weaken the test.
4. `lib/server/learnerAuthorityApplication.test.mjs:57-60` (older code, not changed here): the
   check passes if a count does not rise. It does not first prove that the count can rise. The
   searched text does exist in `lib/server/userStore.ts:8578-8583`, but a later rewording of
   that query would make this check pass without testing anything.
5. Saves in the Application test have a 10-second deadline (line 26). A very slow runner could
   cause a false failure. The gate document says this.

## 1. The diff and the new CI step

SOURCE changes seven files: the workflow, four test time limits, one test that pins the job
limit, and a session log. No product code changes. Merging `bdcf50f70` with BASE again gives
exactly the SOURCE tree, so the merge holds no hand edits.

- **Failure handling.** The GitHub log shows the step runs with `bash -e`. I took the step's
  script from the workflow and ran it with `bash -e` and stand-ins for `docker`, `node` and
  `timeout`. It stopped with a non-zero exit code for a failure in each of the five files, in
  `dropdb`, in the first, third and last `createdb`, in `psql`, and in the wait for the server.
  With no failure it ran five files and exited 0.
- **Settings.** The address, port, user, database name and `POSTGRES_URL` match what the files
  assert and what the service creates.
- **Restart.** It restarts only the learner-authority container. The other two PostgreSQL
  services are separate containers. The fixed port mapping stays, and the GitHub run passed
  after the restart.
- **Time.** In the recent finished runs I listed, successful jobs took 8 to 15 minutes. The new
  step took 2 min 2 s, so about 18 minutes is likely at the slow end. If all five files ran
  right up to their limits (25 minutes) on the slowest of those runs, the total is about 42
  minutes, under 50. If every later suite also ran up to its own limit the total could pass
  50, and the job would then fail, not pass.

## 2. GitHub results for `bdcf50f7007191d4daf2c29fc2d40a4ed390afb1`

Job 164685640054 passed in 12 min 18 s. From its log:

| File | Tests | Passed | Skipped | Duration |
| --- | --- | --- | --- | --- |
| Application | 11 | 11 | 0 | 29.0 s |
| CourseIdentity | 5 | 5 | 0 | 36.1 s |
| Migration | 1 | 1 | 0 | 19.6 s |
| Participants | 7 | 7 | 0 | 34.4 s |
| Transactions | 17 | 17 | 0 | 1.8 s |

Total 41 of 41, with no failed, cancelled, skipped or todo tests. All were well inside the old
limits of 120 and 180 seconds, so the higher limits do not hide a present slowness. The files
skip only when the address is missing, and the step sets it and checks that it is not empty.
The other CI checks on that head passed. `promotion-shadow-gate` failed, as the PR
description says to expect without an approval record.

## 3. Tests I ran, in the worktree, with Node 24.15.0

- `promotion-reviewed-code-pr374.test.mjs`: 27 of 27, none skipped.
- `github-candidate-checks`, `parent-console-gates` and `run-postgres-readiness-tests`
  together: 35 of 35, none skipped. I ran these with `--import tsx`; the checker runs them
  without it.
- `release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.
- Seven more test files that refer to the CI workflow: 171 passed, 0 failed, 1 skipped (in
  `rebase-promotion-baseline`). They are `rebase-promotion-baseline`, `classroom-load-smoke`,
  `teacher-notice-resend-webhook-migration`, `teacher-notice-production-schema-gate`,
  `scorm-ci`, `parent-production-acceptance` and
  `userStoreTeacherNoticeEmailOutboxRemediation`.

## 4. Digests I recomputed with my own script

| Item | Value | Matches |
| --- | --- | --- |
| SOURCE tree | `162e7cb4f3bbe77a679abd19238abcfc3912907a` | checker |
| Source inventory | `94e63dea774b3b92461964d65c7b50711060e6829d3937e7e601eb2cdb4d2cba` | checker; `source-inventory.json` has the same content |
| Tooling inventory | `fd7e7a8b75d3b9aa18b355d8664c12804381f84aa4c94e2feef6a3ad54a2ac00` | `source-checks.json` |
| SHA-256 of `source-checks.json` | `277416f7fe8fe881d440215686dbe3e23f1742df9ace95f78ad7777f57eb26ee` | no earlier value to compare; the review record will hold it |

The recorded counts (27, 35 and 45) match my runs.

## 5. Checker compared with PR 375

I compared both files with a full diff and read it. The checker differs only in PR numbers, names, commits,
paths, digests, the list and count of source tests, and the workflow anchors. No rule was
removed or loosened. The tests keep every PR 375 case and add two assertions. The
`promotion-shadow.yml` edit adds one selector branch, one accepted mode and two steps. Its two
changed lines are the old first `if`, now `elif`, and the mode list with one added entry. The
checker also requires exactly this edit. `main` was still at BASE when I checked.

## What I did not check

- I did not start Docker or a database, so I did not run the five files myself. I relied on
  the GitHub log.
- I did not run the merged step order, a build, a type check or browser tests.
- I did not run the older promotion test files, including the PR 301 and PR 307 tests that the
  PR description says already fail on `main`.
- I did not check production or its settings.
- I did not see the evidence commit, which did not exist yet.
