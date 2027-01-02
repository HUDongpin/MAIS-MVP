# Exact PR374 learner authority application tests admission

PR374 runs five existing learner authority PostgreSQL test files in CI. The inherited
PR375 selector admits only its own finite commit sequence, so it rejects every later
pull request. This admission uses the same rules as the earlier ones and precedes the
PR375 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `2cfe45b8691e1b3753291184d13a9bef48854d19` (the PR375 merge).
- `dea34770b` adds the CI step and time limits, `bbd0627e1` adds to the session log and
  `bdcf50f70` updates the job limit test. They were made on `fb9ad85f5` (the PR358
  merge), an ancestor of BASE.
- SOURCE `29bb4f3deb42d4af7f6a9338ba0b21cd384f4073` merges BASE without conflicts. The
  PostgreSQL service that PR370 and PR374 both add appears once.

SOURCE differs from BASE in seven files:

- `.github/workflows/ci.yml`: one step in `postgres-integration` that runs the five
  files one at a time, each on a new database, and a job limit of 50 minutes instead
  of 30. The step restarts its own PostgreSQL service to load `pg_stat_statements`.
- Four `lib/server/learnerAuthority*.test.mjs` files: only their time limits, from 120
  or 180 seconds to 360 seconds.
- `scripts/parent-console-gates.test.mjs`: expects the 50-minute limit.
- One session log.

No product code, dependency, migration or environment setting changes.

## Known limits

- The five files need a real PostgreSQL server, so this required check does not run
  them. They run in the GitHub `postgres-integration` check. `main` does not require
  that check, but the production release tool does. Confirm that it passes on the
  evidence head before merging.
- They run before the older steps of that job, so a failure in them stops those steps
  and blocks a release.
- Some of these tests need a save to finish within 10 seconds. A very slow runner
  could fail them.
- The owner reports that the learner authority setting is missing in production, so
  the mode these tests cover is off there.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr374-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR374 from this repository, with the fixed main base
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
earlier Promotion evidence. After PR374 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR374 voids this one.
