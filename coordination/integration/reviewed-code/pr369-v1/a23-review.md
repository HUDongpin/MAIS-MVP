# A23 review: exact PR369 PostgreSQL test repair admission

Reviewer: `claude-code-subagent/a23_pr369`. I am an AI subagent, not a human. I did not write this change, and I did not contact the A11 reviewer or read its work.

Decision: **approved for the exact PR369 required check only**. This is not approval to merge, deploy or publish.

- BASE `c6ec635d44c0b83aee1551c90ffeb73c9f09546b`
- SOURCE `0fd53d7c1a4d7a87231e1c3bc95251482456b9c6`
- TOOLING `cffe145e3f804b41b1206da128806abe140c8513`

## Blocking findings

None.

## Other findings

Medium: none.

Low:

1. `docs/pr369-reviewed-code-gate.md`, Known limits. The document correctly says that `main` does not require `postgres-integration`. It does not say that the production release tool does: `scripts/github-candidate-checks.mjs` lists that check in `RELEASE_REQUIRED_GITHUB_CHECKS`, and `scripts/deploy-vercel-production.mjs` calls that verifier. So after the merge, a failure or flake in the new tests on `main` blocks deployment. This makes the release gate stricter, not weaker.
2. The merged code has not yet run in GitHub CI. The green `postgres-integration` run was on the PR head `1b184564e`, before the merge with PR368, which changed `package-lock.json`. Confirm that check on the final evidence head before merging.
3. Branch protection has `strict: false`, so GitHub does not stop a merge after `main` moves. The post-merge check would then fail, but only after the merge. The gate document says to confirm the base first.
4. Reviewer identities are plain text, and the workflow and checker run from the PR head. They cannot prove who wrote a review. The gate document states this. It is inherited from earlier gates.

Outside this PR: the `health` workflow (`teacher-notice-health-monitor.yml`) failed in its two latest runs, on `c6ec635d4` and on `fb9ad85f5`. PR369 is in neither commit, so it did not cause this. I did not find the cause. The owner should look at it.

## What I checked

Gate integrity
- With PR numbers normalized, the PR369 checker differs from the PR368 checker only in pinned commits, tree, digest, paths, source test list and count, workflow anchors, labels, and `baselineRuntimeBytesChanged`, which is now `false`. That value is right because no product file changes. No rule was removed or loosened.
- The PR369 tests have the same kind of differences, plus two added assertions that protect the PR368 files. There are still 27 tests.
- I removed the PR369 selector, mode and steps from the new `promotion-shadow.yml` with my own script. The result is byte-identical to BASE, so no earlier selector or step changed.
- All six permission flags are `false`, and every review must have `liveAllowed: false`.
- From reading the code and running the contract tests: a squash, a moved base, reversed parents, an extra file, a changed source file, a later commit and another PR number are each rejected.
- `select` on the real worktree, which has no admission record yet, is blocked (`PR369_BLOB`, exit 2).

Scope
- BASE..SOURCE is four files: two test files, `ci.yml` and one session log. There is no product code, dependency, migration or deployment setting.
- The parents of SOURCE, `1b184564e` and `2039d2824` match the pinned values. A fresh `git merge-tree` of SOURCE's parents gives the same tree as SOURCE.
- SOURCE..TOOLING is the four files that the gate document names.
- GitHub `main` equalled BASE and the PR head was still `1b184564ebe454ddee6237bf791127899a655151`, both at the start and near the end of my review.

CI integration
- `ci.yml` has 15 added lines and no removed lines. The new step is last in `postgres-integration`, so no existing gate is reordered. No job name, trigger, condition or time limit changed, so the check names that release tooling reads are the same.
- GitHub job log for `1b184564e`: the new step took 28 seconds and passed 10/10 and 30/30 with no skips. The whole job took about 13 of its 30 minutes.

Gate document
- Its statements on scope, commits, required checks, order of the two files and accepted merge shape match what I found. Its limits are honest, apart from the omission in finding 1.

## Digests I recomputed

With my own script, not the checker's functions:

- SOURCE tree: `09a364d75b2966121e2d344c723fe47e4bc96341` (matches)
- Source inventory: `42c9ab81dea9388c3ce7170d2af504a66d87c5eb2126c92865f7ea00e5715c6f` (matches, and the recorded inventory has the same content)
- Tooling inventory: `821e2e702e76d15a2eb4250a0e4ee1d5408608b8d62259ef2593d57c5480e5f2` (matches)
- SHA-256 of `source-checks.json`: `0babdf2192cb03b337658b86f7bd6d192bb0085be2d86a217fc52592010f3d48` (no earlier recorded value to compare; its contents match my own runs)

## What I ran

- `scripts/promotion-reviewed-code-pr369.test.mjs`: 27 passed, 0 failed, 0 skipped.
- The three source test files that the gate names: 35 passed, 0 failed, 0 skipped.
- `scripts/release-package-gate.mjs --json`: valid, 0 errors, 45 resolution checks.
- Four more test files that read `ci.yml` (SCORM CI, classroom load smoke, Resend webhook migration, parent production acceptance): 99 passed, 0 failed, 0 skipped.

## What I did not check

- I did not run the two PostgreSQL test files; I relied on the GitHub log. I did not assess in depth whether each changed assertion is the best test of the product.
- I did not run a build, type check, browser test, Docker or the full regression suite.
- I did not run `scripts/rebase-promotion-baseline.test.mjs`, which also reads `ci.yml`. I read its `ci.yml` assertions; the PR removes no line from that file.
- I did not run the gate's `check` command with a real admission record, because the evidence commit does not exist yet. That commit must be inspected before merging.
- I did not touch production.
