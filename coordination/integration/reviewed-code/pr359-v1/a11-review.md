# A11 review of PR359: practice games rebuild

Reviewer: an AI subagent, identity label `claude-code-subagent/a11_pr359`. Not a
human. I did not write this change, and I did not read the A23 review.

## Decision

Approved for the exact PR359 required check. I found no blocking problem. This
gives no deployment, preview, live content or merge authority.

## What was reviewed

| Item | Value | Result |
| --- | --- | --- |
| BASE | `40aafadc328dbcb89e20a6a8e3966a8fdda24d28` | pinned |
| SOURCE | `53ae9a9ad6a5d8264ee3676f27ce90545c54516f`, tree `e75f080793f87322283f441b680a3afa3c477d0b` | matches |
| TOOLING | `370aab2f219471a3ac32f860dbbd6693ff9dde3e`, tree `29d87c403a23950ce6fbe15618030d7b3ce400b3`, only parent SOURCE | matches |
| Source inventory, 51 files | `705c5a2ca821c76950831b1d559b527c4a63551c3cd74ca3ed3fd989a6df4fa9` | recomputed, equals the pin and the recorded file |
| Tooling inventory, 4 files | `f88113d76a6822415030624dbade80c9258fb05f0080b564bd07430695d3ee5a` | recomputed, equals the recorded value |
| Raw SHA-256 of source-checks.json | `8c22d2c0e84169acbc4138e8587396ca7dbb0787affb63f783e63be5a5930fd5` | computed |

The digests were computed with the gate's own exported functions, not with a
second implementation. `git merge-tree` of SOURCE's two parents gives SOURCE's
exact tree without conflicts, so the merge adds nothing of its own.

## Findings

Blocking or high: none.

Low (all worth a follow-up):

1. The guided tour now tells students something untrue.
   `components/onboarding/StudentGuidedTour.tsx:56-58` says "a strong score
   unlocks a game" in three languages. Nothing is unlocked any more. The rules on
   the student rewards panel (`components/dashboard/StudentRewardsPanel.tsx:392`)
   also still say "Unlock Adventure Island from Practice Arena and clear it
   with checked quadratic answers" and "up to 30 points" for Fishing
   (`lib/server/userStore/gamificationRewardRedemptionPersistence.ts:239,245`).
   The games now pay by other rules, at most 28 for Fishing. PR359 changed neither
   file, and the admission document does not list them as known limits.
2. Two open tabs can lose an unsent reward. Each tab reads the waiting list once
   and then overwrites the whole stored list
   (`components/games/kit/rewardQueue.ts:27,33-36`). I reproduced it in Chrome:
   with the reward request failing, one tab won the 6 by 6 net and was told "Your
   reward is safe on this device"; a second tab then won the 1 by 11 net. After
   both were closed and the connection returned, only the second reward was paid.
   The first round still showed as finished. The child can play it again and is
   then paid. By reading, the same overwrite can drop a reward held back by the
   daily limit.
3. "Your reward is safe on this device" is also shown when storage is blocked and
   the request fails (`components/games/kit/rewardCopy.ts:31-32`,
   `components/games/kit/useRewards.ts:29-32`). The move is then only in memory
   and is lost when the page closes. With storage blocked but the server
   reachable, the reward was paid normally.
4. Some tests claim more than they check.
   - "the closing puzzles are true" (`components/games/practiceGameScreens.test.ts:39`)
     checks the island row count and the fish numbers, but not the wording, and
     does not cover the tank, virus or match puzzles. Changing "Three of them share
     a row" to "Four" passed, as did changing "28 ÷ 4 = 7" to 8. I checked the
     shipped lines by hand and they are true.
   - Nothing fails if the "first badge" check
     (`lib/server/userStore/practiceGameRewardsPersistence.ts:86-87`) ignores the
     student or never matches. That code decides only whether the badge message is
     shown, and the code as shipped is right.

Information:

5. Unused code: `open()` in `rewardQueue.ts:73`, and `memory` in
   `useRewards.ts:23,30`, which is written but never used as a fallback.
