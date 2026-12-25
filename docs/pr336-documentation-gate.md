# Exact PR336 README admission

PR336 rewrites `README.md` to describe MAIS as a US math curriculum from K3 to
G12 and adds one session log. The inherited PR308 selector admits only its own
finite commit sequence, so it rejects every later pull request, including a
documentation-only one. This admission follows the PR293 documentation
precedent and precedes the PR308 selector. It is not a generic documentation
bypass.

## Exact source

- BASE is merged main `4671a97c13e7edabc0643092209ac825219dd99b`.
- The documentation commits form one linear chain from BASE:
  `5a443d5b03d25f01054e722ac559c303d5556037` (the owner's commit from PR335),
  `105c8febc9156655f8e2d1aa0a402bd9ed45a7b4`,
  `424dc5b04ca9fbb3a5d70832da3484047b3181fa`, and SOURCE
  `048e3c3308461a6d118fe1aa1585879bf74dc346`. The last commit corrects the
  Florida and Arkansas rows after an independent A23 review rejected the first
  version. That review and the A11 decision on the same version are superseded
  and are not used as evidence here.
- The SOURCE tree and its exact two-file inventory are pinned in the checker.
  No app, data, dependency or lock file changes.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records: the source inventory, the recorded local checks, the independent
A11 and A23 decisions with their reports, and the admission. The tooling author
does not write the reviews. Each review binds the actual tooling commit, both
inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR336 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed document, an altered earlier workflow step, a mismatched review,
an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests and the native owner package gate. The GitHub `validate` check
remains required and covers release governance, type checking, regressions and
the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR336 merges, the next pull request needs its
own admission, as before.

## Local verification limit

macOS cannot materialize the longest historical paths under this worktree
location, so complete-tree materialization is verified by the Ubuntu required
check, not locally.
