# Exact PR375 classroom save load report admission

PR375 adds a load report and the local scripts that produced it. The inherited PR370
selector admits only its own finite commit sequence, so it rejects every later pull
request. This admission uses the same rules as the earlier ones and precedes the
PR370 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `2f636eebe533ae1021f8c781b3a24967f1bdea88` (the PR370 merge).
- `867ca1459` adds the report and scripts, and `87414970e` corrects the scripts. They
  were made on `fb9ad85f5` (the PR358 merge), an ancestor of BASE.
- SOURCE `72ff45f47fb5bdf2fb152cc8086a83ca2d0f3eab` merges BASE without conflicts.

SOURCE differs from BASE in seven new files:

- `coordination/reports/classroom-save-load-20270102.md`: the report.
- `scripts/classroom-save-load/`: the configuration, load, run and seed scripts, and
  one test file.
- One session log.

No product code, CI workflow, dependency, migration or environment setting changes.

## Known limits

- The run script drops and recreates its target database and stops other connections
  to it. It accepts only `127.0.0.1` and database names that start with
  `mais_classroom_load`.
- The report measured `fb9ad85f5` on one shared Mac with synthetic data. Production
  save times and the number of app copies there are unknown, so its percentages are
  not production figures. This admission does not approve its storage proposal.
- The load itself needs Docker and PostgreSQL, so no required check runs it.
- No workflow runs the new test file outside this admission.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr375-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR375 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed. GitHub does
not rerun a green PR check when main moves, so confirm the base before merging.

The required check verifies complete materialization before and after running the
contract tests, the 13 load script and release build tests in two test files, and
the native owner package gate. The GitHub `validate` check remains
required and covers release governance, type checking, regressions and the
production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR375 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR375 voids this one.
