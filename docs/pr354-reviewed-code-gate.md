# Exact PR354 CI test coverage admission

PR354 makes GitHub run two existing test files that no CI job ran: the real
PostgreSQL tests of lesson saves and the Dolphin Leap browser test. The
inherited PR353 selector admits only its own finite commit sequence, so it
rejects every later pull request. This admission uses the same rules as PR353
and precedes the PR353 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `15f9395f1` (the PR353 merge). The full id is pinned in the
  checker.
- `aecdcae95` adds the lesson-save tests to CI. `6414ca50b` records the pull
  request in the session log.
- `91f610021` adds the Dolphin Leap test. The `ci.yml` step is copied unchanged
  from `23b8349cc` of PR352, whose own admission no longer applies.
- SOURCE `f0adef988` raises the time limit of the lesson-save tests. Their first
  GitHub run passed but used 104 of 120 seconds.

SOURCE differs from BASE in four files:

- `.github/workflows/ci.yml`: the `postgres-integration` job gets a second
  PostgreSQL 16 service and a last step that runs the lesson-save tests. The
  `visualization-browser` job runs the Dolphin Leap spec in the same command as
  the DOM-contract spec. There is no new job, trigger, permission or secret.
- `scopedLessonPostgresIntegration.test.mjs`: it now fails when
  `HK_MATH_STORAGE_PROVIDER` is not `postgres`, because the app would then use
  SQLite. Its time limit is 360 seconds.
- Two session logs record the evidence and its limits.

It changes no product code, table, migration, dependency or deployment file.

## Known limits

- The lesson-save tests use a small synthetic row, so they do not check memory
  use.
- The Dolphin Leap test covers SQLite on desktop only.
- `main` requires only `validate` and `promotion-shadow-gate`. A failure in
  `postgres-integration` or `visualization-browser` does not block a merge by
  itself.
- `accountDataPostgresIntegration` and `studentActivityPostgresIntegration` still
  fail on `main` and are not added.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr354-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR354 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 35 CI workflow tests in three test files, and the native
owner package gate. The GitHub `validate` check remains responsible for release
governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR354 merges, the next pull request needs its
own admission, as before.
