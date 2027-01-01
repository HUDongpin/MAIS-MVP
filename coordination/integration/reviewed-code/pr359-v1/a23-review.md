# A23 review of PR359: practice games rebuild and its exact admission gate

Reviewer: an AI subagent, `claude-code-subagent/a23_pr359`. Not a human. I did not write this change, and I did not see the A11 reviewer's work.

**Decision: approved for the exact PR359 required check only.** No blocking finding. This grants no deployment or live authority, and the owner still decides whether to merge.

The main gap: nothing here was run against PostgreSQL, which is what production uses. I read those paths but could not execute them (no local PostgreSQL, and Docker was not running).

## Commits and digests recomputed

| Item | Value |
| --- | --- |
| BASE | `40aafadc328dbcb89e20a6a8e3966a8fdda24d28` |
| SOURCE | `53ae9a9ad6a5d8264ee3676f27ce90545c54516f`, tree `e75f080793f87322283f441b680a3afa3c477d0b` |
| TOOLING | `370aab2f219471a3ac32f860dbbd6693ff9dde3e`, tree `29d87c403a23950ce6fbe15618030d7b3ce400b3`, only parent SOURCE |
| Source inventory digest | `705c5a2ca821c76950831b1d559b527c4a63551c3cd74ca3ed3fd989a6df4fa9` |
| Tooling inventory digest | `f88113d76a6822415030624dbade80c9258fb05f0080b564bd07430695d3ee5a` |
| source-checks.json SHA-256 | `8c22d2c0e84169acbc4138e8587396ca7dbb0787affb63f783e63be5a5930fd5` |

Both inventory digests came out the same from the gate's exported functions and from the older pr295-e2 `inventory()`. The recorded source inventory matches.

## Findings

No critical, high or medium findings.

Low, none blocking:

1. `lib/server/userStore/practiceGameRewardsPersistence.ts:110` with `components/games/FishingMasterGame.tsx:158` and `components/games/AdventureIslandGame.tsx:168`: every winning move is posted, including replays that can pay nothing, and every post rewrites the whole stored state. On PostgreSQL those writes queue behind one lock with a 1-second lock timeout. A busy class could see failed saves. The client keeps the move and tries again, so nothing is lost. Dolphin Leap already saves the same way.
2. `components/games/kit/rewardQueue.ts:53`: a failed save is retried every 8 seconds with no back-off, spread or limit while the page is open. During an outage this adds load.
3. `components/games/kit/useRewards.ts:31`: two tabs of the same game overwrite each other's waiting list. I reproduced this while saves were failing: after a win in each tab, only the second tab's win was stored. The first stays in that tab's memory. If that tab closes first, the child must win that round again to collect it. Nothing is paid twice.
4. `components/games/kit/useRewards.ts:36`: every refusal below 500, including 404 and 422, tells the child to sign in again, which can be the wrong advice.
5. `lib/server/userStore/gamificationSeedRecords.ts:182` (unchanged code): on reload, the event for the new treasure reward is relabelled "Cleared the grade-level Adventure Island". The amount and key do not change. The badge description has the same old wording.

Informational:

6. A signed-in student can send the winning moves without playing. The most this yields is 63 points and 63 XP per account, once. The gate document says so.
7. The remote-tracking ref for the PR branch was still at `f378e392f` when I looked, so SOURCE and TOOLING did not appear to be pushed. I made no live query. The final head must be the evidence commit on top of TOOLING, with main still at BASE.

## Security and data safety of the rewards

I called the real GET and POST route handlers with real session tokens against a throwaway SQLite database:

- No cookie: 401. No expected child named, or a different child named: 409. A teacher: 403. Broken JSON: 400.
- 19 kinds of malformed or losing input (wrong types, numbers as strings, arrays for numbers, negative, fractional and huge rounds, `__proto__`, unknown games, 21 moves, one losing move among winners): all 422.
- 12 parallel requests, each with all seven nets twice: one paid 28, the other 11 paid 0.
- 14 parallel treasure requests, each treasure twice: 35 paid once, and one badge.
- The ledger and the events each held eight records totalling 63, with eight different source keys. A second child's account was unaffected.
- The account export included the events, ledger, fish album and treasures. After account deletion, the child's ID no longer appeared anywhere in the stored state.

From reading the code:

