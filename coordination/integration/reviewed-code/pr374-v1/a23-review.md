# A23 review of PR 374: candidate-to-live promotion and integration

Reviewer: `claude-code-subagent/a23_pr374`. I am an AI subagent (Claude Code), not a human. I did not write this change, and I did not contact the A11 reviewer or read its work.

Decision: **approve for the exact PR374 required check only.** This grants no deployment, preview, live content or other permission. The owner decides whether to merge.

- BASE `2cfe45b8691e1b3753291184d13a9bef48854d19`
- SOURCE `29bb4f3deb42d4af7f6a9338ba0b21cd384f4073`
- TOOLING `8f22fe41b6782c33562cae7257f53910ee800b14`

## Blocking findings

None.

## Must be confirmed before merging

1. The merged `postgres-integration` job has not run anywhere that I can see. The passing GitHub run (job 164685640054) tested PR head `bdcf50f70` merged with `fb9ad85f5`, before PR370 and the later PR369 steps were present. `main` does not require this check, so a failure would not stop the merge but would stop a release. Confirm that it passes on the evidence head. The gate document asks for this.
2. Confirm that main still equals BASE at merge time, and use a merge commit. Branch protection is not strict, so GitHub will not enforce the base. A squash or moved base is caught only after the merge, by the failing push check.

## Other findings

Low:

- `.github/workflows/ci.yml:363-395`: the new step runs before four older steps. If it fails, those steps do not run, so their results are hidden. The job still fails, so no gate is weakened. The gate document says this.
- `.github/workflows/ci.yml:295`: a hung job can now take 50 minutes to fail instead of 30.
- `scripts/parent-console-gates.test.mjs:209-211` and the four test comments justify the limits with runners "over six times slower". On the one GitHub run, these five files took about the same time as on a laptop: 122 seconds for the step and 12m18s for the whole job. The new limits are generous, not proven necessary. They do not change any assertion about behaviour.
- `.github/workflows/ci.yml:367`: the comment says the settings come from `run-native.py`. That script also sets `pg_stat_statements.track='all'`, `track_planning=on` and some WAL settings, which CI does not. With the default, statements run inside database functions are not counted separately. The Progress check looks for a query sent by the application, so I do not consider this blocking.

Information:

- The GitHub API still reports the PR's base commit as `fb9ad85f5`. The checker requires BASE in the event. If GitHub does not refresh it on the next push, the check fails closed.
- When I looked, `validate`, `postgres-integration`, `teacher-parent-e2e` and `visualization-browser` were still running on BASE itself.
- The checker runs from the PR head and reviewer identities are plain text. The gate document says so.

## What I checked

Gate integrity:

- After replacing PR numbers and names, the PR374 checker differs from the PR375 checker only in pinned commits, parents, tree, digest, paths, source test list and count, and workflow anchors. No rule was removed or loosened. The test file diff shows the same 27 tests, with two more assertions that protect the PR375 files.
- `promotion-shadow.yml` at TOOLING is byte-identical to the checker's expected additive change to BASE. Earlier selectors and steps are unchanged.
- All six permission flags are false.
- The code and passing tests reject a squash, reversed parents, a changed base, an extra file, a changed source file, a later commit, another PR and a fork. Without an evidence commit, the real checker stops with `PR374_BLOB`, exit 2.

Scope:

- BASE..SOURCE changes the seven files listed in the gate document: one workflow, four test files (time limit and one comment each), one CI wiring test and one session log. There is no product code, dependency or migration.
- SOURCE..TOOLING changes only the four listed tooling files, and TOOLING's only parent is SOURCE.
- All pinned parents match. A fresh `git merge-tree` of SOURCE's parents gives the SOURCE tree.
- Remote main equalled BASE, and the PR head was still `bdcf50f7007191d4daf2c29fc2d40a4ed390afb1`.

Integration:

- I parsed both versions of `ci.yml`. Removing the new step and restoring the limit to 30 gives exactly the BASE workflow, so the PR369 and PR370 steps are intact. The learner authority service appears once.
- The order is sound by reading: the new step restarts only its own server, recreates the database for each file, and leaves an empty one for the PR370 schema test, which creates its own tables. I found no role or other server-wide change in the learner authority tests. The lesson-save server is not touched.
- The step's shell text passes `bash -n`. A failing file stops the step.
- In the earlier GitHub run, the five files passed 41 of 41 with none skipped.
- `scripts/github-candidate-checks.mjs` requires a completed, successful `postgres-integration` check and does not wait for it. It does not read the job limit. A longer job delays a release but cannot pass one early. I found no wait for this job in `scripts/deploy-vercel-production.mjs` or the other workflows.
- The changed assertion still pins one exact limit.

Gate document: accurate on the points I checked, and its known limits are honest. I could not check the owner's statement that the learner authority setting is missing in production.

## Recomputed digests

The two inventory digests were computed with my own script and with the checker's functions. Both agree.

- SOURCE tree: `162e7cb4f3bbe77a679abd19238abcfc3912907a` (matches)
- Source inventory: `94e63dea774b3b92461964d65c7b50711060e6829d3937e7e601eb2cdb4d2cba` (matches; recorded inventory file has equal content)
- Tooling inventory: `fd7e7a8b75d3b9aa18b355d8664c12804381f84aa4c94e2feef6a3ad54a2ac00` (matches)
- SHA-256 of `source-checks.json`: `277416f7fe8fe881d440215686dbe3e23f1742df9ace95f78ad7777f57eb26ee` (no earlier value to compare with)

## What I ran

Node 24.15.0, in the worktree:

- `scripts/promotion-reviewed-code-pr374.test.mjs`: 27 of 27 passed, none skipped.
- The three source test files: 35 of 35 passed, none skipped.
- `scripts/release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.
- `production-deploy-workflow.test.mjs` and `teacher-notice-resend-webhook-migration.test.mjs`: 18 of 18 passed.

These match `source-checks.json`. The worktree was clean afterwards.

## What I did not check

- I did not run any PostgreSQL test, Docker, a build, type checking or browser tests.
- I did not run the merged CI job or the full `check` command, which needs the evidence commit.
- I did not inspect production or its settings.
- The evidence commit does not exist yet, so I have not reviewed it.
