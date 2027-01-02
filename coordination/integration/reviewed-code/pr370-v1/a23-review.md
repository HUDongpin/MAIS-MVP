# A23 review of PR370: learner authority PostgreSQL test in CI

Reviewer: an AI subagent, not a human (identity `claude-code-subagent/a23_pr370`). I did not write this change and did not contact or read the other reviewer.

## Decision

Approve for the exact PR370 required check only. This gives no permission to deploy, preview or publish content. I found no blocking problem.

- BASE `f61b9c95cff1a45d863b4d3310574a53b1220985`
- SOURCE `3561c86536fd756245cde8ad5a130afd038ef21e`
- TOOLING `f02be041c31d1fdc52d4d7d1c01fb8ccc15cb225`

## Blocking findings

None.

## Conditions before merge and release

1. SOURCE and TOOLING are not pushed, so GitHub has not tested this combination with PR369 and PR371. Confirm that `postgres-integration` passes on the evidence head. `main` requires only `validate` and `promotion-shadow-gate`.
2. Confirm that main is still BASE just before merging, and use a merge commit. Branch protection is not strict about being up to date. A squash or moved base is caught after the merge, when the push check fails; it is not prevented.
3. Wait for all CI jobs on the merged main commit before releasing.

## Other findings

Low:

- `.github/workflows/ci.yml:373`: the new step runs before the lesson-save and account-data steps. If it fails, those later steps do not run and the release is blocked. This is fail-closed, but it adds one more way for a release-required job to fail.
- `.github/workflows/ci.yml:333`: port 55461 is in the usual Linux temporary port range, so a rare clash at container start is possible. The existing service on port 55437 has the same exposure. The test fixes the port, so this PR cannot choose another.
- `lib/server/learnerAuthorityPostgresIntegration.test.mjs:94` and `:159`: two subtests wait for a database lock with up to 100 polls, 10 ms apart. A very slow runner could fail them. I saw no such failure.

Information:

- `scripts/promotion-reviewed-code-pr370.mjs:39`: reviewer identities are text, not signatures, and the checker runs from the PR head. The gate document says so.
- PR374 is open and also changes `ci.yml`. It will need its own admission.

## What I checked

Gate integrity:

- I read the whole PR370 checker and its diff against PR371. Differences are names, pinned values, paths, the source test list (35 tests instead of 11), and `baselineRuntimeBytesChanged: false`, which is right because no runtime file changes. No rule was removed or loosened.
- The test diff has the same 27 tests, retargeted, with two more assertions that the PR371 files are protected.
- The workflow diff adds one selector branch, one accepted mode and two steps. Earlier selectors and steps keep their content and order. The PR371, PR338, PR295-e2 and JSON guard scripts are unchanged from BASE.
- All six permission flags are false.
- By reading the code and running its tests: a squash, reversed or altered merge, an extra tooling or evidence file, a later commit, another PR number and a wrong base in the event are rejected.

Scope:

- BASE..SOURCE changes two files: `ci.yml` (23 lines added, none removed) and one session log (13 lines). There is no product code, test, dependency or migration change.
- SOURCE parents are `47ce5c08dc2a566a719c7eea86f4df55c4c6aaa1` then BASE. A fresh `git merge-tree` of them gives the same tree as SOURCE. TOOLING has SOURCE as its only parent and changes four files.
- GitHub main equalled BASE at the start and end of my review. The PR head was `47ce5c08dc2a566a719c7eea86f4df55c4c6aaa1` when I checked at the start.

Release effect:

- `scripts/github-candidate-checks.mjs:11` requires `postgres-integration`. The new service has its own port, user and empty database. Existing services, steps, their relative order and the 30 minute limit are unchanged.
- In the GitHub run on `47ce5c08d` (job 164674928845) the new step passed 17 of 17 with none skipped, in about one second. The service became healthy and the job took about 10 minutes. That run was before PR369 and PR371 were merged in.
- The learner authority test was not changed between that branch's base and BASE.
- CI on main at BASE was still running when I looked, including `postgres-integration` and `validate`. Its `promotion-shadow-gate` had passed.

Gate document: its scope, commit, acceptance and required-check statements match what I found, and its limits are stated openly. I could not verify the owner's report about the production setting.

## Recomputed values

All match the pinned or recorded values. I computed the inventories with a separate script, not the checker's own function.

- SOURCE tree: `ffc26511745107f61bc827bbd18e5d487138d578`
- Source inventory digest: `da8d4fb1fe8e3679877924952fe2ef306a0dd2a679619180f1ee6014ba3c4651`
- Tooling inventory digest: `8f9b3657e1ddb541d468f159aa258d2221299e7dd8791cd1a091973568f45165`
- SHA-256 of `source-checks.json`: `a63513b0e47c0636e5a1d286086a8da040a2e5851b0f10201b0bfd1d276e6ccd` (no separate pinned value exists yet; its contents agree with my results)
- `source-inventory.json` content equals my own inventory.

## What I ran

On Node 24.15.0, at the same time:

- `scripts/promotion-reviewed-code-pr370.test.mjs`: 27 of 27 passed.
- The three source test files: 35 of 35 passed.
- `scripts/release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.

The worktree was clean afterwards.

## Not checked

- I did not run the PostgreSQL test, Docker, a full build, type checking or browser tests.
- I did not run the final evidence commit through the gate, because it does not exist yet.
- I did not repeat the PostgreSQL job to measure how often it might fail.
- I did not check production or its settings.
