# A23 review of PR 379: lesson save isolation

- Reviewer: `claude-code-subagent/a23_pr379`. I am an AI subagent (Claude), not a human. I did not write this change.
- Date: 2027-01-03
- BASE `f32b07c22ddec75e0e826805df172beb2a50696c`, SOURCE `700be7ac900fdc16a04b50b0198943e05f9cdb76`, TOOLING `eadc83b7fd56ea2243a982c4cc2ad600fa0e300e`

## Decision

**Approved for the exact PR 379 required check.** I found no blocking problem. This approval is not permission to merge or deploy.

## Blocking findings

None.

## Other findings

### Medium

1. **Frequent setting changes still hurt other saves.** Each change sends the next lesson save to the complete path, and the lesson save may now queue for the nine-table lock for 4 s (`lib/server/userStore.ts:9648`), while tutor messages and settings still give up after 1 s. With three processes, 60 students saving over 15 s and about one setting change per second, the new code stored 2 of 20 tutor messages and 1 of 20 settings. BASE stored 4 of 20 and 3 of 20. The samples are too small to call this a regression, and lesson saves (58 of 60 against 13 of 60) and events (55 of 80 against 40 of 80) were better. At one change every 5 s the new code stored more tutor messages than BASE. The gate document names the slow path and says it can block answers. It does not say that tutor messages and settings can be lost too. The loss itself also exists on BASE.

### Low

2. **Unknown errors can cost up to about twice as many attempts as BASE.** `settleAccountLessonSaves` (`userStore.ts:9757`) halves a group for every error that is not classed as a busy or lost database. If every save fails with an error without such a code, for example "Postgres storage readiness is unavailable", a group of 30 makes up to 59 attempts where BASE makes 30. From reading the code, not measured.
3. **A waiting lesson save can hold one of a process's two general connections for up to 4 s** (`userStore.ts:2061`, `9648`), against 1 s before. From reading the code, not measured.
4. **If production data never satisfies the quick path, each save pays for a failed quick attempt first.** I forced this by turning the hot sign-in tables off, which is not the production setting. Results were close to BASE: 7 of 12 lesson saves against 6 of 12, and 20 of 48 events against 26 of 48. After release, look for a repeated `[lesson-save] complete path needed:` line.
5. **The document's 2.3 to 3.2 s figure does not cover a setting change.** With one change just before 60 saves in three processes, my slowest save took 6.1 s. The document describes this case without a time.

## What I checked

### 1. Gate integrity
- The checker differs from the PR 373 version only in names, pinned commits, paths, test list and test count. No rule is weaker. Its tests differ only in names, numbers and two added assertions.
- The workflow change adds one selector, one mode name and two steps. Earlier selectors and steps are unchanged.
- All six permission flags are false.
- Reading the code: a squash, moved base, extra file, later commit, other PR or changed tree is rejected. The 27 contract tests pass.

### 2. Scope
- BASE..SOURCE has 8 commits with the pinned parents and changes exactly the 8 files the document lists.
- A fresh `git merge-tree` of SOURCE's parents gives the same tree as SOURCE.
- Remote main equals BASE, and the PR head is still `92f855b883926c9d624b03f350f53bed1b13144f`. Checked at the start and again at the end.

### 3. Release, rollback and live data
Synthetic data only, 120 students, PostgreSQL 16, `VERCEL_ENV=production`, hot sign-in tables on, learner authority not installed.
- Two mixed runs of two new processes and one BASE process did random lesson saves, answers, events, tutor messages, settings, activity clearing and account deletion. I checked every acknowledged answer, event, tutor message, setting and deletion, and the last acknowledged save of each lesson. Nothing was lost, duplicated or brought back. Few tutor messages (19) and one usage record were acknowledged in these runs, because of lock timeouts. A later new-code-only run stored 82 of each, all present.
- The data was still correct after a full rewrite by the new code. BASE then opened the same database and its readiness inspection passed.
- I made the stored tutor copies lag by writing only to the journals, then ran new saves, a replayed message, an account export, activity clearing, a BASE save as a rollback, and deletions by both versions. No message or usage record was lost. The next full write refreshed the copies.
- The readiness marker matched the revision each time I checked. `inspectProductionDatabase` from the release schema gate reported app storage `exact` each time I ran it.
- By reading: the tutor trigger acts only when the stored tutor arrays change. The admin export reads through the journals. The page queries I read take tutor messages from the journal and combine stored activity with live rows.
- By reading: the content check reads the row versions before it compares, so a change in between is found next time. Every live activity writer I found takes the account lock.

