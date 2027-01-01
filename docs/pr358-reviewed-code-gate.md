# Exact PR358 placeholder storage admission

PR358 stops storing untouched lesson progress placeholders in the `app_state`
row. The inherited PR361 selector admits only its own finite commit sequence, so
it rejects every later pull request. This admission uses the same rules as the
earlier ones and precedes the PR361 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `0ec159c36b13c7dd65969b643cd260f8df5d1925` (the PR361 merge).
- `4de9454a0`, `fc126069a` and `64b0b11b8` hold the change. They were made on
  `8bbf7de76` (the PR357 merge), an ancestor of BASE. `e9c186019` merges main as of
  PR347.
- `d7bed5ec1` and `4cdb6d10c` are an earlier admission of the same change, under
  `pr358-v1`, for main `40aafadc3`. Main moved to PR359 and PR361 before PR358
  merged, which voided it, and `d5b6267f7` reverts it. Its reviews are not evidence
  here. This admission uses `pr358-v2`.
- `323bb505f` merges BASE without conflicts. SOURCE
  `36e1f38936527694f2ca8a28aa0d39f45daef685` adds one line to the session log.

SOURCE differs from BASE in five files:

- `lib/server/userStore/studentActivityPersistence.ts`: the filter that leaves
  out untouched placeholders.
- `lib/server/userStore.ts`: applies it to the payload written to PostgreSQL.
- Two test files cover the behaviour, one of them on real PostgreSQL.
- One session log records the measurements and their limits.

There is no migration and no change to a table, dependency, environment setting,
timeout or deployment file. The filter and both test files are the same as in the
voided admission.

## Data effects

- Only a record that the app recreates when it reads the row is left out, and
  only for an account with a profile and a valid creation time. Any other record
  is stored. So is every record of a seeded example account, because a deployment
  without demo backfill treats their missing records as removed.
- The time of an existing placeholder is not kept. It becomes the account's
  creation time. It records no activity.
- `projection_lesson_progress` still has one record per topic.
- SQLite storage still keeps every record.
- The practice game rewards that PR359 and PR361 added live in other collections
  of the same row. The filter does not read or change them.

## Release order

- PR357 must be live first, and no older version may still be running when this
  one goes live. GitHub records the production deployment of `8bbf7de76` as
  successful on 2026-12-31 at 19:50 UTC, and it was the latest one when this was
  written.
- Do not roll back past PR357. An older version recreates the placeholders with
  the current time, which makes teacher mastery too low, and PR357 does not repair
  times that are already stored.

## Known limits

- No local PostgreSQL was available for this admission. The earlier one used a
  local PostgreSQL 16 with synthetic accounts, on main before PR359. Here the real
  PostgreSQL 16 suite runs only in the GitHub `postgres-integration` check.
- The make-up of production's row is not confirmed.
- The size and memory figures in the session log were measured on the first
  version and not repeated.
- A lesson save still sends every progress record to the projection table and
  still takes seconds, so a concurrent save can still reach the 1000 ms
  `lock_timeout`. Each switch between versions can rewrite almost the whole
  projection table once.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr358-v2`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR358 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 189 storage and reward tests in eight test files, and the
native owner package gate. The GitHub `validate` check remains required and covers
release governance, type checking, regressions and the production build. `main`
does not require `postgres-integration`, so confirm that it passes on the evidence
head before merging.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR358 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR358 voids this one.
