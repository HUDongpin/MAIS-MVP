# Exact PR357 progress placeholders admission

PR357 changes the time given to a lesson progress placeholder that is missing
from the stored state. The inherited PR356 selector admits only its own finite
commit sequence, so it rejects every later pull request. This admission uses the
same rules as the earlier ones and precedes the PR356 selector. It is not a
generic bypass.

## Exact source

- BASE is merged main `ebbda3d92` (the PR356 merge). The full id is pinned in the
  checker.
- `1dadc0985` and `8aa307c84` are the first version of the pull request, on
  `74b05aa82` (the PR354 merge), an ancestor of BASE. `c2e1fc301` merges BASE.
- `e48df2c26` is the first admission tooling. Both reviews rejected that source,
  so `00b907c58` reverts the tooling.
- `4ce35c3d1` fixes the seeded accounts in the first version. SOURCE `0a4ed0317`
  then takes out the half that stops storing placeholders.

SOURCE differs from BASE in five files:

- `lib/server/userStore/studentActivityPersistence.ts`: the normalization that
  adds missing placeholders uses the account's creation time instead of the
  current time. The demo student, and an account without a valid creation time,
  still get the current time.
- `lib/server/userStore.ts`: passes the creation times to it.
- Two test files cover the behaviour, one of them on real PostgreSQL.
- One session log records the measurements and their limits.

There is no migration and no change to a table, dependency, environment setting,
timeout or deployment file.

## Data effects

- No stored record is changed or dropped. All placeholders are still stored.
- A placeholder is missing when a topic is new in the catalogue, or when a
  version that does not store placeholders wrote the row. The first save then
  stores it with the account's creation time.

## Known limits

- This change does not reduce the size of the row or the memory a save uses. A
  later pull request does that. It must not go live before this one is live.
- A lesson save still sends every progress record to the projection table and
  still takes seconds, so a concurrent save can still reach the 1000 ms
  `lock_timeout`.
- The make-up of production's row is not confirmed. All checks used synthetic
  accounts on a local PostgreSQL 16.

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
