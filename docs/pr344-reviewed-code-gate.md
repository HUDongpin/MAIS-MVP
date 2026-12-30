# Exact PR344 California triangle angle label admission

PR344 redraws four California practice triangles so that each angle label sits
beside the angle it names. The inherited PR341 selector admits only its own
finite commit sequence, so it rejects every later pull request. This admission
follows the PR343 checker and precedes the PR341 selector. It is not a generic
bypass.

## Exact source

- BASE is merged main `2d296367259ad1e28b4c80252cca38bba3a173fd` (the PR341 merge).
- `e47a85a6e7a1d552ecf4b728c0122b38e0f9aebe` is the only content change, made on
  `1058b72b8a05d4e18bbd86f38a4d121e410ecbde` (the PR342 merge), an ancestor of BASE.
- `37ba801ba1b728921a4693d7cd5069cad98cf9b1` and
  `2b5605f8ebf9ed3deac98ca33622a551fb853d49` are the first admission and its
  approvals. PR341 merged before this PR could, so they can no longer be used.
  `30dc51903fb5656343360b9c1b920f84f05a6f4b` withdraws them and restores the exact
  tree of `e47a85a6e`. They are not evidence here.
- SOURCE `2a7ac1bd30dbc58bd352486e78bf2579113cb2d1` merges BASE into the branch
  without conflicts.
- The SOURCE tree and its exact 3-file inventory against BASE are pinned in the
  checker. The change alters one runtime file, `data/usCaliforniaPracticeGraphs.ts`,
  one test file and one session log. No prompt, answer, option, explanation, API,
  dependency or lock file changes.
- The redrawn questions are `us-ca-g6-g12-v2-s4-c01-q05`, `-q38` and `-q42`, and
  `ccss-textbook-practice-v1-classify-triangles-q03`. The labels on the first two
  were misplaced. The other two follow the same rule: a triangle whose third angle
  is under 30 degrees is drawn on its longest side.

## Known limits of the source

- The author compared the four figures as rendered SVG, not in the running app.
- The new test covers labels of 45 degrees or more on the generated "Two angles of
  a triangle" questions. It does not measure narrower angles, the "?" label or
  textbook figures.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr344-v2`: the source inventory, the recorded local checks, the independent
A11 and A23 decisions with their reports, and the admission. The tooling author
does not write the reviews. Each review binds the actual tooling commit, both
inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. The tooling author also wrote the PR344 change. Reviewer identities are
plain text, not signatures: the gate proves that the records agree with each
other, not who wrote them. The workflow and the checker run from the PR head, so
the final head must be inspected before merging.

## What is accepted

The selector accepts only PR344 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 30 California figure and question bank tests, and the native
owner package gate. The GitHub `validate` check remains required and covers
release governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR344 merges, the next pull request needs its
own admission, as before.
