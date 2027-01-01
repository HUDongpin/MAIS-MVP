# A11 review (QA and regression): PR358 placeholder storage, second admission

- Reviewer: an AI subagent, `claude-code-subagent/a11_pr358`. Not a human. I did not write this change and did not contact or read the other reviewer (A23). I did not read the `pr358-v1` reviews.
- Decision: **approved for the exact PR358 required check only.** This grants no deployment, preview, live or content authority.
- Blocking findings: none.

## Commits and digests I recomputed

| Item | Value | Result |
| --- | --- | --- |
| BASE | `0ec159c36b13c7dd65969b643cd260f8df5d1925` | also `main` on GitHub when I checked |
| SOURCE | `36e1f38936527694f2ca8a28aa0d39f45daef685` | tree matches the pinned tree |
| TOOLING | `a585c4203076c191b9e870b44d46b519932aba12` | its only parent is SOURCE |
| Source inventory digest | `7d011045897ebae6ca28f552b3f1b26d051060e8a0aa4ac23c879ac89d9de678` | equals the pinned value; 5 files |
| Tooling inventory digest | `d450256ed80dc344d9319fe1fd2f7a320c571981e6c4f3cab3b0104d96b2c360` | equals the recorded checks; 4 files |
| SHA-256 of `source-checks.json` | `0f466bcfe9ae01a539abd0085ef78a28f292cba386f0fc05f603151ead734cef` | |

- I used the gate's own `inventory` and `digest` functions. The recorded `source-inventory.json` has the same content.
- All nine pinned source commits have the stated parents, and they are all the commits in SOURCE that are not in BASE.
- `d5b6267f7` has the same tree as `e9c186019`, the commit before the voided admission. The revert is exact.
- `323bb505f` has the same tree (`d2fd66b0e238...`) as a fresh `git merge-tree` of its two parents.
- The filter file and both changed test files are byte-identical to those at `4cdb6d10c`.

## What I checked in the source

**The filter** (`lib/server/userStore/studentActivityPersistence.ts:1102`). It drops a record only if every stored value equals what the reader recreates, except the time. Each condition matches a rule in the reader at line 1053.

**Round trip.** With the real `normalize` and `compact` functions and the real 441 topics, I ran 60 randomized databases with demo backfill and 60 with `VERCEL_ENV=production`. Each had about 250 random edits: odd types, missing fields, unknown topics, changed owners and duplicates. It included accounts with an invalid or missing creation time and one with no profile. Every record came back. Only the time of an untouched record changed, and only to the account's creation time. A second compaction gave the same stored records, and the readiness check still accepted the row.

**Both call sites** (`lib/server/userStore.ts:7304` and `:7551`). Stored payloads and the scoped lesson comparison use the same filter. An old row that still has placeholders does not match, so its first lesson save takes the full route, as the log says. The full database, not the compacted one, goes to the projection tables.

**Readers of the raw payload.** Two SQL queries read `lesson_progress` from `app_state` without normalizing:
- Gamification summary (`userStore.ts:14414`). It uses only completed records, which are always stored.
- Fast lesson entry target (`userStore.ts:19337`). It treats a missing record as not started, the same result as for a placeholder.

The other fast readers use the projection table, which keeps every record.

**Use of the time.**
- Streaks and "last active" do not use lesson progress times. Recent activity skips untouched records.
- Progress and parent charts do count an untouched record's time as a study day. That day is now the account's creation day, as at registration. This rule is older than this change.
- Teacher mastery ignores attempts older than the record. In my test, four correct answers read 0 with a placeholder time later than the answers, and 97 after this change. That is an improvement.

**Student views.** Dashboard, progress, roadmap and lesson entry data were equal before and after a round trip, for a student with lessons and one without.

**Deleted account.** After the real deletion function, no progress came back for that account, and the other student kept 441 records.

**With PR359 and PR361.** I alternated reward claims and lesson saves four times, through JSON each time. All 4 lessons, 2 creatures, 2 treasures, and the 4 lesson and 2 fishing ledger entries were kept. The student had 4 stored progress records and 441 after reading. This was in memory, one save at a time.

## Tests against the change

- I removed each of the 17 filter conditions in turn. The new unit test failed every time. It also failed with the filter turned off.
- I removed each call to the filter in `userStore.ts`. The eight storage test files still passed both times. See finding 1.

## Tooling

- The checker and its test differ from the PR361 versions only in names, pinned commits, paths, the test list and its count, and the fixture files. I found no rule removed or loosened.
- The workflow equals `expectedWorkflow(BASE)`: one new selector branch, one new allowed mode and two new steps. No earlier step changed.
- I checked the document's claims about commits, paths, behaviour, test counts and the deployment. GitHub records `8bbf7de76` as the latest production deployment, successful on 2026-12-31 at 19:50 UTC.

## Findings

1. **Low. The required check does not cover the wiring.** `lib/server/userStore.ts:7304` and `:7551`. If either call were removed, the 189 gate tests would still pass. Only `scopedLessonPostgresIntegration.test.mjs`, which runs in `postgres-integration`, covers it. The likely effect is the old, larger row, not lost data. Confirm that `postgres-integration` passes on the evidence head before merging; the gate document asks for this too.
2. **Low. Record order can change for an unusual alias.** Recreated records go to the end of the list (`studentActivityPersistence.ts:1053`). If a student has a stored record for a retired topic with the slug of a live lesson, and the live placeholder came first, the next save of that lesson replaces the retired record. It leaves two records for the live topic. I reproduced this with made-up data. PostgreSQL would then probably reject the duplicate projection rows; I could not test that. All 441 current topics have different slugs, and I know of no code that creates such a record. BASE already has the same result when the retired record comes first. Not blocking.
3. **Information. An older test fails.** `lib/server/userStore/scopedLessonContext.test.ts:190` fails (9 pass, 1 fails) on TOOLING and in the same way on BASE. This change did not cause it, and the file is not in the gate's list.
4. **Information. Rollback limit.** An older version than PR357 would recreate placeholders with the current time. The log and the gate document say so.

## What I ran

| Command | Result |
| --- | --- |
| `node --test scripts/promotion-reviewed-code-pr358.test.mjs` | 27 pass, 0 fail |
| The eight `STORAGE_TESTS` with `node --import tsx --test` | 189 pass, 0 fail, 0 skipped |
| `node scripts/release-package-gate.mjs --json` | valid, no errors, 45 resolution checks |
| `npx --no-install tsc --noEmit --incremental false` | exit 0 |
| My own tests: round trip, views, rewards, deletion, alias, old row | all pass in the final version |
| Filter and wiring removal experiments | as above |

- The contract tests, package gate and type check ran in the review checkout. The storage tests and experiments ran in my own clone at TOOLING, with `node_modules` linked.
- One of my tests first failed because it reused a fixed record id. I corrected the test, not the product code.
- The review checkout was still at TOOLING and `git status --short` was empty at the end.

## What I did not check

- **No real PostgreSQL.** Not proven here: the SQL writes, the projection rows after repeated saves, locking, timeouts, triggers, concurrent saves, and the two raw SQL readers, which I only read. The PostgreSQL tests in this change did not run here.
- The size, memory and rollback measurements in the session log.
- The content of production's row, and whether any older version is still running.
- The learner authority mode beyond reading its code.
- The production build, browser tests, the live sites, and GitHub checks on the evidence head, which did not exist yet.
- Whether `main` requires `postgres-integration`. I relied on the document for that.
