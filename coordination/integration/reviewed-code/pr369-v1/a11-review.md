# A11 review of PR 369 (QA and regression)

Reviewer: an AI subagent, not a human. Identity: `claude-code-subagent/a11_pr369`. I did not write this change and did not contact A23 or read its work.

- BASE `c6ec635d44c0b83aee1551c90ffeb73c9f09546b`
- SOURCE `0fd53d7c1a4d7a87231e1c3bc95251482456b9c6`
- TOOLING `cffe145e3f804b41b1206da128806abe140c8513`

## Decision

Approved for the exact PR369 required check only. No blocking finding. This does not approve a deployment.

Condition for the merger: the new CI step has passed on GitHub for `1b184564e` merged with the older main `fb9ad85f5`, not for SOURCE or the evidence head. Confirm that `postgres-integration` passes on the final evidence head, because main does not require that check.

## Was a test weakened or a product bug hidden?

I read each changed assertion against the product code. I found no hidden product bug.

- **Missing helpers.** `baa5851c5` added the learner-authority calls. The sandboxes now receive the imported `hasAuthorityInstallation`, `lockLearnerAuthority`, `requestMutationActor` and `LearnerAuthorityError`, and the extracted product text of `validateMutationActor`, `validateMutationDeadline`, `bindCommittedSessionGeneration` and `retiredAuthorityProjection`. The old stub of `safePostgresRevision` is replaced by the real function, which is stricter.
- **`mutationActorContext`** is a new, empty `AsyncLocalStorage`. That matches a call with no signed-in request. `validateMutationActor` then returns early, so these files do not test actor rejection. They did not test it before either.
- **`seedOnlyLessonContent: undefined`** is the product's own initial value. Only the cached-batch branch is left out; the comparison SQL is the real SQL.
- **DDL check.** Whole-word matching no longer matches `attisdropped`. I checked that it still matches `DROP TABLE`, `alter table`, `create index` and `CREATE` before a line break.
- **Lesson patch.** The old test relied on `state.payload || patch`, which `04caa499f` removed. `writePostgresDatabaseWith` now always stores the full payload; the patch argument only decides whether topic and question projections are skipped. An incomplete patch therefore cannot fail as the old test expected. The mismatch check is still tested: a trigger changes the stored payload, and both the direct writer and the real lesson save must reject and roll back.
- **Dashboard query.** The query moved to a shared loader. The same row assertions remain, and the test checks that Dashboard and Progress both call that loader.
- **Content comparison.** Every old expected value remains, and the batched version used by requests must now agree.
- No other subtest was removed or renamed. The student file went from 28 to 29 subtests (30 tests with the parent). The account file has the same 9 (10 with the parent).

## CI step

- The address, port 55437, user and database match what both files require; a wrong value fails instead of skipping. `test -n` stops an empty value.
- It creates a separate database, runs last, and runs the two files in sequence, so it does not touch the databases of earlier steps.
- GitHub job 164671863022, head `1b184564e`: success. Account file 10 tests, 10 passed, 0 skipped, 2.0 s. Student file 30 tests, 30 passed, 0 skipped, 25.1 s. The step took 28 s and the whole job 12 min 50 s, against a limit of 30 min. Other recent completed runs of this job took about 9 to 15.5 min.
- `promotion-shadow-gate` failed on that head with `PR358_EVIDENCE_TREE`. That is the expected result before this admission exists.

## Findings

Blocking: none.

Medium
1. The CI result above is for a merge with `fb9ad85f5`. Between that commit and BASE, no file under `lib` or `app` changed, but `package-lock.json` did (`cross-spawn`, `source-map-js`, `ws`). See the condition above.
2. Existing gap, not caused by this PR: the learner-authority test files, including `learnerAuthorityPostgresIntegration`, `learnerAuthorityApplication`, `learnerAuthorityParticipants`, `learnerAuthorityTransactions` and `requestMutationActor.test.ts`, are not named in any workflow, `package.json` or `scripts/run-*.mjs`. Actor and session-generation rejection (`lib/server/userStore.ts:9020`) in installed mode is therefore not shown to be covered by CI. The gate document states only part of this.

Low
3. `coordination/session-logs/2027-01-02-A08-dark-postgres-tests.md`, cause 1, says the sandbox gets "the real helpers, not stubs". This is true for the functions, but the actor context and seed-only values are empty initial values (`studentActivityPostgresIntegration.test.mjs`, the `writer` bindings).
4. The sandboxes still lack helpers used only in authority-installed or SQLite branches, such as `captureLearnerAuthorityBaseline`. A future call outside those branches would break the tests again. The gate document says so.
5. `studentActivityPostgresIntegration.test.mjs`: the incomplete-patch subtest does not cover changed topics or questions, where a patch would skip the projection. The caller guards this at `lib/server/userStore.ts` in `mutateLessonProgressDatabase` by comparing content before and after.
6. `accountDataPostgresIntegration.test.mjs:190` has an existing `assert.rejects` with no expected error, so any error satisfies that line.

## Checker compared with PR368

No rule is weakened. Apart from names, commits, digests, paths and wording, the differences are: the source graph now includes a merge commit with both parents pinned; the source tests changed from two files (11 tests) to three files (35 tests); and `baselineRuntimeBytesChanged` is false, which is correct because no product file changed. The contract tests still number 27, with two added assertions that the PR368 entries stay in the earlier workflow. The `promotion-shadow.yml` change is additive: a new first branch, one more accepted mode and two new steps. Earlier branches and steps are unchanged. The `ci.yml` change only adds lines.

## Digests I recomputed with my own script

All match the recorded values.

- SOURCE tree: `09a364d75b2966121e2d344c723fe47e4bc96341`. Merging BASE and `1b184564e` again gives the same tree.
- TOOLING tree: `7469d982bab90d06c2a657b4797bb26159268289` (no recorded value to compare yet)
- Source inventory: `42c9ab81dea9388c3ce7170d2af504a66d87c5eb2126c92865f7ea00e5715c6f`; `source-inventory.json` has the same content.
- Tooling inventory: `821e2e702e76d15a2eb4250a0e4ee1d5408608b8d62259ef2593d57c5480e5f2`
- SHA-256 of `source-checks.json`: `0babdf2192cb03b337658b86f7bd6d192bb0085be2d86a217fc52592010f3d48` (no recorded value to compare yet)

## What I ran

- `promotion-reviewed-code-pr369.test.mjs`: 27 of 27 passed.
- `github-candidate-checks.test.mjs`: 19 of 19. `parent-console-gates.test.mjs`: 15 of 15. `run-postgres-readiness-tests.test.mjs`: 1 of 1. None skipped.
- `release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.
- A script listing product names that the test sandboxes do not supply.
- Read-only GitHub queries for the job steps, log, main and PR head. Main was still BASE.

The worktree was clean afterwards.

## What I did not check

- I did not run the two PostgreSQL files myself; no database was allowed. Their results come from the GitHub log.
- I did not reproduce the failure counts on old main, the local timings or the four planted faults in the session log.
- I did not run a full build, type check or browser tests, and did not test the authority-installed mode.
- The `check` and `select` commands cannot pass on real evidence yet, because the evidence commit does not exist.
