# A23 review of PR353, lesson content batches

- Reviewer: `claude-code-subagent/a23_pr353`. I am an AI subagent, not a human reviewer. I did not write this change.
- Role: A23 (governance, data safety, evidence honesty and release risk).
- Result: **approved-for-exact-pr353-required-check**. I found no Critical or Important problem, and four Minor ones.
- This approval grants no merge, deployment, preview or live-content permission. The owner decides whether to merge.

## Versions and digests

| Item | Value |
|---|---|
| BASE | `cb85ea36887c1b69e8f8fa605a87e674ac9b6434` |
| SOURCE | `7c91a4d51fb3bff9e0d3df60276406d2f5143723` |
| TOOLING | `1860e8edd6fe685f7c52c8e45b13552c9d66567c` |
| Source inventory digest | `be2e18461ac77e0c815ce0c24195ef665b54d5168fd72b9c9e64518c683171fe` |
| Tooling inventory digest | `642871b88f5efba2a864d32ebb43f6d876ba8ae7976d222c8029112debc20baa` |
| Recorded checks, raw SHA-256 | `140afd0c25034c8cc2109f2dba57f6f1e600a5fcf246d5918bb2acee6644d65f` |

I computed both digests with the checker's own functions. The recorded checks file matches my runs: 27 contract tests, 108 storage tests, and a valid owner package gate with 45 resolution checks.

## Findings

### Critical

None.

### Important

None.

### Minor

**M1. "About 26 MB" is not the size that was sent.** `docs/pr353-reviewed-code-gate.md:4`, `coordination/session-logs/2026-12-31-A08-lesson-content-compare.md:9` and the pull request description say BASE sent about 26 MB. With this source, BASE sent about 22.3 MB of text on the normal route and about 23.6 MB on the fallback route. About 26.5 MB is the size of the questions after Postgres parses them into `jsonb`. The problem and the conclusion are unchanged.

**M2. The pull request description is out of date.** It says the PR depends on #351 "until it merges" and that its diff shows #351's files. #351 has merged as BASE. It also says there is no admission yet, which stops being true when this one is pushed. Update it before merging.

**M3. The fallback figures apply only to some fallback saves.** `lib/server/userStore.ts:9565-9567` runs the comparison only when the stored row changed in lesson-related fields alone. A fallback caused by changed account data skipped the comparison in both versions in my run, so this change does not help it. The log and description do not say so.

**M4. The time limit now applies to each batch.** The 5 second statement limit used to cover the whole comparison. It now covers each of 12 statements, so a slow database could hold the `app_state` lock longer before failing. Locally the time was about the same (see below). A slow network adds 11 more round trips.

## Data safety

**What a wrong "equal" would do**

| Caller | Effect |
|---|---|
| Normal lesson save (`userStore.ts:9431`) | The save skips rewriting the two content tables, so stale content in them stays until a later full save. The lesson progress and the main `app_state` row are still written and checked. |
| Fallback save (`userStore.ts:9567`) | The same: the unchanged-content flag skips the rewrite. |
| Learner-authority installation (`userStore.ts:5726`) and refresh (`userStore.ts:8313`) | The authority could be marked as verified while the two tables differ from it. |

**Can batching give a wrong "equal"?** Not through the application's own writers.

- Equal counts, unique expected IDs, the primary key on `id` and an exact match for each expected record prove that the tables hold exactly the expected content. The per-record rules are unchanged.
- Every caller first takes `SHARE ROW EXCLUSIVE` on `app_state` and a row lock on its one row. The only code that writes the two tables is `syncPostgresProjectionTablesWith`, and all three of its callers hold those locks.
- The table lock dates from August 2026 (`49c4a6f8b`), so releases since then block each other during a rolling deployment.
- I tested this. While SOURCE was between batches, a BASE full save waited and failed with a lock timeout (`55P03`). SOURCE then correctly answered "equal".
- SQL run by hand that ignores the locks can change a row after its batch was checked. I reproduced that wrong "equal". BASE has the same kind of gap after its single check. No application code does this, and the authority guard triggers reject it where the authority is installed.

