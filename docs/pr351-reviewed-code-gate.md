# Exact PR351 app_state single payload admission

PR351 sends the stored application state to Postgres once per save instead of up
to three times, and stops reading it back. The inherited PR348 selector admits
only its own finite commit sequence, so it rejects every later pull request.
This admission uses the same rules as PR348 and precedes the PR348 selector. It
is not a generic bypass.

## Exact source

- BASE is merged main `26a7472e9` (the PR348 merge). The full id is pinned in the
  checker.
- `04caa499f` changes the save, made on `187b8b29f` (the PR346 merge), an ancestor
  of BASE. `fd5885f26` records the pull request in the session log.
- SOURCE `8f99e9274` merges BASE into the branch without conflicts.

SOURCE differs from BASE in seven files:

- `lib/server/userStore.ts` changes only `writePostgresDatabaseWith`. The payload
  is bound once. Postgres compares the stored row with that same value, and the
  application still validates the complete snapshot. The final check, in the same
  transaction and under the same row lock, compares the row version (`ctid`)
  instead of sending the payload again.
- Five test files follow the new statements. One new assertion fails if the
  payload is bound more than once.
- One session log records the measurements and their limits.

It changes no table, stored data format, migration, dependency, environment
setting, timeout or deployment file.

## Known limits

- A save still holds the row lock for seconds, so a concurrent save can still
  reach the 1000 ms `lock_timeout`.
- Memory use still grows with the size of the row. Production's memory limit is
  unknown, so this may not remove every out-of-memory error.
- The memory figures come from a local PostgreSQL 16 with synthetic data.
- Three PostgreSQL test files that CI does not run fail the same way with and
  without this change. The session log names them.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr351-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR351 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 96 storage tests in the five changed test files, and the
native owner package gate. The GitHub `validate` check remains responsible for
release governance, type checking, regressions and the production build. The
`postgres-integration` check runs the real PostgreSQL 16 save tests, including
the three fault-injection modes.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR351 merges, the next pull request needs its
own admission, as before.
