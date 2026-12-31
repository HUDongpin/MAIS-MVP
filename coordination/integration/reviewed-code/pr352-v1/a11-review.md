# A11 review of PR352: Dolphin Leap browser test in CI

I am an AI subagent (`claude-code-subagent/a11_pr352`), not a human. This review covers QA, regression, code and architecture for the exact versions below. It grants no merge, deployment or live authority.

## Result

Approved for the exact PR352 required check. I found no Critical or Important problem and five Minor ones.

## Versions and digests

- BASE `cb85ea36887c1b69e8f8fa605a87e674ac9b6434`. A live query showed it was still `main` at the start and again after my tests.
- SOURCE `23b8349cc26d7c677c2cebf330679fc52d386c42`, tree `42a7ea0b00c0083163df0586e84bb934b4bdb985`, the live head of the pull request at both times.
- TOOLING `290e00f6b687b91cad9e2287e02f6c070705c31a`, tree `99796c20d14c776206af5b13e2ff5c101f1a6707`, whose only parent is SOURCE.
- Source inventory digest `cd9ec9666380653f92ad35fdcdd33a66213b2f0b9e18343afe1e6b4b971c666f`
- Tooling inventory digest `3419fb04b6240c80a737481aee21b488cd74533ba90c8ecfd7886a6a8bbbc279`
- SHA-256 of `source-checks.json`: `dec0934d4cabb475b24e3ea9edb19b5b0f102ded0c4654a2a3e8d56398d16b0f`

I computed both inventory digests with my own script and with the repository helper; they agree. The recorded `source-inventory.json` equals my inventory.

## Findings

Critical: none. Important: none.

Minor:

1. A slow server can look like lost progress. `components/games/DolphinLeapGame.tsx:42` stops waiting for saved progress after 5 seconds and starts at round 1, and the spec then fails at `tests/e2e/dolphin-leap.spec.ts:60`. `playwright.config.ts` retries once in CI but also sets `failOnFlakyTests`, so one such miss makes the job red even if the retry passes. I saw no such failure in two GitHub logs or my own run.
2. A Dolphin Leap failure does not hide the other spec in the same command, but it makes GitHub skip the next step, the unpersisted attempt feedback test (`.github/workflows/ci.yml`, after line 377). The visualization spec could already do this; there is now one more possible cause.
3. The check covers SQLite on desktop only. PR351 changed the Postgres writer, which this test never reaches. The pull request and session log state this limit.
4. `visualization-browser` is not a required check on `main`, so a red result does not block a merge by itself. It is in the release list in `scripts/github-candidate-checks.mjs`. The pull request says so.
5. The old PR307 contract compares `ci.yml` with one exact earlier text. That comparison holds at BASE and fails at SOURCE. I found no reference to that test file in the workflows, `package.json` or other scripts, and `validate` passed on SOURCE.

## The ci.yml change

- I parsed both versions. Exactly one step differs, in its name and command. Every other job, trigger, permission and environment setting is identical.
- The command keeps the earlier spec and project and adds the Dolphin Leap spec. `--list` shows 4 tests: 1 Dolphin Leap and the 3 earlier ones.
- I found no script or test that depends on the old step name or command.
- GitHub run 52933435352, on SOURCE, ran both specs with 1 worker: 4 passed. All seven jobs of that CI run succeeded.

## Isolation, reliability and cost

- The config fixes one worker and no parallel tests. Dolphin Leap runs first and registers its own new student; the visualization spec uses the demo student. A retry registers another new student. I see no way for them to disturb each other's data.
- Dolphin Leap took 42.1 seconds on GitHub on SOURCE and 36.9 seconds on `083f216eb`, against a limit of 120 seconds.
- The step took 4 min 24 s on SOURCE and 3 min 30 s on BASE, so about 54 seconds more in that pair of runs. There is no additional app build.

## Does it catch lost progress on the current code?

Yes, for the fault I tried. In my own copy at TOOLING, which contains PR350 and PR351, I ran the exact CI command with `CI=1` on port 3495:

- Unchanged: 4 passed. Dolphin Leap took 30.5 seconds.
- With the `dolphin_leap_progress` line removed from `lib/server/userStore.ts` (line 7880): Dolphin Leap failed on both the first try and the retry, at the check after the reload, with round 1 instead of round 3. The 3 visualization tests still ran and passed.

I restored the file and confirmed no tracked change remained.

## Tooling

- SOURCE changes 2 files and TOOLING 4, as listed. SOURCE's parents are `dce12497c` and BASE, and repeating the merge gives the same tree without conflicts.
- I compared the checker and its tests with PR351's. The differences are the pinned ids, paths, names and wording, the three CI workflow tests (35) in place of the storage tests (96), and `baselineRuntimeBytesChanged: false`, which is right because no product file changes. I found no loosened rule.
- `promotion-shadow.yml` equals the checker's expected additive edit of the BASE version.
- `docs/pr352-reviewed-code-gate.md` matches what I checked.

Run at TOOLING:

- `node --test scripts/promotion-reviewed-code-pr352.test.mjs`: 27 passed, 0 failed.
- The three CI workflow test files: 35 passed, 0 failed.
- `node scripts/release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.

## Not checked

- The complete gate `check` command with real evidence. The evidence commit does not exist yet, and I did not try the full check in this long folder path.
- Phones, Postgres saving, and repeated runs to measure how often the test fails by chance.
- Other ways of losing progress than the one removed line.
- The full PR307 test file; I ran only its `ci.yml` comparison.
