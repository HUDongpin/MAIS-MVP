# A23 review: exact PR358 placeholder storage admission (pr358-v2)

- Role: A23, candidate-to-live promotion and integration
- Reviewer: `claude-code-subagent/a23_pr358`. This is an AI subagent, not a human. It did not write the change and did not contact the A11 reviewer or read its work.
- Decision: **approved for the exact PR358 required check**
- Meaning: suitable for this one required check only. It grants no deployment, preview, content or live authority.

## Commits and digests recomputed

| Item | Value |
| --- | --- |
| BASE | `0ec159c36b13c7dd65969b643cd260f8df5d1925` (remote `main` still pointed here) |
| SOURCE | `36e1f38936527694f2ca8a28aa0d39f45daef685`, tree `1349cff3e005eb2b22c3f5a6332135dc8da9bef3` |
| TOOLING | `a585c4203076c191b9e870b44d46b519932aba12` |
| BASE to SOURCE inventory | `7d011045897ebae6ca28f552b3f1b26d051060e8a0aa4ac23c879ac89d9de678` |
| SOURCE to TOOLING inventory | `d450256ed80dc344d9319fe1fd2f7a320c571981e6c4f3cab3b0104d96b2c360` |

Both digests are the same from the gate's own functions and from the older `inventory()` in the pr295-e2 script. The recorded source inventory equals the recomputed one.

## Findings

No blocking, high or medium finding.

**Low 1. The learner authority has no real PostgreSQL proof with this change.** Six of its seven test files skip without `MAIS_LEARNER_AUTHORITY_TEST_URL`, and I found no workflow that sets it. The `postgres-integration` check therefore does not cover it, and the gate document does not say so. My own in-memory check with the real functions found no problem (below). Whether production uses the authority is not known to me. Confirm that before a release.

**Low 2. One existing test fails, and no workflow or package script I searched runs it.** `lib/server/userStore/scopedLessonContext.test.ts:190` expects 0 gamification events and gets 6. It fails the same way at BASE and at `8bbf7de76`, so PR358 did not cause it. It is not in the gate's test list.

**Low 3. The rollback warning is right but could say more** (`docs/pr358-reviewed-code-gate.md`, Release order). Going back to PR357 is safe for stored data, but it also removes the features from PR347, PR359 and PR361, which are not live yet. After a rollback past PR357, moving forward to this version does correct the times of untouched placeholders. Its first read still uses the wrong times, and it does not recompute mastery already saved in the meantime.

**Info 1.** GitHub's deployment records do not show a change made directly at the hosting provider. Check there that no older version is running before release.

**Info 2.** `scripts/storage-admin-snapshot-merge.mjs:310` compares the stored row with an admin export. An export contains the full records, so it already differs from the compacted row at BASE (curriculum content is left out). This change adds another difference. The tool stops with an error and writes nothing.

**Info 3.** An untouched placeholder's own time is lost by design and becomes the account's creation time. Pages that count days with activity use this time (`studentActivityPersistence.ts:2960`, `parentFoundationPersistence.ts:312`), so a day can move to the join date.

## 1. Live data on PostgreSQL

The filter is applied at `lib/server/userStore.ts:7304` (full saves) and `:7551` (scoped lesson saves). I read these paths:

- **Projection table.** `syncPostgresProjectionTablesWith` and its removal of missing rows (`userStore.ts:6838-6876`) get the full in-memory records, not the compacted payload. A dropped record is not seen as removed.
- **Seeded accounts.** `omitUnstoredDemoSeedRecords` (`:7446`) is the one place that treats an unstored progress record as removed. It affects seeded accounts only, and the filter always stores theirs.
- **Revision and equality checks.** PostgreSQL compares the stored row with the same compacted value that was sent. The scoped save compacts both sides before comparing. An old full row fails that comparison once and uses the full route.
- **Direct SQL readers of `payload->'lesson_progress'`.** There are two. The gamification summary (`:14414`) uses only completed lessons. The lesson entry target (`:19337`) treats a missing record as not started.
- **Writers that patch the row directly** (notices, tutor journals, password tokens) change other keys.
- **Learner authority.** Its sealed state and comparisons use the full database. Its overlay restores each learner's own records after the row is read.
- **Account deletion and export** work on the full in-memory database.

Experiments with the real `normalize` and `compact` functions, 60 synthetic accounts and randomly changed records:

