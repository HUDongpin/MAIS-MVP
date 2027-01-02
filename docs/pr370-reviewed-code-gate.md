# Exact PR370 learner authority CI test admission

PR370 runs an existing learner authority PostgreSQL test in CI. The inherited PR371
selector admits only its own finite commit sequence, so it rejects every later pull
request. This admission uses the same rules as the earlier ones and precedes the
PR371 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `f61b9c95cff1a45d863b4d3310574a53b1220985` (the PR371 merge).
- `4ac652bdc` adds the CI service and step, and `47ce5c08d` adds to the session log.
  They were made on `fb9ad85f5` (the PR358 merge), an ancestor of BASE.
- SOURCE `3561c86536fd756245cde8ad5a130afd038ef21e` merges BASE without conflicts.

SOURCE differs from BASE in two files:

- `.github/workflows/ci.yml`: one more PostgreSQL 16 service with its own empty
  database, and one step that runs `learnerAuthorityPostgresIntegration.test.mjs`, in
  `postgres-integration`.
- One session log.

No product code, test file, dependency, migration or environment setting changes.

## Known limits

- The test needs a real PostgreSQL server, so this required check does not run it. It
  runs in the GitHub `postgres-integration` check. `main` does not require that check,
  but the production release tool does. Confirm that it passes on the evidence head
  before merging.
- The test uses minimal stand-in tables, not the full storage schema.
- The owner reports that the learner authority setting is missing in production, so
  the mode this test covers is off there.
- Five other learner authority test files are still not run in CI. PR374 covers them.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr370-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR370 from this repository, with the fixed main base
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
earlier Promotion evidence. After PR370 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR370 voids this one.
