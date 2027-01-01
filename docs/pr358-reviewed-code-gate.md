# Exact PR358 placeholder storage admission

PR358 stops storing untouched lesson progress placeholders in the `app_state`
row. The inherited PR347 selector admits only its own finite commit sequence, so
it rejects every later pull request. This admission uses the same rules as the
earlier ones and precedes the PR347 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `40aafadc328dbcb89e20a6a8e3966a8fdda24d28` (the PR347 merge).
- `4de9454a0` and `fc126069a` are the first version of the change, made on
  `8bbf7de76` (the PR357 merge), an ancestor of BASE.
- `64b0b11b8` also keeps two kinds of malformed record that the first version
  dropped: one whose checklist is an array, and one where an unknown field stands
  in for `updated_at`. An automated review of `fc126069a` pointed them out.
- SOURCE `e9c18601901b23e6061f15f67f9da8c76f63af8e` merges BASE without conflicts.

SOURCE differs from BASE in five files:

- `lib/server/userStore/studentActivityPersistence.ts`: the filter that leaves
  out untouched placeholders.
- `lib/server/userStore.ts`: applies it to the payload written to PostgreSQL.
- Two test files cover the behaviour, one of them on real PostgreSQL.
- One session log records the measurements and their limits.

There is no migration and no change to a table, dependency, environment setting,
timeout or deployment file.

## Data effects

- Only a record that the app recreates when it reads the row is left out, and
  only for an account with a profile and a valid creation time. Any other record
  is stored. So is every record of a seeded example account, because a deployment
  without demo backfill treats their missing records as removed.
- The time of an existing placeholder is not kept. It becomes the account's
  creation time. It records no activity.
- `projection_lesson_progress` still has one record per topic.
- SQLite storage still keeps every record.

## Release order

- PR357 must be live first, and no older version may still be running when this
  one goes live. The PR357 release succeeded on 2026-12-31.
- Do not roll back past PR357. An older version recreates the placeholders with
  the current time, which makes teacher mastery too low, and PR357 does not repair
  times that are already stored.

## Known limits

- The make-up of production's row is not confirmed. All checks used synthetic
  accounts on a local PostgreSQL 16.
- The size and memory figures in the session log were measured on the first
  version and not repeated.
- A lesson save still sends every progress record to the projection table and
  still takes seconds, so a concurrent save can still reach the 1000 ms
  `lock_timeout`. Each switch between versions can rewrite almost the whole
  projection table once.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr358-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR358 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 175 storage tests in seven test files, and the native owner
package gate. The GitHub `validate` check remains responsible for release
governance, type checking, regressions and the production build. `main` does not
require `postgres-integration`, `teacher-parent-e2e` or `visualization-browser`,
so confirm that they pass on the evidence head.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR358 merges, the next pull request needs its
own admission, as before.
