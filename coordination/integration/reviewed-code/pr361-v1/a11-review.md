# A11 review of PR361: practice games follow-up

Reviewer: an AI subagent, identity label `claude-code-subagent/a11_pr361`. Not a
human. I did not write this change, and I did not read the A23 review.

## Decision

Approved for the exact PR361 required check. I found no blocking problem. This
gives no deployment, preview, live content or merge authority.

## What was reviewed

| Item | Value | Result |
| --- | --- | --- |
| BASE | `eaf605ea6c4dba8eba0609a018750b18a7e28253` | pinned |
| SOURCE | `3a6fdb27806af9eea3f7ce6e877c9bd0c0e3372f`, tree `6a2f9fb8c0e4f2e9573ed9f0034fe35645ec336d` | matches |
| TOOLING | `11faa6ccf66e041656fd1931deda6009670493b9`, tree `a96e0c7eb982e503ce4c84b20846950e60219d47`, only parent SOURCE | matches |
| Source inventory, 10 files | `b5b0d62879d22629cf5b58e1cb54fc272e08e820874ed1c25e399d43ed132e7c` | recomputed, equals the pin and the recorded file |
| Tooling inventory, 4 files | `a83932b2544b011f7866fcaffbbf237ac20e79be4c87b9254361abbc6eedaa19` | recomputed, equals the recorded value |
| Raw SHA-256 of source-checks.json | `b04ceca0abc1e4b958c830e5c8807c64bb162e0ab173f62f71db17a9769b048f` | computed |

The digests were computed with the gate's own exported functions, not with a
second implementation. `git merge-tree` of the two parents of `17f6bc6c9` gives
its exact tree, `4639784b9cbcf5c2f423f93f6e9774e3c49da343`, without conflicts.
That is also the tree of `d33808a75`, so the merge changes no file of the branch.

## Findings

Blocking or high: none.

Low (all worth a follow-up):

1. When the device's storage is full, wins waiting in the first version's list are
   not sent, and the child is told nothing.
   `components/games/kit/rewardQueue.ts`, `moveOldList` inside `deviceShelf`:
   the move stops at the first win that cannot be copied, and `read()` returns only
   the new places, so the rest of the old list is never sent. This is a regression
   for that case. In Chrome, with two wins in the old list and storage filled, the
   new code showed "0 of 7" and no message; the PR359 code on the same steps paid
   both. In a simulated store with room for one win, the same win was sent on every
   try and the second was never reached. Nothing is deleted: after storage was
   freed and the page reloaded, both wins were paid. It needs full storage and a win
   left over from the first version, so I do not treat it as blocking. Sending the
   old list's wins even when they cannot be copied would fix it.
2. With storage blocked and the daily limit reached, the message is not true.
   The queue reports `safe: false` but `problem: "none"`, and
   `components/games/kit/RewardShelf.tsx:61` then shows "Come back another day and
   the XP will be added". The win is only in memory and goes when the page closes.
   The child can win the round again. I saw the state in a unit probe; the message
   follows from reading the code.
3. Two behaviours have no test. Both changes below left all 14 tests in
   `components/games/practiceGameRewards.test.ts` passing:
   - deleting the old list even when copying it failed, which would lose rewards;
   - giving the rewards panel the old rules again
     (`lib/server/userStore/gamificationRewardRedemptionPersistence.ts:750`). The
     test calls `studentRewardEarnRules()` but not the data the panel receives.
   The shipped code is right in both places.

Information:

4. If a queue test fails before it closes its queue, the 10-second retry keeps
   repeating and the test process does not end by itself. One of my broken versions
   ran until I stopped it. A failure would show as a timeout, not as a pass.
5. The badge now reads "Found every treasure on Adventure Island". A child who
   earned it under the earlier game did something else for it.

## Correctness

- Tour, badge and rewards panel: the English, Traditional and Simplified Chinese
  lines say the same thing and are true. 28 and 35 match what the server pays: 3
  points plus a bonus of 0 to 2 for each creature, and 35 once for all seven
  treasures. I read the panel on screen in all three languages, after claiming all
  seven treasures (35 XP, 35 points and the badge).
- I searched app, components, lib and data for "unlock" in three languages. No
  other reachable text says that a score unlocks these games. The old wording is
  still in `components/gamification/AdventureIslandGame.tsx` and `FishingGame.tsx`,
  which I found no page importing, and in the pinned rules that students no longer read.
- The reason for keeping the old rules holds: `lib/server/learnerAuthority.ts:282-285`
  fails when the published source differs. The badge text is not part of that
  content, so changing it is safe there.
- Rewards: two tabs, one tab paid while another wins, closing during a request, an
  old tab writing its list again, damaged storage, another child's wins and a win
  made while storage was blocked lost nothing and sent nothing that pays twice. The
  server pays by find, so a repeated move pays nothing.

## Do the tests fail without the fix?

- Browser: with the four `components/games/kit` files put back to BASE, the two-tab
  test failed in both browser projects, "1 of 7" instead of "2 of 7". It passes here.
- Unit: the old code lacks the new function, so the new tests cannot run on it. I
  broke the new code in 13 ways instead. 11 were caught; the other two are finding 3.

## The gate

- With the PR number normalized, the checker differs from the PR359 checker only in
  pins, the commit graph, paths, test list and count (75), labels and workflow
  anchors. No rule is loosened. Its test file differs only in matching values and
  two more assertions about earlier admissions.
- The workflow at TOOLING equals `expectedWorkflow(BASE workflow)` exactly: one
  selector branch, one allowed mode and two steps.
- In the admission document I confirmed the commit graph, nine changed files and one
  new, the 28 and 35 totals, the PostgreSQL reason, the three open PR359 findings,
  the count of eight browser tests, and that CI does not name that spec. I found no
  false statement. Finding 1 is missing from its known limits.

## What I ran

In the clean checkout at TOOLING:

- `node --test scripts/promotion-reviewed-code-pr361.test.mjs`: 27 passed.
- `node --import tsx --test` with the gate's `GAME_TESTS`: 75 passed.
- `node scripts/release-package-gate.mjs --json`: valid, no errors.
- `npx tsc --noEmit --incremental false`: no errors.

In a disposable clone with installed Chrome, through the repository's Playwright
configuration, on ports 3461 to 3463:

- `practice-games.spec.ts` at TOOLING: all 8 tests passed in the desktop project.
  My own first probe ran beside it. Playwright did not exit after the last test, so
  I stopped it; there is no final summary line for that run.
- The two-tab test and my probes with the BASE kit files: the two-tab test failed
  twice, as it should, and my 8 probe runs completed.
- My rewards panel probe in three languages: 3 passed.
- My queue probes and the 13 deliberate breakages described above.

I stopped every process I started and removed the clone. The logs, the
queue and panel probes and the breakage script are beside this report; the source of
the browser probe for finding 1 was not kept, only its log. The checkout's working tree was clean at
the end.

## What I did not check

- PostgreSQL, a deployed preview, the live sites, or GitHub's own run of the checks.
- Whether the first version's list exists on any real child's device.
- Safari, Firefox or a real phone. At TOOLING I ran no test in the mobile project.
- The tour and badge on screen; I read their text in the code.
- The document's statement about what the GitHub `validate` check covers, and its
  account of the author's own browser runs.
- The final evidence commit, which did not exist yet.
- The Chinese wording with a teacher or a native reader.
