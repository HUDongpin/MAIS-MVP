# A11 review of PR353, lesson content batches

Reviewer: `claude-code-subagent/a11_pr353`. I am an AI subagent, not a human reviewer. I did not write this change. The owner decides whether to merge.

## Result

`approved-for-exact-pr353-required-check`. I found no Critical or Important problem and four Minor points. This grants no live, deployment or content authority.

## Versions and digests

- BASE: `cb85ea36887c1b69e8f8fa605a87e674ac9b6434`
- SOURCE: `7c91a4d51fb3bff9e0d3df60276406d2f5143723`, tree `8d5d63a4425d594879bf2d6e4270449c07f2e2ac`
- TOOLING: `1860e8edd6fe685f7c52c8e45b13552c9d66567c`, a direct child of SOURCE
- Source inventory digest, computed by me and equal to the pinned value: `be2e18461ac77e0c815ce0c24195ef665b54d5168fd72b9c9e64518c683171fe`
- Tooling inventory digest, computed by me: `642871b88f5efba2a864d32ebb43f6d876ba8ae7976d222c8029112debc20baa`
- SHA-256 of the recorded checks file: `140afd0c25034c8cc2109f2dba57f6f1e600a5fcf246d5918bb2acee6644d65f`. Its commits, tooling digest and results match what I ran.

## Correctness

- **Same answer as before.** Equal row counts, unique expected ids, a primary key on `id`, and an exact match for every expected record together prove that both tables hold exactly the expected content. Splitting the records does not weaken this.
- **Special values.** The batch text is built directly, so `__proto__` and numeric-looking ids stay ordinary keys. Undefined fields are dropped from the record and compared as null in the columns, as before. An oversized record gets its own batch. Empty tables need only the count check.
- **Changes between batches.** The four call sites (`lib/server/userStore.ts:5726`, `:8313`, `:9431`, `:9567`) run in a transaction that already holds the storage locks. The only code that writes these two tables is `syncPostgresProjectionTablesWith`. Its callers take the same locks first, and that lock mode conflicts with itself. In my probe a second transaction asking for the `app_state` locks was refused after 1.0 s.
- **Fallback route.** The swap at `userStore.ts:9567` is safe. Any mismatch still selects the full writer, which repairs the tables.
- **Cache.** The batch list is reused only when both arrays are the same frozen built-in objects, which are created once per process. It cannot become stale.
- **Cost while locks are held.** 12 statements for 441 topics and 16,499 questions. The whole comparison took 465 to 562 ms and the slowest statement 67 ms, against a 5 s statement limit. With 20 ms added to each statement the total was 708 ms. In the integration suite the old fallback comparison took about 650 ms and the new one 420 to 481 ms. Other writers wait at most 1 s for the lock, so a slow network link would use part of that margin.
- **Memory.** Highest memory of a fresh database process: 521 MB with the old fallback comparison, 88 MB with the new one. These figures include shared memory. They support the direction of the author's claim, not its exact numbers.

## Findings

### Critical

None.

### Important

None.

### Minor

1. `lib/server/userStore/postgresLessonMutation.test.mjs:32` and `:123-160`: the unit tests use a fake database, so they do not notice a removed column comparison or a cache wrongly used for other content. The PostgreSQL suite catches both, but CI does not run it. The gate document says so.
2. `lib/server/studentActivityPostgresIntegration.test.mjs:177`: this opt-in suite still loads only the old comparison, which the fallback save no longer uses. It was already broken: 26 of 29 tests fail in the same way with the BASE and the SOURCE version of `userStore.ts`, because other functions are missing from its setup. Whoever repairs it must also add the new function.
3. `lib/server/userStore.ts:9156`: the limit counts characters, not bytes. The largest batch was 2,002,006 characters and 2,700,384 bytes. Text that is mostly Chinese could reach about three times the character count. That is still far below the old single statement.
4. `lib/server/userStore.ts:9177-9178`: the guarantee between batches depends on every writer taking the application locks. Someone editing these tables by hand with SQL during a save could be missed, whereas the old single statement saw one snapshot. No code in the repository does this.

## Tests against deliberate breakages

I made 12 breakages in a separate copy. Every one was caught by at least one suite.

| Breakage | Unit tests | PostgreSQL suite |
| --- | --- | --- |
| Drop the last batch | caught | caught |
| Drop the count check | caught | caught |
| Do not escape ids | caught | not run |
| Skip all questions | caught | not run |
| Ignore topic results | caught | caught |
| Ignore question results | caught | caught |
| Drop the duplicate check | caught | not run |
| Use the cache for any content | missed | caught |
| Do not compare `grade` | missed | caught |
| Turn batching off | caught | not run |
| Fallback uses the old comparison | caught | not run |
| Fallback skips the comparison | caught | caught |

## What I ran

- `scopedLessonPostgresIntegration` on PostgreSQL 16: 13 of 13 passed.
- Nova PostgreSQL integration on PostgreSQL 16: 14 of 14 passed. I stopped a first run because I had briefly swapped a source file during it. The result is from a complete second run on a new database with unchanged files.
- My own comparison of old and new on 150 random data sets and 150 altered ones: all 300 answers agreed. They included unusual ids, accents, emoji, missing and null fields, and records larger than a batch. For a NUL character and a broken Unicode character the old comparison raised an error, while the new one answered "no match" at the count check. Neither accepted the content.
- Contract tests: 27 of 27. The six storage test files: 108 of 108.
- Related local tests: 120 passed, 2 skipped because they need a database.
- `node scripts/release-package-gate.mjs --json`: valid, 45 owner resolution checks.
- `npm run type-check`: passed.

## Tooling

- Compared with PR351, the checker and its test change only names, pinned commits, paths and counts. The storage list gains one file, so the count rises from 96 to 108. No rule is loosened.
- The workflow in TOOLING equals the BASE workflow plus the checker's fixed insertions, byte for byte. Earlier steps are unchanged.
- The gate document matches the commits, files, counts and accepted events that I checked.

## What I did not check

- The complete gate `check`, because the evidence commit does not exist yet.
- GitHub's own runs, the production build, and any production system, data, memory limit or network delay.
- The author's exact memory figures and the 520 MB limit test.
- A full save with learner authority installed. I checked those two call sites by reading, and tested only the comparison they share.
- The new comparison's speed against the previous single-statement version of the same function on the normal route.
