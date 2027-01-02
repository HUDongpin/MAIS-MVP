# Exact PR379 lesson save isolation admission

PR379 stops a lesson save from blocking other students' saves. The inherited PR373
selector admits only its own finite commit sequence, so it rejects every later pull
request. This admission uses the same rules as the earlier ones and precedes the
PR373 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `f32b07c22ddec75e0e826805df172beb2a50696c` (the PR373 merge).
- `ce2bd48d8` makes the change, `52ebe4ccf` corrects the group retry, `8e8209857` adds
  tests, `f4ef1a5b0` isolates
  refused data, `92f855b88` repairs first, and `ad61af105` and `092aed658` update the session log. They were made on
  `2cfe45b86` (the PR375 merge), an ancestor of BASE.
- SOURCE `700be7ac900fdc16a04b50b0198943e05f9cdb76` merges BASE without conflicts.

SOURCE differs from BASE in eight files:

- `lib/server/userStore.ts`: the account lesson save, its queue and the content check.
- `lib/server/studentActivityPostgres.ts`: optional limits to named accounts.
- Three test files for lesson saves and student activity.
- Two load script files: a stricter database address check and its test.
- One session log.

No table, migration, dependency or environment setting changes.

## Data effects

- A lesson save writes the shared row, and only the live activity and projection rows
  of the accounts that save. It no longer refreshes the stored copies of other
  accounts' attempts, mistakes and events. The next full write does.
- It holds the shared activity lock instead of the exclusive one. The nine-table lock
  and the revision check stay.
- At most 30 waiting saves of one process commit or roll back together. One bad save
  is isolated, and the others run again without it. Two earlier
  versions were rejected: `983de35fa` did not isolate data that PostgreSQL refuses, and
  `c9991c9af` sent a whole class to the complete path after one setting change. Nothing
  from those rounds is evidence here.
- If its conditions are not proved, one save takes the complete path at once, before
  any callback, and the others try again after it.
- It leaves the stored copies of tutor messages and usage alone. Readers merge the
  journals, and the next full write updates the copies.

## Known limits

- This required check runs no PostgreSQL. The real tests run in the GitHub
  `postgres-integration` check, which `main` does not require. Confirm that it passes
  on the evidence head before merging.
- Load was measured on one Mac with synthetic accounts. Production save times and the
  number of app copies are unknown. When 30 or 60 students save a lesson at once, the
  slowest 5% of lesson saves took 2.3 to 3.2 seconds.
- After a sign-up, a settings change or a release that changes curriculum content, a
  lesson save takes the complete path and can block answers meanwhile. With several app
  copies this can happen more than once. The server log names the reason.
- With the learner authority installed, lesson saves keep the old path. The owner
  reports that this setting is missing in production.
- That every page reading the stored copies also reads the live rows was checked by
  reading the queries. There is no test for each page.

## Release and rollback

The stored data keeps the same shape, so the previous version can run again. During a
release, old and new versions may run together. The old one still takes the exclusive
lock, so answers, events and its own lesson saves can time out while both run.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr379-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR379 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed. GitHub does
not rerun a green PR check when main moves, so confirm the base before merging.

The required check verifies complete materialization before and after running the
contract tests, the 211 storage, reward and load script tests in ten test files, and
the native owner package gate. The GitHub `validate` check remains
required and covers release governance, type checking, regressions and the
production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR379 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR379 voids this one.
