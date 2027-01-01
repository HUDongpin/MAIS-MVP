# PR358 A23 review: integration, data safety and gate integrity

Reviewer: `claude-code-subagent/a23_pr358`. I am an AI subagent, not a human. I did
not write this change, and I did not read the A11 reviewer's work.

## Decision

**Approved for the exact PR358 required check.** I found no blocking, high or
medium findings. This grants no deployment or other live authority. The owner
decides whether to merge.

## What I verified

| Item | Value |
| --- | --- |
| BASE | `40aafadc328dbcb89e20a6a8e3966a8fdda24d28` |
| SOURCE | `e9c18601901b23e6061f15f67f9da8c76f63af8e` |
| SOURCE tree | `2d717392c8a85108d163a8ab3a1751eb741b6ea0` |
| TOOLING | `d7bed5ec18ac8a053ab66407f3c9996fa6834e37` (only parent is SOURCE) |
| TOOLING tree | `b210b56592e11465fbbf82aebb500e5ef2c823ef` |
| Source inventory digest | `df4042b758c5d0c5f08ac6073450609f2ecc8208798e02c8c9f4339a67542283` |
| Tooling inventory digest | `e5aad3dbe8e55a001d9caeffb608952a3f33894a2545e8929231635510108416` |
| `source-checks.json` SHA-256 | `dd1baa598b8d7728591bf167aa929665d1488ff6b7840ab25a01a2c951e5b901` |

I recomputed both inventory digests with my own code and with the repository's
helper. They agree, and the recorded inventory file matches.

## Findings

No blocking, high or medium findings.

Low or informational, no change required:

1. **Low, known and documented.** Saves that overlap can fail with `55P03` (lock
   timeout). With one process per version saving in a loop for 20 seconds, each
   version had 7 successes and 7 timeouts. I found no partial data
   afterwards. This
   is not new in PR358. See `docs/pr358-reviewed-code-gate.md:56`.
2. **Low, documented.** The rollback limit is an instruction, not something the code
   enforces. Going back to the version before PR357 makes the tested teacher mastery
   read 0 instead of 97. See
   `docs/pr358-reviewed-code-gate.md:44`.
3. **Information, documented.** A placeholder's own time is lost. The projection
   table changes to the account's creation time on the second save, not the first.
   No learning activity is recorded in that field. I found no code path that
   resets a touched lesson progress record to an untouched one. See
   `lib/server/userStore/studentActivityPersistence.ts:1102` and
   `docs/pr358-reviewed-code-gate.md:35`.
4. **Information.** Two queries in `lib/server/userStore.ts` read `lesson_progress`
   directly from the stored row: lines 14402 (gamification summary) and 19321 (lesson
   entry target). By reading, a missing placeholder gives the
   same result in both. The first uses only completed records. The second treats a
   missing record as not started. I did not run these two queries.

## Data checks on real PostgreSQL 16

I used my own `postgres:16-alpine` container and synthetic data only: 30 test
students plus the seeded example accounts. BASE code built the row. Four students
had ten kinds of non-placeholder record each, including mastery 1, zero duration, a
checklist, a custom slug, an extra field and a retired topic. One student had an
invalid creation time.

After each step I compared every stored record and every projection row with the
state before the switch.

- **BASE, SOURCE, BASE, SOURCE**, with one and then two more saves at each stage.
  I ran it three ways: no `VERCEL_ENV`, `VERCEL_ENV=production`, and production with
  `MAIS_DEMO_SEED_BACKFILL=1`. In every step the table kept 17,203 rows with no row
  missing, changed, added or duplicated. No touched or seeded record was missing or
  changed in the stored row. SOURCE left out 12,753 untouched placeholders, and BASE
  put them back. The row went from 5.00 MB to 1.36 MB as text.
- **Both versions saving at once**, 20 seconds, without `VERCEL_ENV` and with
  production: no loss, change or duplicate.
- **Both versions completing lessons at once:** all 12 acknowledged completions were
  in both the row and the table, after a later save by each version.
- **Lesson saves alternating between versions**, eight saves: only the lessons that
  were used changed. The first save after a switch used the full route; a SOURCE save
  following a SOURCE save used the scoped route.
- **Placeholders with a later time:** unchanged in the table after the first SOURCE
  save. All 12,753 had the account's creation time after the second. Nothing else
  changed.

## Release order and rollback

The statements in the gate document and the session log are true and sufficient for
what I could test. I read teacher mastery with the app's own overlay function, for
four correct answers from the day before:

| Step | Mastery |
| --- | --- |
| SOURCE | 97 |
| Back to BASE, which includes PR357 | 97 |
| Forward to SOURCE | 97 |
| Back to `ebbda3d92`, before PR357 | 0 |
| Then BASE | 0, so PR357 does not repair stored times |
| Then SOURCE | 97 |

No touched or seeded record was lost even in the rollback before PR357.

## Gate integrity

- All four pinned source commits have the pinned parents. They are the only commits
  in SOURCE that are not in BASE. Redoing the merge gives exactly the SOURCE tree, so
  the merge adds nothing of its own.
- Compared with the PR357 checker, only ids, names, pinned values, comments, workflow
  anchors and the storage test count (174 to 175) differ. No rule is loosened.
- The workflow equals BASE plus exactly the expected insertion. All six permission
  flags are false.
- `node --test scripts/promotion-reviewed-code-pr358.test.mjs`: 27 of 27 passed.
- In a disposable clone, with reviews clearly marked synthetic, `select` accepted the
  valid PR event and the valid `[BASE, evidence]` merge. It refused a squash, reversed
  parents, a wrong base in the PR event, another PR number, a merge onto a wrong base,
  a wrong `before` commit, an altered source file in the evidence commit, a later
  source change, a merge with an altered tree, and a rejected review.
- I read the source diff and the new gate files and searched all added lines for
  credential patterns. I found no credentials or personal data. The only matches were
  a code variable and a `fixture@example.invalid` address.

## Not checked

- Production, its data, its running version or its settings. I could not confirm that
  PR357 is live; I confirmed only that it is in `main`.
- The optional learner-authority tables. My databases did not have them installed.
- The size and memory figures for 229 accounts in the session log.
- The full `check` command, and the 175 storage tests and owner package gate recorded
  in `source-checks.json`.
- Type check, component, release governance and lesson-save PostgreSQL suites, which
  are being run separately.
- GitHub's own event delivery and online checks.

I removed my container, clones and comparison output after the checks. I changed
nothing in the reviewed worktree.
