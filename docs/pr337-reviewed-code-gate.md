# Exact PR337 practice landing admission

PR337 makes `/practice` open directly in Unit Exercise and removes the two-door
mode chooser. The inherited PR336 selector admits only its own finite commit
sequence, so it rejects every later pull request. This admission follows the
PR336 checker and precedes its selector. It is not a generic bypass.

## Exact source

- BASE is merged main `f2d7c46a5ac30062ee60d0bfb8d03342988fa2b9` (the PR336 merge).
- `05a7fa80616f637bb92baea56f40f938923e4507` is the practice change, made on
  `4671a97c13e7edabc0643092209ac825219dd99b`, an ancestor of BASE.
- `764d41c7daf358e7e101bcf0c466fbe59a7c2a38` merges BASE into that branch.
- `6b5316584ccba4c8fee605fbd9a0f9972ab5daad` adds the PR number to the session log.
- SOURCE `8967d72515bf7558b9499ace568641d6a908eb26` fixes two Important findings
  from an independent A23 review that rejected the first version: HK S5 and S6
  had no available round, and an unanswered round could be labelled complete.
  That review, the A11 approval of the same version and its tooling commit
  `81f7c75bdd847be5a3335b38941acb451173b484` are superseded and are not used as
  evidence here.
- The SOURCE tree and its exact 10-file inventory against BASE are pinned in the
  checker. Unlike PR336, this change alters runtime code: the practice page, its
  arena component and the guided tour copy. No data, API, dependency or lock
  file changes.

Free Exploration has no entry point after this change. Nine browser tests that
need it are marked as skipped, including math keyboard and handwriting coverage
on `/practice`. Tests in four other browser specs also need it; the session log
lists them. CI does not run them.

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

The selector accepts only PR337 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 74 practice page and guided tour tests, and the native owner
package gate. The GitHub `validate` check remains required and covers release
governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR337 merges, the next pull request needs its
own admission, as before.