**Rollback:** the change stores nothing new and alters no table, so the old release can run again without any data step.

**Errors and logs:** no log call was added. An error can carry a statement's text and parameters as before. Here the parameters are built-in curriculum content, not learner data.

## Evidence honesty

I ran the real `updateLessonProgress` on PostgreSQL 16 with my own synthetic row of 27.0 MB. Each save used a new server process.

Highest process memory, from `log_statement_stats` (MiB):

| Route | Version | After reading the row | End of comparison | End of save |
|---|---|---|---|---|
| Normal | BASE | 157 | 356 | 407 |
| Normal | SOURCE | 160 | 160 | 407 |
| Fallback | BASE | 156 | 522 | 522 |
| Fallback | SOURCE | 157 | 157 | 407 |

Saves under an address-space limit:

| Route | Limit | BASE | SOURCE |
|---|---|---|---|
| Normal | 480, 510 and 520 MB | `53200` in the comparison | `53200` in the `app_state` UPDATE |
| Normal | 540 to 660 MB | passes | passes |
| Fallback | 520 MB | `53200` in the comparison | `53200` in the `app_state` UPDATE |
| Fallback | 560, 600 and 640 MB | `53200` in the comparison | passes |
| Fallback | 680 and 720 MB | passes | passes |

- This supports the main claims: the comparison no longer raises the peak, the fallback route gains real headroom, the normal route keeps the same limit, and the UPDATE is now the peak.
- My absolute limits differ from the author's. For example, the author's fallback save passes at 520 MB and mine does not. The log says the figures depend on the make-up of the row.
- The log, the gate document and the description all say that production's route and memory limit are unknown and that this may not remove every `53200`. That is honest.
- Time until the normal route was ready to write: 1.2 to 1.3 seconds in both versions. In the integration test the new comparison took 0.45 to 0.50 seconds and the original full one 0.66 to 0.68 seconds.

## Governance

- Compared with the PR351 checker and test, only names, pinned commits, digests, file lists and counts changed. No rule was loosened. All permission flags are still false.
- `postgresLessonMutation.test.mjs` joined the storage tests, which raises the count from 96 to 108.
- The source graph, tree and four-file list match the pins. TOOLING is a direct child of SOURCE and changes exactly its four files.
- The workflow is byte-identical to the checker's expected additive edit of the BASE workflow.
- I found no credentials, personal data or production data in the changed files.
- The session log has the owner, target PR, creation date and expected closeout date that AGENTS.md and CLAUDE.md require.
- The document says plainly that the reviewers are AI subagents and that CI does not run the scoped integration test.

## What I ran

| Check | Result |
|---|---|
| PR353 contract tests | 27/27 |
| Six storage test files | 108/108 |
| `release-package-gate.mjs --json` | valid, 45 resolution checks |
| Type check | pass |
| Scoped lesson integration, PostgreSQL 16 | 13/13. I ran a temporary copy with only the port changed. |
| Nova integration, PostgreSQL 16 | 14/14 |
| Learner-authority schema integration, PostgreSQL 16 | 17/17 |
| Learner-authority installation, then one full save, with real content | both completed and were marked verified |
| Memory, limit and lock tests above | as reported |

## What I did not check

- The complete gate `check`, because the evidence commit does not exist yet.
- Production: its route, memory limit, network delay, data and settings.
- A real rolling deployment or rollback. I tested one BASE writer against SOURCE and read the rest in the code.
- Memory with the learner authority installed, or a lesson completion at the 27 MB size. My measured saves were progress updates.
- Releases older than the August 2026 table lock.
- The production build and browser tests. The GitHub `validate` check for the earlier pushed commit was still running when I looked.
