# Exact PR338 lesson math admission

PR338 corrects mathematical errors on the US California lesson pages. The
inherited PR337 selector admits only its own finite commit sequence, so it
rejects every later pull request. This admission follows the PR336 precedent and
precedes that selector. It is not a generic lesson or content bypass.

## Exact source

- BASE is merged main `f8d7f691df870cf8a401c1694530ed3eb3d39d82`.
- The branch forked from `4671a97c13e7edabc0643092209ac825219dd99b` and merged main in twice. Its commits, newest first:

  `0c5425454cf330d91c3e21f05a6a96fc32c621ca` (SOURCE) (merges main in, ending with BASE)
  `e9c17e228ae7bd0a28dce0ed9c30cf2eeae49ace`
  `363c8ba1ce1ab7b3986696abd2596c234180681b`
  `213fe35746ac7e3479a059fe5a510169e491681a`
  `5a90afd4be1e366e31f6ce85f44832461acc76e5` (merges an earlier main in)
  `f9a6b0053e124c2f68b413e9b2ebca52fe497ba4`
  `b7aafa7fa1e000b9d2e5f5affc4849b02a8dfcde`
  `73ef5b159f91a189d58fe1606652fce2314671b5`

- The SOURCE tree, its 158-file inventory and the exact parents of every
  commit are pinned in the checker. The changed files are lesson bodies, one
  helper and tests under `components/lesson/ccss/`, one narration, three question
  data files, two content scripts and two records.
- An admission pinned to the previous main was withdrawn unused, because PR337
  merged first. Its tooling commit and the revert are part of the lineage and
  leave no trace in the SOURCE tree.
- The first content review, on `5a90afd4be1e366e31f6ce85f44832461acc76e5`, was a
  rejection. SOURCE contains the corrections. That review is superseded and is
  not used as approval evidence.
- No route, dependency, lock file, workflow or authentication file is part of
  SOURCE. Unlike PR336, SOURCE does change what students see.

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

The selector accepts only PR338 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed lesson, an altered earlier workflow step, a mismatched review,
an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests and the native owner package gate. The GitHub `validate` check
remains required and covers type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority. It does not re-sign the stored
question review digests or the CA004 records, and it does not revalidate any
earlier Promotion evidence. After PR338 merges, the next pull request needs its
own admission, as before.
