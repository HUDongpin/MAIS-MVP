# A23 review of PR361: practice games fixes and their exact admission gate

Reviewer: an AI subagent, `claude-code-subagent/a23_pr361`. Not a human. I did not write this change, and I did not see or contact the A11 reviewer.

**Decision: approved for the exact PR361 required check only.** I found no blocking problem. This grants no deployment or live authority, and the owner still decides whether to merge.

Two gaps matter most. Nothing was run against PostgreSQL, so the learner authority part rests on reading the code and comparing values. The gate's full `check` command did not complete here either, because of a path-length limit on this Mac. I ran its parts separately.

## Commits and digests recomputed

| Item | Value |
| --- | --- |
| BASE | `eaf605ea6c4dba8eba0609a018750b18a7e28253` (also live `origin/main` when I queried it) |
| SOURCE | `3a6fdb27806af9eea3f7ce6e877c9bd0c0e3372f`, tree `6a2f9fb8c0e4f2e9573ed9f0034fe35645ec336d` |
| TOOLING | `11faa6ccf66e041656fd1931deda6009670493b9`, tree `a96e0c7eb982e503ce4c84b20846950e60219d47`, only parent SOURCE |
| Source inventory digest | `b5b0d62879d22629cf5b58e1cb54fc272e08e820874ed1c25e399d43ed132e7c` |
| Tooling inventory digest | `a83932b2544b011f7866fcaffbbf237ac20e79be4c87b9254361abbc6eedaa19` |
| source-checks.json SHA-256 | `b04ceca0abc1e4b958c830e5c8807c64bb162e0ab173f62f71db17a9769b048f` |

Both inventory digests came out the same from the gate's exported functions and from the older pr295-e2 `inventory()`. The recorded source inventory matches, and the recorded checks name the right commits and digest.

## Findings

No critical, high or medium findings.

Low, none blocking:

1. `components/games/kit/rewardQueue.ts:48-61`: if the device's storage is full, wins in the first version's list may not be sent. Moving a win writes its new copy before the old list is removed. When a write is refused, moving stops, and wins not yet copied are left out of what is sent. In my simulation with three old wins, room for no new entry sent none of them, and room for one or two new entries sent only those, again on every try. BASE would have sent all three. The old list stays on the device, so nothing is deleted and the wins go once space is free. Suggested fix: also return the old wins that could not be moved.
2. `components/games/kit/rewardQueue.ts:32`: rollback leaves waiting wins behind. BASE reads only the old list, so a win waiting under the new keys is not sent while BASE is live. It stays on the device and is sent after rolling forward, or the child can win the round again. Nothing is paid twice.
3. `components/games/kit/RewardShelf.tsx:61`: the daily-limit message ignores `safe`. If the device refused to store a win and today's limit was reached, the child still reads "Come back another day and the XP will be added". Closing the page loses that waiting win. Winning the round again recovers it, because the server has not paid for it.

For information:

- A stored move with extra fields is sent with those fields. The server works out the find from `round` and `move` and ignores the rest. BASE did the same.
- As in earlier gates, `select` alone accepts a change hidden with `skip-worktree` outside the pinned files. `check`, which the workflow runs next, rejected it with `REVIEWED_CODE_INDEX_FLAGS`.
- When I queried GitHub, the PR head was still `3d2d0df61`, so SOURCE and TOOLING had not been pushed. The final head must be inspected before merging.

## What I checked

### Live data

- `automaticRewardAuthorityRules()` returns the same value in BASE and TOOLING: 1,393 characters of JSON, SHA-256 `33cb7fb52f7ccab9e2abfe03e748eaa5e03c3e2b09a29abe1a8e079bd43d1497`. I ran both versions. The new test pins this hash.
- The reason given for keeping it is right. `lib/server/userStore.ts:5709-5714` puts these rules and `gamificationEconomy` in the content it binds. `exactPublishedContent` in `lib/server/learnerAuthority.ts` compares that with the published `source` and fails with `learner-authority-source-version-mismatch` on a difference. `refreshLearnerAuthority` does this during storage setup once something has been published, so changed text would stop storage from starting. This applies where the authority is installed or switched on.
- `gamificationEconomy` is also identical. In `data/gamification.ts` only one badge description changed; every other badge field is the same. Badge definitions are not part of the published content, and badges are worked out when read.
- `studentRewardEarnRules()` has one non-test use: `earnRules` in the student rewards response, which `StudentRewardsPanel.tsx` shows. Payment still looks rules up in the original list, and the practice games' payment code is not in the diff.
- The new text matches what is paid: the seven creatures pay 3, 3, 4, 4, 4, 5 and 5 (28 in total), and Adventure Island pays 35 once.

