# A23 review of PR352: Dolphin Leap browser test in CI

Reviewer: `claude-code-subagent/a23_pr352`, an AI subagent, not a human. This review grants no merge, deployment, preview, content or live authority. The owner decides whether to merge.

## Result

Approved for the exact PR352 required check only. No Critical or Important findings. Four Minor findings are listed below.

## Exact versions

- BASE `cb85ea36887c1b69e8f8fa605a87e674ac9b6434`. GitHub main was this commit at the start and just before this report was written.
- SOURCE `23b8349cc26d7c677c2cebf330679fc52d386c42`, tree `42a7ea0b00c0083163df0586e84bb934b4bdb985`
- TOOLING `290e00f6b687b91cad9e2287e02f6c070705c31a`, tree `99796c20d14c776206af5b13e2ff5c101f1a6707`, sole parent SOURCE
- Source inventory digest (recomputed with my own script): `cd9ec9666380653f92ad35fdcdd33a66213b2f0b9e18343afe1e6b4b971c666f`
- Tooling inventory digest (recomputed the same way): `3419fb04b6240c80a737481aee21b488cd74533ba90c8ecfd7886a6a8bbbc279`
- SHA-256 of the raw `source-checks.json`: `dec0934d4cabb475b24e3ea9edb19b5b0f102ded0c4654a2a3e8d56398d16b0f`

The saved source inventory equals mine. The commit parents match the pinned graph, and redoing the merge of BASE gives the SOURCE tree without conflicts.

## What I examined

1. **Students, teachers and parents.** SOURCE changes only `.github/workflows/ci.yml` and a session log. TOOLING adds a document, a checker, its tests and an edit to `promotion-shadow.yml`. No product, dependency, migration or deployment file changes. The checker keeps all permission flags false, and nothing added can deploy or publish.
2. **Student safety and data.** The spec registers "Dolphin Leap Student" with an `example.test` username and a made-up guardian. The Playwright server listens on 127.0.0.1 with its own SQLite file, blank AI keys, the offline tutor profile and a fixed test session secret. `ci.yml` uses no repository secrets. I found no email, notification or outside call in the registration route. The browser job uploads no files, its run had no artifacts, and a search of its log found no test password or test username.
3. **Release process.** `scripts/github-candidate-checks.mjs` requires the job name `visualization-browser`, which is unchanged, as are its triggers and runner. It selects by job name and does not read step names, and I found no other file that uses the renamed step. A real failure of the new test blocks a release, which is intended. The change removes no check, so it cannot wrongly allow one.
4. **Checker.** Compared with PR351, the checker, tests and workflow edit differ only in pinned ids, names, paths, the test list and `baselineRuntimeBytesChanged: false`, which is right because no product file changes. I found no loosened rule. `docs/pr352-reviewed-code-gate.md` is accurate, apart from the earlier-review history I did not check.
5. **Claims.** The statements in the pull request, session log, `ci.yml` comment and gate document that I checked are true, subject to Minor finding 3. Main requires only `validate` and `promotion-shadow-gate`.

## What I ran

- PR352 contract tests at TOOLING: 27 of 27 passed.
- The three CI workflow test files: 35 of 35 passed.
- `release-package-gate.mjs --json`: valid, 45 resolution checks.
- Browser test with the `dolphin_leap_progress` line removed from `lib/server/userStore.ts`, on a production build in a throwaway copy: failed after the reload, round 1 instead of round 3.
- The exact CI command on unchanged code in the same copy: 4 of 4 passed.
- Eight other test files that read `ci.yml` or relate to it, with the BASE and the new `ci.yml`: the only difference was one more failure in the PR307 test (finding 2).
- Read GitHub run 52933435352 for SOURCE: `visualization-browser` passed, 4 of 4 in the shared command, with Dolphin Leap taking 42.1 seconds.

## Findings

Critical: none. Important: none.

Minor:

1. `.github/workflows/ci.yml:377`: the new test runs before the practice feedback step, so a Dolphin Leap failure skips that step. `playwright.config.ts` also fails the job on a flaky pass, so an unstable run could block a release until it is rerun. Both fail safe.
2. `scripts/promotion-reviewed-code-pr307.test.mjs:540-557` (test "CI pins only the two Playwright browser jobs to the supported Ubuntu image"): this old test now fails too, taking that file from 13 to 14 failures. No workflow or package command names this test file.
3. The pull request says the test took 37 seconds on GitHub. That matches the earlier run on `083f216eb` (36.9 seconds). The run on SOURCE took 42.1 seconds, well inside the 120 second limit. The session log line saying the entry "must be rebuilt" describes the state before this TOOLING commit.
4. `.github/workflows/ci.yml:343`: this job does not upload its trace or screenshot on failure, so a red Dolphin Leap run would have to be diagnosed from the log or repeated locally. This was already so before PR352.

## Not checked

- The complete gate `check` command with the real evidence commit, which does not exist yet. The contract tests exercise it with synthetic evidence.
- The statements about earlier PR352 reviews, because I was told not to read them.
- Postgres and phone behaviour, which the author already lists as limits.
- An actual release or the production workflow. I read the candidate check code and the relevant RELEASE.md section only.
