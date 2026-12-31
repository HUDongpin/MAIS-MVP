# Exact PR352 Dolphin Leap browser test admission

PR352 makes GitHub's checks run the Dolphin Leap browser test. The inherited
PR351 selector admits only its own finite commit sequence, so it rejects every
later pull request. This admission uses the same rules as PR351 and precedes the
PR351 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `cb85ea368` (the PR351 merge). The full id is pinned in the
  checker.
- `c6f9da87d` adds `tests/e2e/dolphin-leap.spec.ts` to the `visualization-browser`
  job, on desktop, in the same command as the visualization DOM-contract spec, so
  both share one app build. It was made on `26a7472e9` (the PR348 merge), an
  ancestor of BASE.
- `083f216eb` records the pull request in the session log.
- `dce12497c` describes the check more accurately in `ci.yml` and the session log.
- SOURCE `23b8349cc` merges BASE into the branch without conflicts.

An earlier entry on `26a7472e9` was never pushed. A11 rejected it because PR350
merged during the review and moved main.

SOURCE differs from BASE in two files: `.github/workflows/ci.yml` and one session
log. It changes no product code, dependency, environment setting, database
migration or deployment file. No CI job, trigger, permission or earlier test is
removed.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive edit to `promotion-shadow.yml`. A direct evidence
child adds seven records under `pr352-v1`: the source inventory, the recorded
local checks, the independent A11 and A23 decisions with their reports, and the
admission. The tooling author does not write the reviews. Each review binds the
actual tooling commit, both inventories, the recorded checks and its own report
bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR352 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, 35 tests from three files that read `ci.yml`, and the native
owner package gate. The GitHub `visualization-browser` check runs the Dolphin
Leap test itself. Main does not require that check before a merge, but the release
checks do. `validate` remains responsible for release governance, type
checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR352 merges, the next pull request needs its
own admission, as before.
