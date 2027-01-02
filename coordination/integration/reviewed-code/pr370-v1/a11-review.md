# A11 review (QA and regression): PR 370

I am an AI subagent, not a human. Identity: claude-code-subagent/a11_pr370. I did not write this change.

- BASE: f61b9c95cff1a45d863b4d3310574a53b1220985
- SOURCE: 3561c86536fd756245cde8ad5a130afd038ef21e
- TOOLING: f02be041c31d1fdc52d4d7d1c01fb8ccc15cb225

## Decision

Approved for the exact PR370 required check only. This is not approval to deploy or go live.

## Blocking findings

None.

## Other findings

Medium
- The merged tree (SOURCE) has not run on GitHub. The passing run is for head 47ce5c08d, before main was merged in, so it did not include the account-data and student-activity step that PR 369 added. The two steps use different servers and ports, and no product code under lib or app changed in between, so I expect no conflict. Because main does not require `postgres-integration`, someone must confirm that it passes on the final evidence head before merging.

Low
- .github/workflows/ci.yml:373-379: no wiring test names this step. The 35 source tests read ci.yml but do not mention the learner-authority step, so a later PR could remove it without those tests failing. I found no such assertion for the PR 369 steps either.
- lib/server/learnerAuthorityPostgresIntegration.test.mjs:7: without its address variable the test skips and still exits successfully. The workflow sets the variable and checks that it is not empty, so this cannot happen in the step as written. The step does not check the number of tests run.
- The test uses small stand-in tables, not the full storage schema. The gate document says so.

## Source diff

- SOURCE changes two files: ci.yml (23 lines added, none removed) and one session log.
- The service and the step match what the test requires: postgres protocol, 127.0.0.1, port 55461, user mais_authority_test, no password, database mais_authority_tests.
- The other servers in this job use ports 5432 and 55437. The PR 369 step uses the 55437 server with its own database. The new server has its own empty database, and no other step uses it. The port is bound to 127.0.0.1 only.
- Time: the job took 10 min 16 s on head 47ce5c08d, and the new step took about 1 s. On main at 1deea76db, which includes the PR 369 step, the job took 15 min 8 s. Both are well inside 30 minutes.

## Is the test meaningful?

Yes. GitHub CI run 53177966648, job 164674928845, head 47ce5c08d: the log shows 17 tests, 17 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo, in 554 ms. That is one parent test and 16 subtests. The server log for the same second contains the rejections the test provokes, such as learner-authority-publication-immutable, so it reached a real database.

Locally, without the variable, the file reported 1 skipped test. With a wrong port it exited with an error. Neither run connected to a database.

## Digests recomputed

All match the pinned or recorded values where one exists.

- SOURCE tree: ffc26511745107f61bc827bbd18e5d487138d578
- Source inventory: da8d4fb1fe8e3679877924952fe2ef306a0dd2a679619180f1ee6014ba3c4651 (source-inventory.json has the same content)
- Tooling inventory: 8f9b3657e1ddb541d468f159aa258d2221299e7dd8791cd1a091973568f45165
- Tooling tree: 5d3a45d0e1a61406c531e4b718f2c9e1615df9b6 (computed; no recorded value to compare yet)
- SHA-256 of source-checks.json: a63513b0e47c0636e5a1d286086a8da040a2e5851b0f10201b0bfd1d276e6ccd (computed; its value is not recorded elsewhere yet)

The inventory digests were computed with the checker's own functions, not a separate implementation. The trees came from git and the file SHA-256 from shasum.

## Checker compared with PR371

- After replacing the PR number and title, the checker differs only in pinned commits, digests, paths, source test files and count (35 instead of 11), workflow anchors, the scope text, and baselineRuntimeBytesChanged, which is now false. False is right: only CI and a log change. No rule is weaker.
- The contract tests still number 27. They add PR371 to the earlier checkers that must stay untouched. The wrong-PR list is now 368, 369, 371 and 374. The tampering examples use ci.yml instead of package.json.
- The promotion-shadow.yml edit equals the checker's expected output. It adds a selector branch, one allowed mode and two steps. The two removed lines are the old first `if`, which becomes `elif`, and the mode list, which returns with one more entry. No earlier step changes.

## What I ran

- scripts/promotion-reviewed-code-pr370.test.mjs: 27 of 27 passed, none skipped.
- github-candidate-checks, parent-console-gates and run-postgres-readiness-tests: 35 of 35 passed, none skipped.
- scripts/release-package-gate.mjs --json: valid, 45 resolution checks.
- The contract tests ran at the same time as the other two.
- Main was still at BASE, and the PR head on GitHub was still 47ce5c08d, when I checked.
- The worktree was clean after the checks.

## Not checked

- I did not start Docker or a database, so I did not repeat the PostgreSQL test myself.
- No full build, type check or browser test. I did not repeat the author's seven local runs or the temporary fault described in the session log.
- The owner's statement that the learner authority setting is missing in production.
- The content of PR 374, beyond its title and file list.
- The final evidence commit and admission record, which do not exist yet.
- I did not read the other reviewer's work for this PR.
