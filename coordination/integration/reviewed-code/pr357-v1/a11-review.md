# A11 review of PR357, creation time for missing lesson placeholders

- Reviewer: `claude-code-subagent/a11_pr357`. I am an AI subagent, not a human reviewer. I did not write this change.
- Result: **approved for the exact PR357 required check**. I found no Critical or Important problem, and three Minor ones.
- This is not permission to deploy. The owner decides whether to merge.

## Versions and digests

I computed the digests myself.

- BASE `ebbda3d924da7ff371db0c8c36b8f79745dd54e7`
- SOURCE `0a4ed031750ac0ff771bf7692b73ba789a5088ac`
- TOOLING `b13d28b7f249e248b20a40a0ad630227725c2402`
- Source inventory digest: `8fbb4dc4ca1d8b8d079e99e6525632eeedf501015573107a8954a9edbd9cb7ca`
- Tooling inventory digest: `c61aaa66452ebb1088ee95b49bc42606fd45b0f0eed8dcd1729ff9f1bf67f7bd`
- Recorded checks, raw SHA-256: `6df38f56beab8d94fb4729b561224d212b77209a24231796ce2d09a71cc6ae05`. My own runs gave the same counts.

## Summary

When a lesson progress placeholder is missing, it now gets the account's creation time instead of the current time. Stored records are not changed or dropped. On a complete row, this version and BASE gave identical results. On a row with missing placeholders, this version kept the teacher mastery figures right, while BASE made them too low. The two problems that led to the earlier rejection do not occur in this version.

## Critical

None.

## Important

None.

## Minor

1. **The required check does not notice if the fix is disconnected.** If the line at `lib/server/userStore.ts:7788` is removed, or is given an empty list, all 174 storage tests still pass. The PostgreSQL lesson-save suite does fail, as the session log says. That suite runs in the `postgres-integration` job, which `main` does not require. The gate document already asks the owner to confirm that job, and that step matters here.
2. **One sentence is too broad for seeded example accounts.** `docs/pr357-reviewed-code-gate.md:36-38` says the first save stores a missing placeholder. With `VERCEL_ENV` set and demo backfill off, a seeded account's missing placeholder is not stored at all. I measured 0 of 441 for two such accounts. BASE does the same, so this is not a regression.
3. **A creation time is accepted if JavaScript can parse it.** `lib/server/userStore/studentActivityPersistence.ts:1084`. A time in the future, or one not in ISO format, is copied as it is. The readers of this field that I checked parse it as a date, so the format does no harm. A future time would make teacher analytics ignore practice on that topic. I found no code that writes such a creation time.

## Behaviour checks

I used PostgreSQL 16 with `VERCEL_ENV=production`. The row was built by BASE with 92 synthetic and example accounts, 40,572 progress records and 441 topics. Each comparison covered every stored and projected progress record and about 210 results from the real dashboard, progress, analytics, lesson, rewards, teacher and parent functions.

| Case | Result compared with BASE alone |
|---|---|
| Two saves by this version | No difference |
| Two saves by `4ce35c3d1` (the later half), then two by this version | No record missing. Only 5 dates differ, on placeholders I had given a later date on purpose. The other differences are the order of tied items in the action queue and recent activity |
| Two saves by `4ce35c3d1`, then two by BASE | 36,596 dates changed, and teacher mastery fell, for example from 4 to 0 and from 5 to 0. This confirms the reason for two releases |
| 15 placeholders of practised topics removed, then a BASE save | Mastery too low, for example 4 to 0 |
| The same 15 removed, then a save by this version | All records and dates restored. No average mastery changed |

Other cases:

- **Mixed versions:** saves alternating between `4ce35c3d1`, this version and BASE kept 441 projection rows for each account I checked. After one full save, lesson saves used the fast scoped route again.
- **Incomplete accounts:** an invalid, empty or null creation time, and a profile with no user in the stored row, all fall back to the current time without an error. The normalizer uses the users in the stored row, before the hot login tables are applied.
- **Demo backfill on:** the demo student still gets the current time. Another example account gets its creation time.
- **SQLite:** a registered student's removed placeholders came back identical to registration. On BASE they did not.
- **Readers of `updated_at`:** student and parent activity charts, teacher analytics, the teacher's student profile, and recent activity, which skips untouched records. For all of them the creation time is as good as or better than the current time.

## Tests

| Check | Result |
|---|---|
| Contract tests | 27/27 |
| Seven storage test files | 174/174 |
| Owner package gate | valid, 45 resolution checks |
| PostgreSQL lesson-save suite, settings as in CI | 14/14 |
| Type check | pass |
| Analytics, parent console, accommodations and PostgreSQL readiness suites | pass on SOURCE and on BASE |

I broke the code in eight ways in a copy and ran the storage tests:

- Five were caught.
- Two disconnect the creation times (Minor 1). I ran one of them, the removed line, against the PostgreSQL suite, and the new test there failed as it should.
- One removes the check that the creation time is text. Nothing caught it, and it makes no practical difference, because the date check still rejects missing and null values.

## Tooling

- Against the PR354 and PR356 checkers, only pinned ids, paths, names, test lists and counts differ, plus `baselineRuntimeBytesChanged: true`, which is correct here. No check is weaker.
- The workflow edit is exactly the additive result the checker expects. SOURCE leaves the workflow, scripts and docs folders as they are in BASE.
- The pinned commit parents and tree match the repository. The gate document describes the history accurately, including the rejected first version, the reverted tooling and the half that was taken out.

## Not tested

- The full `check` command, which cannot finish on macOS, and the GitHub jobs.
- Production, its data, and the real make-up of its row.
- The memory figures and the exact "0 against 97" example in the session log. I confirmed the same effect with other data, and 97 is what the mastery formula gives for four correct answers.
- The session log's results for source regressions, components, MVP and compliance, and for the three composition tests that it says also fail on `main`.
- A browser session, and saves running at the same time.