- The server works out each reward from the move. The client never sends an amount.
- A reward that does not fit in the daily limit is neither recorded nor reduced. It can be claimed in full on a later day. The author's test covers this and passes.
- New keys (`...:net:<creature>`, `...:map:all-treasures`) do not match the earlier games' `topic:16-hex fingerprint` keys. Treasures carry an `adventure-map:` prefix on the shared relic shelf. Creatures caught in the earlier game stay, show as already collected, and still pay once in the new game.
- PostgreSQL: the new code uses the same `mutateDatabase` transaction as Dolphin Leap and the earlier games. The state is locked before it is read, so requests are serialized, and the payment and the collection commit or roll back together. Events and ledger rows use existing fields and reason values. The ledger's `source_key` is unique and contains the student ID. The fish album and relics stay in the shared state document. I found no table or check constraint that would reject the new records.
- Rollback: the previous release already accepts every record type and field written here, and the normalization code is unchanged. Rewards already earned would remain.

## Integration

- SOURCE has exactly the tree that `git merge-tree` produces from its two parents.
- All 17 files changed on main between `8bbf7de76` and BASE are byte-identical in SOURCE. The list of files this PR changes is the same before and after the merge.
- 51 files differ from BASE: 28 new, 16 changed, 7 deleted. I found no dependency, lock file, migration, environment or file-mode change.
- No code imports the deleted files. The type check and the import-target check both pass.
- Practice page: a strong round is still remembered in the same storage key and in memory, and the island star code still reads it. Only the game unlock logic is gone.
- A pattern search of the added lines found no credentials. The only password is a made-up one for browser-test accounts at `example.test`. I found no personal data.
- Sounds and music are generated in the browser. The code says the two added tunes come from the owner's prototypes. I cannot confirm where they came from.

## Gate

- After accounting for names, the checker differs from PR347's only in pins, paths, the test list and count, labels and workflow anchors. The test file differs only in matching ways, plus two added assertions. I found no loosened rule.
- The workflow equals BASE plus the expected insertion. All permission flags are false.
- I ran the real `select` command in a disposable clone with the real TOOLING commit, the recorded checks and inventory, and clearly labelled synthetic reviews:

| Case | Result |
| --- | --- |
| Valid PR event | accepted |
| Valid `[BASE, evidence]` merge | accepted |
| Wrong base commit, wrong base branch, wrong PR number, head from a fork | refused, `PR359_EVENT_PR` |
| Wrong previous main commit | refused, `PR359_EVENT_PUSH` |
| Squash | refused, `PR359_EVIDENCE_PARENT` |
| Reversed parents, or a later commit on main | refused, `PR359_EVENT_MERGE` |
| Later commit on the PR | refused, `PR359_EVENT_PR` |
| Altered source, committed on the PR or inside the merge | refused, `PR359_EVIDENCE_TREE` |
| Altered source, uncommitted | refused, `PR359_DIRTY` |
| TOOLING without evidence records | refused, `PR359_BLOB` |
| Real `pr347-v2` records copied to `pr359-v1` | refused, `PR359_SCOPE` |
| A23 result "rejected", or a pr347 reviewer identity | refused, `PR359_REVIEW` |

My first run of this table failed for every case because my clone lacked the checker's imported scripts. I added `scripts/` to the clone and ran it again. The table shows the second run.

## Gate document

I checked the commits, file counts, test counts, reward amounts, known limits and acceptance rules in `docs/pr359-reviewed-code-gate.md` and found them accurate. I could not confirm three statements: that the browser tests passed 7 of 7 on `f378e392f` (the file does hold seven tests), that the older browser tests now fail, and that nobody has listened to the audio, checked the Chinese or played the games.

## Checks run

- `node --test scripts/promotion-reviewed-code-pr359.test.mjs`: 27 passed, 0 failed.
- The seven GAME_TESTS files: 79 passed, 0 failed.
- `userStoreGamificationGamePersistence`, `gamification` and `userStoreGamificationSeedRecords` tests: 47 passed, 0 failed.
- Account deletion, learner authority state, student activity, practice attempt and earlier game component tests: 65 passed, 0 failed, 1 skipped. The skipped one needs a real PostgreSQL.
- Practice page, practice component, source regression and gamification store tests: 220 passed, 0 failed.
- `node scripts/release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.
- `tsc --noEmit`: no errors. `npm run check:imports`: all resolved.
- The checkout was clean after these runs.

## Not checked

- PostgreSQL by execution: real concurrency, lock timeouts, learner authority mode and rollback were only read.
- The gate's full `check` command, a production build, a running server, a real browser, or the live sites.
- The Simplified Chinese audit and the remaining CI suites.
- Playing the games, accessibility, sound and the quality of the Chinese text.
- The rules of the three unlinked games, beyond their automated tests.
- GitHub state, including current main, the PR head and CI results.
- Who wrote the reviews. Reviewer identities are plain text, not signatures.