6. Any 4xx answer, not only a lost sign-in, shows the "sign in again" message and
   is not retried until the next win or page load (`useRewards.ts:37`).

## Correctness

- I read the rules, hints, misses, wins and closing puzzles of all five games. I
  found no false mathematics. Closing answers: a prime such as 7 for the net; 72°
  for five robots; row 2 for the island; 32 against 36, so the second virus is
  bigger by 4; and 2 and 2 for the match puzzle.
- Rewards: a move sent twice at once through the store paid once. Two tabs winning
  the same creature in Chrome paid 3 XP once. Rewards that did not fit under the
  daily limit were held back whole. Odd and damaged moves never threw.
- Logging out: a win made after the session ended stayed on the device. The next
  child on that browser saw 0 of 7 and no finished rounds. When the first child
  signed in again, the win was paid.
- Dolphin Leap: I ran the old and new sound files against a fake audio device with
  the same random seed. Music at level 6 plus seven effects gave the same 20,190
  audio calls. Its browser test passed.
- Practice page: the unlock request and its state are removed, while the code that
  remembers a strong round for island stars stays.
- On a 360-pixel screen, the Practice page, Dolphin Leap and all five games
  (including the second Virus Blaster address) showed no sideways scrolling and no
  console or page errors. I looked at three of the screenshots: Adventure Island,
  Virus Blaster and Tank.

## The gate

- With the PR number normalized, the checker differs from the PR347 checker only in
  pins, paths, test list and count, labels, record field names, the evidence folder
  and the workflow anchors. No rule is loosened. Its test file differs only in
  matching values and two more assertions about earlier admissions.
- The workflow at TOOLING equals `expectedWorkflow(BASE workflow)` exactly: one
  selector branch, one allowed mode and two steps.
- I confirmed these claims in the admission document: 28 new, 16 changed and 7
  deleted files, the commit graph, 79 tests, the 28 and 35 point totals, and that CI
  runs neither `practice-games.spec.ts` nor the earlier games' browser tests. I
  found no false statement, but finding 1 is missing from its known limits.

## What I ran

On Node v24.15.0, in the clean checkout at TOOLING:

- `node --test scripts/promotion-reviewed-code-pr359.test.mjs`: 27 passed.
- `node --import tsx --test` with the gate's `GAME_TESTS`: 79 passed.
- `node scripts/release-package-gate.mjs --json`: valid, no errors, 45 checks.
- `npx tsc --noEmit --incremental false`: no errors.
- `npm run test:components`: 1032 passed. `npm run test:mvp`: exit 0, 34 passed.
- Related game reward, account deletion, tour, lesson directory and source
  regression tests: 128 passed.

In a disposable clone at TOOLING, with a production build, a local SQLite database
and desktop Chrome:

- `tests/e2e/practice-games.spec.ts`: 7 passed, exit 0 (I told the run to stop
  after the last test, while its server was shutting down).
- `dolphin-leap.spec.ts` and `practice-pager.spec.ts`: 12 passed and 7 skipped
  by the run. I stopped this run myself after its last test, while its server was
  shutting down, so it printed no final summary.
- My own browser script for two tabs, blocked storage, logging out and small
  screens, and my own tests of the reward queue and store.
- 18 deliberate breaks, one at a time, against the three new test files: 13
  caught, 5 not. The 5 are the two badge-check edits and three wording edits (the
  two in finding 4, and "bigger" to "smaller" in the virus puzzle).

The checkout was clean and still at TOOLING afterwards.

## Not checked

- PostgreSQL, a deployed preview or the live sites. I did not test two truly
  simultaneous reward writes against a real database.
- The release governance suite, lint, the earlier games' browser tests, mobile
  Safari or Firefox, and screen readers.
- How the audio sounds. I am not a teacher, and I did not review the Chinese
  wording for quality.
- The gate's full `check` command on a real evidence commit, which does not exist
  yet. Its tests use synthetic records.
- GitHub state, including the live PR head and whether main has moved.
