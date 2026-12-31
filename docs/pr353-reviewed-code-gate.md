# Exact PR353 lesson content batches admission

PR353 compares the stored curriculum content with the built-in content in small
batches before a lesson save, instead of in one statement of about 26 MB. The
inherited PR351 selector admits only its own finite commit sequence, so it
rejects every later pull request. This admission uses the same rules as PR351
and precedes the PR351 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `cb85ea368` (the PR351 merge). The full id is pinned in the
  checker.
- `d51777ee7` changes the comparison, made on `ab8e7e394` (the PR351 evidence
  commit), an ancestor of BASE. `f7b8d37cb` records the pull request in the
  session log.
- `544ccaf62` merges BASE into the branch without conflicts.
- SOURCE `7c91a4d51` completes the session log.

SOURCE differs from BASE in four files:

- `lib/server/userStore.ts` first checks the row counts of the two content
  tables, then sends the expected records in batches of about 2 million
  characters. Each batch uses the same record-by-record rules as before. The
  full-fallback route of a lesson save now uses this comparison. It used a
  heavier one, which stays only as the reference for tests.
- `postgresLessonMutation.test.mjs` covers the batches, the count check and the
  early stop. `scopedLessonPostgresIntegration.test.mjs` adds a changed record in
  the last batch to the cases where both comparisons must agree.
- One session log records the measurements and their limits.

It changes no table, stored data format, migration, dependency, environment
setting, timeout or deployment file.

## Known limits

- The `app_state` UPDATE is now the peak of a lesson save. With the measured row
  the normal route has the same memory limit before and after this change.
- Memory use still grows with the size of the row. Production's memory limit and
  the route its lesson saves take are unknown, so this may not remove every
  out-of-memory error.
- The memory figures come from a local PostgreSQL 16 with synthetic data. They
  depend on the make-up of the row.
- CI does not run `scopedLessonPostgresIntegration`. It passes locally with
  `HK_MATH_STORAGE_PROVIDER=postgres`.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr353-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR353 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 108 storage tests in six test files, and the native owner
package gate. The GitHub `validate` check remains responsible for release
governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR353 merges, the next pull request needs its
own admission, as before.
