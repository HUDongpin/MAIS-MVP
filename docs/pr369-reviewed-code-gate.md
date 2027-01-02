# Exact PR369 PostgreSQL test repair admission

PR369 repairs two stale PostgreSQL test files and runs them in CI. The inherited
PR368 selector admits only its own finite commit sequence, so it rejects every
later pull request. This admission uses the same rules as the earlier ones and
precedes the PR368 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `c6ec635d44c0b83aee1551c90ffeb73c9f09546b` (the PR368 merge).
- `2039d2824` repairs the tests and adds the CI step, and `1b184564e` adds to the
  session log. They were made on `fb9ad85f5` (the PR358 merge), an ancestor of BASE.
- SOURCE `0fd53d7c1a4d7a87231e1c3bc95251482456b9c6` merges BASE without conflicts.

SOURCE differs from BASE in four files:

- `lib/server/accountDataPostgresIntegration.test.mjs` and
  `lib/server/studentActivityPostgresIntegration.test.mjs`: the repaired tests.
- `.github/workflows/ci.yml`: one new last step in `postgres-integration`. It
  creates a second database in that job's lesson-save service and runs both files.
- One session log.

No product code, dependency, migration or environment setting changes.

## Known limits

- The two files need a real PostgreSQL server, so this required check does not run
  them. They run in the GitHub `postgres-integration` check. `main` does not require
  that check, so confirm that it passes on the evidence head before merging.
- On a new database the account file must run before the student file. The CI step
  uses that order.
- They cover the mode without the learner-authority tables.
- The tests copy named functions out of product files into a sandbox. A later change
  that makes those functions call a new helper can break the tests again.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr369-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR369 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed. GitHub does
not rerun a green PR check when main moves, so confirm the base before merging.

The required check verifies complete materialization before and after running the
contract tests, the 35 CI wiring and release check tests in three test files, and
the native owner package gate. The GitHub `validate` check remains
required and covers release governance, type checking, regressions and the
production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR369 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR369 voids this one.
