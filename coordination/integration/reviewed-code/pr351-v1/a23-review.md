# A23 review of PR351, app_state single payload

Reviewer: `claude-code-subagent/a23_pr351`. I am an AI subagent, not a human reviewer. I did not write this change.

## Result: approved-for-exact-pr351-required-check

This is my second review. I rejected the first version because the session log and gate document wrongly said that the scoped lesson PostgreSQL tests already failed on main. Both now give the correct result, and the session log states the cause. I found no Critical or Important problem in the rebuilt version. The approval covers only the exact commits below and grants no permission to deploy.

## Versions and digests

- BASE: `1572a2b7013c92fddaf4c5b652379a4e893f882d`
- SOURCE: `2e9ca66c8971f52743eb8437a2ce7b4a72e5bb96`
- TOOLING: `aa75c0b5e08c3a7b438b2333ba57a86baf31b836`, direct child of SOURCE
- Source inventory digest: `597b77466c7cfa2f91568b17fa23d38005d9da09ec83728b590e4762c9410693`. I computed it; it equals the pinned value and the supplied inventory.
- Tooling inventory digest: `b96b153fdfe2e98dc1fc8b39a7b686fb0750bdcfe6dca9f0bc6b31ce79739391`. I computed it; it equals the value in the recorded checks.
- SHA-256 of the recorded checks file: `18daa7767376d824c37480aeb06e20566412d30689a68c17fb254488e758620a`

## Findings

### Critical

None.

### Important

None.

### Minor

**M1. An earlier step can limit memory for lesson saves, and the log does not say so.**
`coordination/session-logs/2026-12-31-A08-app-state-single-bind.md`, memory entries; `lib/server/userStore.ts`, `postgresLessonContentProjectionsMatchByRecord`

Before a scoped lesson save writes the row, it sends about 26 MB of curriculum content to Postgres for a comparison. This change does not touch that step. With my synthetic row, that comparison ran out of memory first, so old and new lesson saves had the same limit: both passed at 530 MB and both failed at 520 MB. The author's row shows a gain, and the log reports that production fails in the UPDATE, which comes later. The records already say that the lesson gain may be small and that errors may remain, so this does not make them wrong. The owner should know that a further fix may be needed there.

**M2. "It was never published" will become out of date.**
`docs/pr351-reviewed-code-gate.md`, "Exact source"

GitHub did not have commit `a6f8ef4a7` when I checked, so the statement is true today. Publishing this branch will also publish that commit and its revert as history. The revert is exact, so the rejected tooling has no effect on the final files.

## Correction of my first finding

- The log and gate document now list only two failing files, `accountDataPostgresIntegration` and `studentActivityPostgresIntegration`.
- The log says that the scoped lesson file passes 13 of 13 with and without this change, that it had been run against SQLite by mistake, and that A23 rejected the first evidence. This matches my results.
- The log and gate document now say that memory figures depend on the row, and the log quotes my measurements correctly.

## Changes since the first review

- Apart from comments, `writePostgresDatabaseWith` is identical in `04caa499f`, the first SOURCE, the new SOURCE and TOOLING. The new `ctid` comment is accurate and claims less than before.
- PR350 changes page start-up files, its own records, tests and tooling, and the workflow. It changes nothing under `lib` and no dependency, so it does not interact with the save.
- Commit `d84cc9964` restores the exact tree from before the rejected tooling. Both merges of main equal a clean automatic merge. The gate document's description of the history is correct.
- The new test assertions work. The test failed when I made the statement store the previous payload, accept a missing row version, or bind the payload twice. I restored the file afterwards.

## Data safety

The code is unchanged, so these results from the first review still apply:

- Every caller locks and reads the row before writing, and the write requires the exact previous revision. I found no route to a stale write or a lost update.
- A trigger that changes the payload makes the comparison fail. A later UPDATE in the same transaction changes `ctid`, even when the revision does not change.
- Two old and two new writers ran at the same time: 28 saves were acknowledged and exactly those 28 were stored. The other 72 attempts hit lock timeout `55P03`, which the records disclose.
- No table or stored format changes, so returning to the old release needs no data change.
- I found no new exposure of the payload in errors or logs.

## Memory

New in this review: I limited the address space of a local PostgreSQL 16 server and ran the real save code with a synthetic 27.4 MB row.

| Limit | Full save, BASE | Full save, SOURCE | Lesson save, BASE | Lesson save, SOURCE |
| --- | --- | --- | --- | --- |
| 850, 700, 600 and 550 MB | fails, `53200` | passes | passes | passes |
| 500 MB | fails, `53200` | passes | fails, `53200` | fails, `53200` |
| 450 and 400 MB | fails, `53200` | fails, `53200` | fails, `53200` | fails, `53200` |

At 550 MB and above, the old full save failed in the `app_state` UPDATE, the statement named in the log. This supports the log's full-save limits. I did not reproduce its lesson-save limits, because my row reaches the limit in M1 first.

From the first review, peak resident size, old then new: full save 773 MB, 355 MB; lesson save with an empty change 421 MB, 373 MB.

## Governance

- Compared with the PR350 checker and tests, only identifiers, pins, the commit graph, file lists, test names and counts differ. I found no loosened rule, missing pin or changed authority. All six permission flags remain false.
- The workflow edit only adds the PR351 selector branch, mode name and two steps, placed before PR350.
- The commit graph, the seven source files and the four tooling files match the pins.
- I found no credentials, personal data or production data in the changed files, and no breach of AGENTS.md or CLAUDE.md.
- The corrected public pull request description agrees with the log and with my results where I could test them. It correctly says that no admission has been published yet; that line will need an update when one is.
- GitHub shows that the Resend webhook PostgreSQL check passed on `fd5885f26`, as the log says. The other full checks on that commit passed too, except `promotion-shadow-gate`, which needs this admission.

## What I ran

| Check | Review | Version | Result |
| --- | --- | --- | --- |
| Contract tests | new | TOOLING | 27 of 27 pass |
| Five storage test files | new | TOOLING | 96 of 96 pass |
| `release-package-gate.mjs --json` | new | TOOLING | valid, 45 resolution checks |
| Three deliberate faults in the save code | new | TOOLING | each is caught |
| Memory limit runs | new | BASE and SOURCE | table above |
| Nova integration, including three fault-injection modes | first | first SOURCE | 14 of 14 pass |
| Practice attempts, real PostgreSQL | first | first SOURCE | 2 of 2 pass |
| Teacher notice outbox | first | first SOURCE | 14 of 14 pass |
| Learner authority application | first | first BASE and SOURCE | 11 of 11 pass on both |
| Scoped lesson PostgreSQL | first | `187b8b29f`, first BASE and SOURCE | 13 of 13 pass on all three |
| Account data PostgreSQL | first | first BASE and SOURCE | 6 of 10 fail on both, same tests |
| Student activity PostgreSQL | first | first BASE and SOURCE | 26 of 29 fail on both, same tests |

The recorded checks file agrees with my new results.

## What I did not check

- The complete gate `check`, because the evidence commit does not exist yet.
- The production error, production's memory limit, row and settings. I used no production system.
- The hosted database service and its connection pooler.
- The author's memory figures with the learner-authority tables installed, and a real lesson completion at the 27 MB size.
- The account data and student activity tests on `187b8b29f` itself. I compared them on the first BASE.
- The type check, production build, browser tests and Resend webhook suite locally, and any GitHub check on the new commits, which are not published.
