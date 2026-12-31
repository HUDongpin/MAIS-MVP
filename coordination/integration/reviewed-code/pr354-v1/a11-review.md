# A11 review of PR354, CI test coverage

Reviewer: `claude-code-subagent/a11_pr354`. I am an AI subagent, not a human reviewer. I did not write this change.

**Result: approved-for-exact-pr354-required-check.** I found no Critical or Important problem and five Minor ones. This is not permission to merge, deploy or publish; the owner decides on the merge.

## Versions and digests

- Base: `15f9395f1caa269c6aaaedb0268bb8663d5d927a`
- Source: `f0adef988608ae74de1a32ba03fd3c9f9624fb3f`
- Tooling: `16d83555b65a30542dff8c7b09aa0023783abc7a`
- Source inventory digest: `4e0117daf68b807e40e19c090ceb1292260d08324282d17a68997ee47d51e111`
- Tooling inventory digest: `df6c76984c497e49892e9479db231995bf6f0229d7f8c793ddfefcf479bd3d45`
- Recorded checks, SHA-256 of the raw bytes: `7780a70c96185f28762c8d895185de795627f01811b0b4bb3993ec9ca8b91570`

I computed both inventory digests with the checker's own functions. The recorded counts (27 contract tests, 35 CI workflow tests, 45 owner checks) match my runs.

## Findings

### Critical

None.

### Important

None.

### Minor

1. `lib/server/userStore/scopedLessonPostgresIntegration.test.mjs:280` (the "accepted hot learning write waits" test): it does not notice when the exclusive student-activity lock is missing. I removed the lock from the lesson save (`lib/server/userStore.ts:9534`), then also from the general mutation reader (`lib/server/userStore.ts:8632`). All 13 tests passed both times. The test only checks that some session waits on an advisory lock; I think the per-account lock satisfies it, but I did not trace that. The test body is older than this PR, so the new step does not guard this lock.
2. `coordination/session-logs/2026-12-31-A08-lesson-save-ci.md:15` says the suite takes about 16 s locally. My passing runs took 78 to 81 s on a busy computer. The 360 s limit still leaves room over the 104 s measured on GitHub.
3. `scripts/promotion-reviewed-code-pr307.test.mjs`: one more test in this historical file now fails ("CI pins only the two Playwright browser jobs to the supported Ubuntu image"), because `ci.yml` changed. The file already had 13 failures on the base and now has 14. I found no workflow or package script that runs it.
4. `.github/workflows/ci.yml:318`: host port 55437 is inside Linux's usual range for temporary outgoing ports, so a rare clash could stop the job from starting. The test file requires this port. It would cause a visible failure, not a false pass.
5. `.github/workflows/ci.yml:370`: the visualization job has no time limit of its own. This is not new, and the job took 6 min 32 s with the added test.

## Review of the change

- **PostgreSQL service.** The user, database, passwordless access, loopback port and health check match what the test file demands. It is a separate container, so the new step cannot touch the database used by the two earlier steps. The step runs last, so it cannot disturb them either.
- **False passes.** A missing database address stops the step at `test -n`. A missing storage setting stops the file at its new assertion. Wrong host, port, user, password or database name are also asserted.
- **Browser step.** The step matches the one at `23b8349cc`. Both files are named explicitly. The Dolphin Leap test registers its own student, reloads the page twice and checks the saved rounds through the API. On CI, Playwright retries once but still fails the run if a test was flaky.
- **Other users of the test file.** `scripts/lesson-save-budget/run-profile.py` already sets the storage provider to `postgres`, so the new assertion does not break it. I read this script but did not run it.
- **Source scope.** Four files changed: the workflow, the test file and two session logs. No product code changed.
- **Tooling.** After normalising the PR number, the checker and its test differ from the PR353 versions only in pinned commits, digests, paths, names, the chosen test list and its count, and `baselineRuntimeBytesChanged: false`, which is correct here. I found no loosened rule. The PR353 list of storage tests is replaced by the three CI workflow test files, which suits a change to `ci.yml`.
- **Workflow edit.** The `promotion-shadow.yml` edit equals the checker's exact expected insertion applied to the base file.
- **Gate document.** Its description of the commits, files, rules and limits agrees with what I checked, apart from the claims listed under "Not checked".

## GitHub evidence

Read only, for the earlier head `91f610021303caac21214406e73367302202ec2f`, CI run 52942542706:

| Check | Result |
|---|---|
| Lesson-save step | 13 passed, 0 skipped, 104.5 s |
| Whole `postgres-integration` job | passed, 9 min 8 s of a 30 min limit |
| Dolphin Leap and DOM-contract step | 4 passed; the Dolphin Leap test took 36.2 s |
| Whole `visualization-browser` job | passed, 6 min 32 s |
| `promotion-shadow-gate` | failed as expected, code `PR353_EVIDENCE_TREE` |

The source commit differs from that head only in the test time limit and one session log. `ci.yml` is identical.

## What I ran

The lesson-save step used the command and environment from `ci.yml`, with my own PostgreSQL 16 container and synthetic data. Every fault had a fresh database, and I restored the code after each one.

| Case | Step result |
|---|---|
| Real code, before the faults | passed, 13 of 13 |
| Real code, restored, fresh database | passed, 13 of 13 |
| Storage provider setting missing | failed at the new assertion |
| Test database address missing | failed at once |
| Question region left out of the comparison | failed |
| Cached built-in batches used for any content | failed |
| Lesson save skips the content comparison | failed |
| Student-activity lock removed from the lesson save | passed (finding 1) |
| The same lock also removed from the general reader | passed (finding 1) |

| Other check | Result |
|---|---|
| Contract tests | 27 of 27 passed |
| Three CI workflow test files | 35 of 35 passed |
| Owner package gate | valid, no errors, 45 resolution checks |
| Type check | passed |
| Ten other test files that read `ci.yml` or its job list | 206 passed, 1 skipped, same as on the base |

The ten files include the three CI workflow test files.

## Not checked

- There is no GitHub run of the source or tooling commit, because they are not pushed.
- The complete gate `check` and `select` commands on real evidence, because the evidence commit does not exist yet. The contract tests cover them with synthetic evidence.
- I did not run the browser tests or a production build locally, and I did not repeat the claim that the Dolphin Leap test fails when its saved field is removed.
- I did not check the claim that the account-data and student-activity PostgreSQL suites still fail on `main`.
- I did not repeat the claim that unit tests miss the comparison faults.
- I had no workflow linter. For `ci.yml` I rely on GitHub having run the same file. The new `promotion-shadow.yml` has not run on GitHub.
- Memory use, production systems and live content.