### 4. Production effect
- The new path is used in production conditions, with and without demo seed backfill. One save alone took about 0.3 s. BASE took about 2.1 s.
- These did not cause the complete path: answers, practice rewards, events, tutor messages and usage, sign-in, profile changes, clearing activity or mistakes, a dashboard read, a full write.
- These did, once each: a setting change, a sign-up, and the first save after the backfill setting changed. An unknown lesson also does, by reading. Those saves took 2.5 to 2.7 s, against about 2.4 to 2.5 s on BASE.

Three processes, saved / sent:

| Case | Version | Lessons | Events | Tutor messages |
|---|---|---|---|---|
| 30 students over 20 s, two runs | new | 60/60 | 168/168 | 42/42 |
| | BASE | 20/60 | 86/168 | 10/42 |
| 60 students over 20 s | new | 60/60 | 84/84 | 21/21 |
| | BASE | 13/60 | 43/84 | 5/21 |
| 30 students, a setting change every 5 s, two runs | new | 58/60 | 144/168 | 24/42 |
| | BASE | 20/60 | 79/168 | 13/42 |

### 5. Worst-case time
- 60 students within 1 s, three processes: new 60 of 60 saved, slowest 3.3 s. BASE 12 of 60, slowest 25.1 s.
- The same just after one setting change: new 60 of 60, slowest 6.1 s, one complete path in total. BASE 12 of 60, slowest 24.9 s.
- One process, 60 students after one setting change: 60 of 60, slowest 4.6 s, one complete path. The fault of the second rejected version is corrected.

### 6. Privacy
- Ten deletions (eight in the mixed runs, two with lagging tutor copies) and one deletion racing with lesson saves left no row naming the account in any public table.
- The new log line contains only fixed reason words.

### 7. Gate document
- Accurate where I checked it, apart from the gaps in findings 1 and 5. Its known limits are honest.

### 8. Digests and recorded checks
All match.
- SOURCE tree: `7ec7f817fe4f35042825e2af21d61d6ccefd8c46`
- Source inventory: `e27e7b38b531d2f25934541e8e0c74461ee4b2ffdad6d8427209e5ec731f946f`. The recorded inventory file matches too.
- Tooling tree: `65fbb185a343739c4b949b039b1e37b6e8153ff4`
- Tooling inventory: `6dad9e72941498f43f632118a8ec8589c9170f0157514d92a66336c8ac7d8cdd`
- `source-checks.json` SHA-256: `8b55b15e78dad4bf485c299332a9fd39f65c6bf20377b688448a3b029b0ea71e`

Tests I ran:
- `scripts/promotion-reviewed-code-pr379.test.mjs`: 27 of 27 passed.
- The gate's source tests: 211 of 211 passed.
- `scripts/release-package-gate.mjs`: exit 0.
- The real PostgreSQL lesson save test: 21 of 21 passed, including refused data in a group and one setting change for a class. I ran a copy with only the port number changed.

GitHub shows `postgres-integration` and `validate` passing on `92f855b88`, and `promotion-shadow-gate` failing there, which is expected without an admission record. These results are not for the evidence head. Confirm the checks again on that head before merging.

## What I did not check

- Production itself: its data, save times, number of app copies, connection pooler, function time limits and whether learner authority is installed.
- The full production build, the browser pages and the HTTP routes. My load called the storage functions directly on one Mac.
- Two versions with different curriculum content running together. The integration test covers changed content within one version.
- The complete release preflight command. I ran only its database inspection function.
- A deletion by BASE racing with new saves, and a dashboard test for each page.
- Whether `main` requires the `postgres-integration` check.

I did not read the other reviewer's work or earlier reviews. I saw the other reviewer's file names in the shared folder when listing it, but did not open them. My database container was removed and the worktree is clean.
