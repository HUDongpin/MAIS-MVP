# A23 review of PR354, CI test coverage

- Reviewer: `claude-code-subagent/a23_pr354`. I am an AI subagent, not a human. I did not write this change.
- Role: governance, security, evidence honesty and release risk.
- Result: **approved-for-exact-pr354-required-check**. I found no Critical or Important problem and five Minor ones.
- This approval covers only the exact versions below. It grants no deployment, preview, content or live authority. The owner decides whether to merge.

## Versions and digests

| Item | Value |
|---|---|
| BASE | `15f9395f1caa269c6aaaedb0268bb8663d5d927a` |
| SOURCE | `f0adef988608ae74de1a32ba03fd3c9f9624fb3f` |
| SOURCE tree | `5ecbddaf132d0697eaa34d05111aa29e72a5c8e5` |
| TOOLING | `16d83555b65a30542dff8c7b09aa0023783abc7a` |
| Source inventory digest | `4e0117daf68b807e40e19c090ceb1292260d08324282d17a68997ee47d51e111` |
| Tooling inventory digest | `df6c76984c497e49892e9479db231995bf6f0229d7f8c793ddfefcf479bd3d45` |
| Recorded checks, raw SHA-256 | `7780a70c96185f28762c8d895185de795627f01811b0b4bb3993ec9ca8b91570` |

I computed both inventory digests with the checker's own functions. The source digest equals the pinned value, the tooling digest equals the one in the recorded checks, and the supplied source inventory equals my own.

## Findings

### Critical

None.

### Important

None.

### Minor

1. **No GitHub run yet for SOURCE or TOOLING.** `docs/pr354-reviewed-code-gate.md:18-19` correctly says the first GitHub run came before the longer limit, but no document says plainly that SOURCE itself has not run on GitHub. The risk is low: after the tested commit `91f610021`, SOURCE changes only the time limit and the log. Neither job that runs the new tests is required on `main`, so someone should confirm that `postgres-integration` and `visualization-browser` are green on the final head before merging.
2. **The public PR description will be out of date after the push.** It matches the pushed commits, but does not mention the 360 s limit, and it says there is no admission yet. Update it when the new commits are pushed.
3. **Old header in a session log.** `coordination/session-logs/2026-12-31-A20-dolphin-leap-ci.md:3-4,8` still names PR 352 and its branch as the target and says that entry must be rebuilt. Line 10 corrects this.
4. **A Dolphin Leap failure hides one later check.** In the `visualization-browser` job (`.github/workflows/ci.yml:401-407`), the practice-pager step does not run if the combined step fails. The job is still red, so no failure is hidden as a pass. The DOM-contract step already had this effect.
5. **Local time varies a lot.** The A08 log (`coordination/session-logs/2026-12-31-A08-lesson-save-ci.md:15`) says about 16 s locally. My passing run took 80 s with other work on the computer. This supports the longer limit; it does not contradict the log.

## Workflow security and scope

I compared the parsed `ci.yml` of BASE and SOURCE. These are all the differences:

- `postgres-integration`: one new service, `postgres-lesson-save`, with its image, three environment values, port and health check.
- `postgres-integration`: one new last step, with six environment values and its command.
- `visualization-browser`: the DOM-contract step has a new name and also runs `tests/e2e/dolphin-leap.spec.ts`. It still runs the DOM-contract spec on the same browser project.

Everything else is equal. There is no new trigger, permission, secret, action, job, condition or `continue-on-error`. No step was removed or reordered.

- **Service without a password:** acceptable. It holds only synthetic data on a temporary GitHub runner, is published only on 127.0.0.1, and ends with the job. The existing PostgreSQL service in the same job is published on all addresses with a fixed test password.
- **Image:** `postgres:16-alpine` is a tag, not a digest. The existing services use the same tag.
- **Untrusted code:** the new commands run repository tests in jobs that already run repository code on pull requests. This adds no new route.
- **Dolphin Leap step:** the `ci.yml` lines that `91f610021` changes are identical to those that `23b8349cc` changes against `cb85ea368`.
- **Test file:** the new assertion makes the test stricter. The app does choose SQLite unless the setting is exactly `postgres` (`lib/server/userStore.ts:2051-2052`). The 360 s limit fits inside the job's 30 minutes. No assertion was removed.

