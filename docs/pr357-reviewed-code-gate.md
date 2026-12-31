# Exact PR357 progress placeholders admission

PR357 stops storing untouched lesson progress placeholders in the application
state row. The inherited PR356 selector admits only its own finite commit
sequence, so it rejects every later pull request. This admission uses the same
rules as the earlier ones and precedes the PR356 selector. It is not a generic
bypass.

## Exact source

- BASE is merged main `ebbda3d92` (the PR356 merge). The full id is pinned in the
  checker.
- `1dadc0985` makes the change, on `74b05aa82` (the PR354 merge), an ancestor of
  BASE. `8aa307c84` records the pull request in the session log.
- SOURCE `c2e1fc301` merges BASE into the branch without conflicts.

SOURCE differs from BASE in five files:

- `lib/server/userStore/studentActivityPersistence.ts`: a new function leaves out
  lesson progress records that are exactly what the existing normalization
  recreates. A record is kept if any field differs, if it is repeated, if its
  topic is not a current topic, if its account has no student profile or no valid
  creation time, or if it belongs to the seeded demo student. Recreated
  placeholders now get the account's creation time instead of the current time.
- `lib/server/userStore.ts`: the stored Postgres payload uses that function.
- Two test files cover the exact round trip, every case that is kept, and the
  stored row and the projection table on real PostgreSQL.
- One session log records the measurements and their limits.

`projection_lesson_progress` still has every record, and SQLite storage is
unchanged. There is no migration and no change to a table, dependency,
environment setting, timeout or deployment file.

## Data effects

- The row shrinks on the first full save after release.
- The `updated_at` of an existing untouched placeholder is not kept. It becomes
  the account's creation time.
- An older version reads the small row and stores the placeholders again. The
  next save by this version removes them.

## Known limits

- The make-up of production's row is not confirmed.
- A lesson save still sends every progress record to the projection table and
  still takes seconds, so a concurrent save can still reach the 1000 ms
  `lock_timeout`.
- The memory figures come from a local PostgreSQL 16 with 229 synthetic accounts.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr357-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR357 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 174 storage tests in seven test files, and the native owner
package gate. The GitHub `validate` check remains responsible for release
governance, type checking, regressions and the production build. `main` does not
require `postgres-integration`, `teacher-parent-e2e` or `visualization-browser`,
so confirm that they pass on the evidence head.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR357 merges, the next pull request needs its
own admission, as before.
