# Exact PR356 California practice notes admission

PR356 adds one notes file with suggestions for turning California practice into
games. The inherited PR354 selector admits only its own finite commit sequence,
so it rejects every later pull request, including a documentation-only one. This
admission uses the same rules as PR354 and precedes the PR354 selector. Like the
PR336 documentation admission, it runs no product test suite of its own. It is
not a generic documentation bypass.

## Exact source

- BASE is merged main `74b05aa82` (the PR354 merge). The full id is pinned in the
  checker.
- `2255f7b8d` adds the notes. Its parent `5137434f4` is the head that PR348 merged,
  so it is already part of BASE.
- SOURCE `cbc28a688` merges BASE into the branch without conflicts and adds no
  other change.

SOURCE differs from BASE in one file:
`20261231_Claude Suggestions_California Practice as Games.md`. It changes no code,
question content, test, workflow, dependency or deployment file.

## Known limits

- The notes are suggestions written by Claude, not an approved plan. Their
  section 12 leaves three decisions to the owner. This admission approves none of
  them.
- The question counts in the notes were taken from main at `3eee9e09f`. The notes
  also predate the PR348 merge, so they describe Dolphin Leap as still being
  added.
- The author of the notes read summaries of the cited papers, not the full texts,
  as the notes say.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr356-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR356 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed notes file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
28 contract tests and the native owner package gate. The GitHub `validate` check
remains responsible for release governance, type checking, regressions and the
production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR356 merges, the next pull request needs its
own admission, as before.