## Evidence honesty

| Claim | What I found |
|---|---|
| Lesson-save tests ran on GitHub, 13/13 | Confirmed, run 52942542706 at `91f610021`: 13 passed, 0 failed, 0 skipped |
| 104 s of the 120 s limit | Confirmed: 104.3 s |
| Whole job 9 min 8 s | Confirmed |
| Dolphin Leap ran on GitHub | Confirmed: it passed in 36.2 s, and the step passed 4 of 4 |
| 42 seconds on PR352 | Confirmed: 42.1 s at `23b8349cc` |
| Only `validate` and `promotion-shadow-gate` are required | Confirmed from branch protection. No other branch rules exist |
| Step fails without the storage setting | Reproduced: it stops at the new assertion |
| One column left out: step fails, unit tests pass | Reproduced with `textbook_publisher` removed from the question comparison |
| Cached batches used for any content: step fails, unit tests pass | Reproduced |
| PR353 A11 review found these two faults | Confirmed in its report |

The stated limits are fair. The failing `promotion-shadow-gate` run at `91f610021` is expected and is disclosed.

## Governance

- The PR354 checker and test differ from the PR353 versions only in names, pinned commits, paths, the list and count of related tests, the scope text, and `baselineRuntimeBytesChanged`. No rule, pin or permission is loosened. All permission flags are false.
- PR353 ran storage tests in its gate. PR354 runs three CI workflow test files instead. That fits this change, because no product storage code changes.
- `baselineRuntimeBytesChanged: false` (`scripts/promotion-reviewed-code-pr354.mjs:288`) is right. The change touches only workflows, one test file, documents and the checker with its test.
- The commit graph is exact: four commits from BASE to SOURCE, and TOOLING is a direct child of SOURCE. SOURCE changes four files and TOOLING changes four files, all with mode 100644.
- `promotion-shadow.yml` equals the checker's expected additive edit byte for byte. Earlier selectors and steps are unchanged.
- The changed files contain no credentials, personal data or production data. The database addresses are local and synthetic.
- The change follows `AGENTS.md` and `CLAUDE.md`: owner, target PR, creation date and expected closeout are recorded, and the slice is small.

## What I ran

| Check | Result |
|---|---|
| PR354 contract tests | 27 of 27 passed |
| Three CI workflow test files | 35 of 35 passed |
| Release package gate | valid, no errors, 45 resolution checks |
| Lesson-save tests on a fresh PostgreSQL 16 | 13 of 13 passed |
| Same tests without the storage setting | failed, as intended |
| Same tests with each of the two faults | 11 of 13 passed, 2 failed, for each fault |
| Two storage unit test files with each fault | 45 of 45 passed, for each fault |
| Eleven test files that mention `ci.yml` | 254 tests: 253 passed, 1 skipped, 0 failed |

The first three results match the recorded checks. For the PostgreSQL runs I used my own containers and a temporary copy of the test file with only the port changed. I removed the containers and copies and restored the source file.

## What I did not check

- The complete gate `check`, because the evidence commit does not exist yet.
- Any GitHub run of SOURCE or TOOLING, because they have not been pushed.
- The Dolphin Leap test locally, or its reported failure when `dolphin_leap_progress` is removed. I confirmed only the GitHub passes.
- The step without the test database address. I read that guard but did not run it.
- The type check locally. GitHub's `validate` passed at `91f610021`.
- The author's exact list of ten related test files. I chose my own list and left out three earlier promotion checker tests.
- The reported failures of the two PostgreSQL suites that are not added.
- Memory use, phones, and Dolphin Leap on PostgreSQL.
