# A11 review of PR 379 (QA and regression)

Reviewer: `claude-code-subagent/a11_pr379`. I am an AI subagent, not a human. I did not write this change, and I did not read another review of PR 379.

- BASE `f32b07c22ddec75e0e826805df172beb2a50696c`
- SOURCE `700be7ac900fdc16a04b50b0198943e05f9cdb76`
- TOOLING `eadc83b7fd56ea2243a982c4cc2ad600fa0e300e`

## Decision: approved for the exact PR 379 required check

I found no blocking problem. This is not permission to deploy.

## The two earlier rejections

1. **Refused data failing a whole group: corrected.** I made PostgreSQL refuse one of 10 waiting saves at commit, with a deferred constraint trigger. That save failed with its own error and the other 9 were stored, in two runs. The author's test covers refusal during a statement and text PostgreSQL cannot store; it passed here.
2. **A class taking the complete path one by one: corrected.** I changed one setting, then sent 70 saves at once and 30 more during the repair, twice, with 200 synthetic accounts:

| | Saves stored | Slowest of the 70 | Slowest of the 30 | Complete path |
|---|---|---|---|---|
| SOURCE | 100 of 100, both rounds | 5.5 s, 5.2 s | 5.0 s, 4.7 s | once per round |
| BASE | 100 of 100, both rounds | 165 s, 168 s | 235 s, 238 s | every save |

Other test work ran during part of the BASE run, so read its times as sizes only. With a setting changing every 1.5 s for 9 s, all 60 saves were stored on SOURCE, the last after 19 s, with six complete paths.

## Findings (none blocks)

### Medium

- **A broken database connection can leave saves waiting without an answer. BASE does the same.** I ended the database connection during a save. The `postgres` driver raised an uncaught `Cannot read properties of null (reading 'write')`. After repeated kills, later saves got `CONNECT_TIMEOUT` after 10 s, and some had no result after 25 s. This happened in both SOURCE runs and both BASE runs, so PR 379 did not cause it. It deserves its own fix.

### Low

- **A statement timeout (57014) rejects the whole group** (`postgresIsUnavailable`, `lib/server/userStore.ts`, about line 9640). In theory one student's very large save could do this to up to 29 others; on BASE it would fail only its own save. I could not cause it: with one student sending 4, 16, 40, 80 and 120 MB in a group of 10, the other valid saves were all stored. The group did get slow (15 s at 120 MB). The lesson route sets no size limit of its own. A limit on the checklist would close this.
- **Some connection errors are not recognised as "database unavailable"** (same function): `EAI_AGAIN`, `25P03` and TLS codes such as `ERR_SSL_...`. The group is then halved, at most 59 tries for 30 saves instead of BASE's 30. No data risk found.
- **Session log wording:** it says CI does not run `postgresLessonMutation.test.mjs`. The new required check does run it.

## What I checked

**Queue.** Every entry is settled by its turn, and nothing in the settling code throws after a commit. Failures in a callback or an account lock are tied to that save. Callbacks change only a copy that is dropped on rollback, so a retry has no lasting effect. A connection killed during commit rejected all 10 saves, stored none, and was not replayed; the next save worked. 35 saves by one student, one naming an unknown lesson, left the last state and one row. A revoked session returned nothing and did not affect the others. An account deleted while its saves waited left nothing behind in the stored row or in the six tables I checked.

**Data loss.** Two app processes ran a random mix for 75 s on 12 students: lesson saves, answers, events, tutor messages, full writes, and clearing of events and mistakes.

| | SOURCE | BASE |
|---|---|---|
| Lesson saves stored | 271 of 271 | 65 of 141 |
| Answers stored | 358 of 433 | 118 of 223 |
| Events stored | 277 of 320 | 87 of 160 |
| Tutor messages stored | 30 of 78 | 15 of 53 |

On SOURCE no acknowledged answer, event, completion or tutor message was missing. No cleared event came back. Each completed lesson had exactly one reward and one game event. Live and stored records matched, and a further full write changed no live row. The other writers still fail often under this mix, but not more often than on BASE, except that event clears and full writes are too few to compare closely.

**Stale copies.** With newer live rows than stored ones, another student's save changed nothing. The next full write changed only an empty `curriculum_region` to `HK`; BASE makes the same change. Cleared mistakes and events did not return.

**Readers.** I read every query on the attempt, mistake, learning event and visualization event projections, and the raw `app_state` reader for game summaries. All also read the live rows, and live rows win. The reward queries do too. I then compared results before and after a refresh, with 12 stored and 18 live attempts. These were identical: student dashboard, progress, game summary, mistakes, analytics, export, teacher dashboard, teacher analytics, parent overview and parent report.

**Tutor messages and usage.** Teacher and parent pages and the usage limit read the journals directly. Student, admin and export reads that load the whole database merge them. Account deletion removes journal rows. I found no reader of `projection_ai_tutor_messages`, and no reader that misses the journals.

**Locks.** Lesson saves, tutor writes and full writes take the nine-table lock before account locks. Answers and events take the shared activity lock, then the account lock, and never the nine-table lock afterwards. Accounts in a group are locked in sorted order. I found no new deadlock, and saw none (40P01) in the runs. The 4 s wait is below the 5 s statement limit and is set back to 1 s afterwards. A group uses one connection.

**Moved code.** The transaction body of `completeLessonProgressSave` is identical to BASE apart from indentation. Its helper now compares content before it looks up the lesson; the outcome is the same.

**Gate.** Compared with the PR 373 checker and tests, only names, commits, paths, test lists and counts differ. I found no weakened rule. The workflow edit adds one selector branch, one allowed mode and two steps.

## Recomputed digests

- SOURCE tree: `7ec7f817fe4f35042825e2af21d61d6ccefd8c46`, matches. Merging BASE into `92f855b88` again gives the same tree.
- Source inventory: `e27e7b38b531d2f25934541e8e0c74461ee4b2ffdad6d8427209e5ec731f946f`, matches the checker and the recorded file.
- Tooling inventory: `6dad9e72941498f43f632118a8ec8589c9170f0157514d92a66336c8ac7d8cdd`, matches the recorded checks.
- SHA-256 of `source-checks.json`: `8b55b15e78dad4bf485c299332a9fd39f65c6bf20377b688448a3b029b0ea71e`.

## Tests run

- PR 379 contract tests: 27 of 27 passed.
- The ten `SOURCE_TESTS` files: 211 of 211 passed. Owner package gate: valid, 45 checks.
- Real PostgreSQL 16 in my own container: lesson saves 21 of 21, account data 10 of 10, student activity 30 of 30.
- My own experiments, described above, in `/private/tmp/claude-501/s/668280948959/scratchpad/a11-379-work`.

The container is removed and the worktree is clean.

## Not checked

- Production: its database speed, number of app copies, connection pooler and settings.
- The author's load figures (p95 of 2.3 to 3.2 s), a browser, a production build, type checking and the GitHub `postgres-integration` check. Confirm that last one on the evidence head before merging.
- Old and new versions running together during a release. The gate document says saves can time out then.
- Saves with the learner authority installed, beyond reading the code.
- Password change, sign-up and teacher edits racing with lesson saves: I read the lock order but did not run them.