- Of 26,901 records, 5,226 were stored and all 26,901 came back. The only differences were 733 untouched placeholder times. No other field changed. A second save produced the same row.
- An account with an invalid creation time kept all 441 records. All four seeded accounts kept 441 each in the run that allows demo backfill. In the run with `VERCEL_ENV=production`, three of them had no records in my starting data, so that run says nothing about them.
- A scoped lesson start stored exactly one more record. A deleted account left none and did not affect others. An export still had 441 rows.
- Authority simulation: 58 student states, sealed with other placeholder times, were unchanged over three saves.
- Versions, with synthetic data: `8bbf7de76` read the small row, accepted it as complete and rebuilt all 26,901 records identically. Moving forward gave the original row again. The version before PR357 (`ebbda3d92`) gave 21,675 records a new time, as the document warns. Moving forward again gave the original row after one save.

Mixed PR357 and PR358 versions are therefore safe for content, but each switch can rewrite much of the projection table. That is a load cost, and the document states it.

## 2. Rewards from PR359 and PR361

They use `fishing_dex`, `adventure_relics`, `gamification_events` and `reward_point_ledger`. The filter touches none of them. Synthetic reward records passed through this version and through `8bbf7de76` without any difference, and the older version accepted the row as complete.

## 3. Release order

GitHub's `production` records show deployment 8992063665 of `8bbf7de76` as successful at 2026-12-31 19:50:54 UTC. It is the latest production deployment, and the release workflow run that made it succeeded. `8bbf7de76` is an ancestor of BASE. The separate `production-health` records name newer commits, but they come from health checks and are not releases.

## 4. Integration

- `d5b6267f7` restores exactly the tree from before the voided admission (`e9c186019`).
- The trees of `323bb505f` and `e9c186019` equal the automatic merges of their parents.
- The three storage and test files are the same as in the voided admission.
- Only five files differ from BASE. There is no dependency, lock file, migration, route or environment change. I found no credential or personal data in either diff.

## 5. The gate

After replacing the PR number, the checker and its test differ from the PR361 versions only in pinned commits, paths, test lists, names and wording. No rule was loosened. The workflow equals BASE's plus the expected insertion.

I ran the real `select` command in a disposable clone with the real TOOLING commit, the recorded checks and inventory, and reviews marked as synthetic:

- **Accepted:** the exact pull request event, and a `[BASE, evidence]` merge. The automatic merge tree equals the evidence tree.
- **Rejected:** wrong base, wrong PR, fork, plain push, another event type, squash, reversed parents, source altered before evidence, after evidence and inside the merge, the voided v1 records under v2, reused PR361 records, a rejected review, a deploy permission set to true, a later empty commit, an untracked file, and missing evidence. The PR361 selector also rejects this head.

## 6. Document claims

The commit history, file list, release record, test counts and required checks match what I found. Branch protection requires only `validate` and `promotion-shadow-gate`, so `postgres-integration` must be confirmed by hand, as the document says. I did not repeat the size and memory figures.

## 7. Commands and results

| Command | Result |
| --- | --- |
| `node --test scripts/promotion-reviewed-code-pr358.test.mjs` | 27 of 27 pass |
| The eight `STORAGE_TESTS` files with `node --import tsx --test` | 189 of 189 pass |
| Learner authority tests (seven files) | 8 pass, 6 skipped, 0 fail |
| `node scripts/release-package-gate.mjs --json` | valid, no errors, 45 checks |
| Scoped context, projection, deletion, demo backfill and related tests | 51 pass, 1 fail (Low 2), 2 skipped (they need PostgreSQL) |
| `tsc --noEmit` | no errors |

**PostgreSQL.** None was available locally, so I did not run real transactions, locks, triggers or timing. I read the GitHub log for the voided head `4cdb6d10c`, which has the same storage code on an older main: the PostgreSQL 16 lesson-save suite passed 15 of 15, including repeated saves and recreated placeholders. That supports the storage code but not this head.

On the final head, `postgres-integration` would cover lesson saves, projection rows with and without demo backfill, rollback of failed saves, Nova storage and practice attempts. It would not cover the learner authority, a real mix of versions, production's data, or production size and load. **It must pass on the evidence head before merging.**

## Not checked

- The gate's full `check` command. It needs a shorter folder path than the one I was allowed to use (`ENAMETOOLONG`). I ran its three test commands separately.
- The live site, its database and settings, and the hosting provider's own records.
- The production build, browser tests and the full `validate` check. `validate` on BASE itself was still running when I looked.
- The final evidence commit, which did not exist yet.
- The conclusions of the earlier `pr358-v1` reviews. I used those files only as input for a rejection test and did not read them.

The review checkout was clean at the end, and nothing was pushed or posted.
