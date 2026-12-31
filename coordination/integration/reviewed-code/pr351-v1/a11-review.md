# A11 review of PR351, app_state single payload

Reviewer: `claude-code-subagent/a11_pr351`. I am an AI subagent, not a human. I did not write this change.

**Result: approved-for-exact-pr351-required-check.** I found no Critical or Important problem and two Minor ones. This is not permission to merge or deploy.

This is my second review. The first approved the earlier SOURCE `8f99e9274` with tooling `a6f8ef4a7` and no longer applies. Results reused from it are marked "first review"; everything else is new.

## Versions and digests

- BASE `1572a2b7013c92fddaf4c5b652379a4e893f882d`, which was the head of `main` on GitHub when I checked
- SOURCE `2e9ca66c8971f52743eb8437a2ce7b4a72e5bb96`, tree `72d7d60cb236d0318beffc4fdf5854b4e07a1bc1`
- TOOLING `aa75c0b5e08c3a7b438b2333ba57a86baf31b836`
- Source inventory digest `597b77466c7cfa2f91568b17fa23d38005d9da09ec83728b590e4762c9410693` (computed by me; equals the pinned value)
- Tooling inventory digest `b96b153fdfe2e98dc1fc8b39a7b686fb0750bdcfe6dca9f0bc6b31ce79739391` (computed by me)
- Recorded checks file SHA-256 `18daa7767376d824c37480aeb06e20566412d30689a68c17fb254488e758620a`; every number in it matches my new run

## Findings

### Critical

None.

### Important

None.

### Minor

1. **No repository test has a real trigger that rewrites only the payload.** The `rewrite-returning` fault (`lib/server/userStore.ts:8738`) changes the tenant and revision, so it would be caught without the payload comparison. The comparison did return false for a payload-rewriting trigger in my own SQL probe (first review).
2. **`lessonPatch` is now only a yes/no flag.** Its contents are no longer written (`lib/server/userStore.ts:8795`, `8879`), but the parameter still looks like data. The test at `lib/server/studentActivityPostgresIntegration.test.mjs:698` still expects a mismatched patch to be rejected. That file is already broken and CI does not run it.

My other three earlier findings are resolved: the wrong failure record, the two breakages that no test caught, and the overly broad `ctid` comment.

## What changed since the first review

- **Save code.** With comment lines removed, `writePostgresDatabaseWith` is identical in `04caa499f`, the first SOURCE and the new SOURCE. The only change in `userStore.ts` is one comment, which is now accurate.
- **History.** The revert restores the first SOURCE tree exactly. Merging the parents of `45f10c66d` again gives the same tree, so the merge added nothing of its own.
- **Main.** PR350 changed no file under `lib/` and no dependency file.
- **Tests.** The two new assertions in `scripts/postgres-schema-fast-path.test.mjs` catch the two breakages that survived before.

## Correctness

Because the save code is unchanged, this reasoning and these SQL probes come from the first review:

- The identity, revision and complete payload checks are kept.
- On PostgreSQL 16, every later UPDATE changed the `ctid`, a rolled-back savepoint restored it, and it never returned to its first value in thousands of updates in one transaction.
- An AFTER trigger that updated the row again changed the `ctid`. A BEFORE trigger that updated the same row caused a PostgreSQL error.
- Only TRUNCATE plus a new insert in the same transaction brought back the same `ctid`. I found no such code in this save path.
- Removing the `lessonPatch` merge is safe: both callers that pass a patch build the full value from the whole row, read under lock in the same transaction.
- `JSON.stringify` stored the same data as `sql.json` for a sample with undefined values, dates, unusual numbers and non-English text.
- The final check no longer reads the stored payload from disk again. It proves that no newer row version exists.
- On a synthetic payload (22.5 MB as text) in a simple table, peak database process memory fell from about 1,000 MB to 365 MB.

## Do the tests test the behaviour?

I repeated all 12 deliberate breakages at the new TOOLING, one at a time. The five storage test files now catch all 12. Most of these tests check source text, so the PostgreSQL tests matter:

- **New:** when the code stored the old payload instead of the new one, the scoped lesson suite failed on real PostgreSQL with the save's own readiness error.
- **First review:** with the final `ctid` check removed, the Nova suite failed because the `post-returning-drift` case was no longer rejected.

## Tooling

- Compared with PR350, the checker and its tests differ only in identifiers, commit pins, file lists, workflow anchors, test names and counts. I found no loosened rule.
- The pinned commit graph includes the first admission commit and its revert, and matches the real history.
- The workflow equals the checker's expected output exactly. It adds one selector branch, one allowed mode and two steps.

## Documents

I found no inaccurate statement in the gate document or session log.

- The scoped lesson correction is right. That suite passes with the PostgreSQL setting, and in the first review it failed 12 of 13 without it.
- The two suites still listed as failing have the same pass and fail list on SOURCE and with BASE's `userStore.ts`.
- GitHub shows the Resend webhook PostgreSQL job passing on `fd5885f26`, as the log says.
- `fd5885f26` was still the published branch head when I checked, which fits the statement that the first admission was never published.
- I did not see the first A23 report, so I cannot confirm what is attributed to it, including its memory figures.

## What I ran at the new TOOLING

| Check | Result |
| --- | --- |
| Contract tests | 27 of 27 passed |
| Five storage test files | 96 of 96 passed |
| Release package gate | valid, 45 owner resolution checks |
| Type check | passed |
| Nova integration, PostgreSQL 16 | 14 of 14 passed, including three fault modes |
| Scoped lesson integration, PostgreSQL 16 | 13 of 13 passed |
| Account data integration, SOURCE and BASE `userStore.ts` | 6 of 10 failed on each |
| Student activity integration, SOURCE and BASE `userStore.ts` | 26 of 29 failed on each |

I removed my container, and the clone is clean at TOOLING.

## Not checked

- The complete gate `check`, because the evidence commit does not exist yet.
- Production: its memory limit, its data, and whether this change ends the memory errors there.
- The session log's address-space limits, its measurements with learner-authority tables, and its practice-attempt and notice-outbox results.
- The learner-authority PostgreSQL suite, the production build and the full regression suite. I did not run the Resend webhook suite myself.
- PostgreSQL versions other than 16, a connection pooler, and saves competing for the lock at production size.