### Waiting rewards

- Keys contain the game, the child and the find. One child's wins were not visible to another, including with an id chosen to look like a key.
- Seven wins in the old list were all moved, sent once and cleared. A win held back by the daily limit stayed.
- Nine kinds of damaged data, in both old and new places, caused no error and sent nothing.
- A page closed during a save still cleared the paid win, and a closed page did not retry.
- With storage refused, a win was reported as unsafe and was still paid while the page stayed open.
- In the same two-tab story, BASE kept one of two wins. The new tests show both are kept.
- Double payment is prevented on the server, which pays once per find. That code is unchanged. The request still names the expected child, and the server refuses a mismatch.

### Integration

- `17f6bc6c9` has exactly the tree that git's automatic merge of its parents gives (`4639784b9cbcf5c2f423f93f6e9774e3c49da343`). The two later commits change only the session log.
- SOURCE changes 10 files: nine changed and one new. There is no dependency, lock file, migration, route or environment change, and every changed file has mode 100644.
- A pattern search of added lines found no credentials. The only match of note is a made-up test account at `example.test` in the browser test.

### The gate

- After replacing the PR number and slice name, the checker differs from the pr359 version only in comments, pinned commits, trees, digests, file lists, test list and count (75 instead of 79), workflow anchors and labels. No rule was removed or loosened. The tests differ only in matching values, plus two added assertions that the pr359 files are preserved.
- The workflow equals BASE's plus the expected insertion, byte for byte.
- I ran the real `select` command in a disposable clone with the real TOOLING commit, the recorded checks and inventory, and reviews clearly marked as synthetic. A valid PR event and a valid `[BASE, evidence]` merge were accepted.
- These were all rejected: wrong base commit or branch; PR 359, 360 and 362; a fork; another repository; a wrong head; `pull_request_target`; a direct push; wrong push details; squash; reversed parents; three parents; a moved base; a changed merge tree; a later commit, including an empty one; altered source, checker or workflow; rewritten source history; pr359 checks, inventory or the whole pr359 record set; either review rejected, under its old identity, dated in the future or claiming live authority; changed permissions; and a dirty or untracked file.

### The gate document

I checked the factual claims in `docs/pr361-reviewed-code-gate.md` against the code and history and found none wrong. I could not confirm its account of the earlier browser test run. The file does contain eight tests, and no workflow names it.

## What I ran

| Command | Result |
| --- | --- |
| `node --test scripts/promotion-reviewed-code-pr361.test.mjs` | 27 of 27 passed, at TOOLING and on the synthetic evidence commit |
| The six GAME_TESTS with `node --import tsx --test` | 75 of 75 passed, in both places |
| `lib/server/userStoreGamification*.test.ts`, `lib/server/learnerAuthority*.test.*`, `components/onboarding/*.test.ts` | 124 tests: 118 passed, 0 failed, 6 skipped (all learner authority) |
| `node scripts/release-package-gate.mjs --json` | valid, no errors, 45 resolution checks, in both places |
| `tsc --noEmit --incremental false` | no errors |
| My waiting-reward experiments | 12 of 12 finished; three of them show finding 1 |
| My `select` cases | 46 runs, all as expected |
| `assertMaterializedTree` on the review checkout | passed |

The review checkout was clean at the end (`git status --short` empty).

## What I did not check

- PostgreSQL. Neither `psql` nor `postgres` was found and Docker was not running. Six learner authority tests were skipped, so the published-copy comparison was read, not run.
- The gate's `check` command from start to finish. Some repository paths are 985 characters long, and in my scratch folder they pass the system limit, so it stopped with `ENAMETOOLONG`. I ran its tests, package gate, report parser and materialization check separately. Its final decision file was not produced.
- Any browser. I did not run `practice-games.spec.ts` or look at the screens.
- The production build, a preview or the live sites.
- The Chinese text as a teacher or native reader would.
- GitHub's own checks.
