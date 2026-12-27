# Exact PR343 California K-5 explanations admission

PR343 rewrites ten K-5 practice explanations, clarifies three prompts and
corrects two "=" signs to "≈" in Grade 11 chapter checks. The inherited PR340
selector admits only its own finite commit sequence, so it rejects every later
pull request. This admission follows the PR340 checker and precedes its
selector. It is not a generic bypass.

## Exact source

- BASE is merged main `42255b3efa42a48a25066f3991ffc4cc71c0c7cc` (the PR340 merge).
- `2ebebf4f969ff11b75aeca4885324898f87e2cd8` is the content change, made on
  `20c413392602922bb554f3cfe0ce17a84fb3317a`, a PR340 commit and an ancestor of BASE.
- `4270d85365c264e6c8bf8527e97f166e05906578` merges the later PR340 commit
  `b5e8d2494f47fb3404d24c7bf69f47c9cda6d5d0`, also an ancestor of BASE.
- `c9abbe6104bda211a4a4a5357d5cd3a143cce497` adds the PR number to the session log.
- SOURCE `4bedae45082a2f1d7896b7cc1af344dd050023f9` merges BASE into that branch.
- The SOURCE tree and its exact 9-file inventory against BASE are pinned in the
  checker. The change alters live question data (the textbook question pack, its
  source file and three Grade 11 chapter files) and two review ledgers. In the
  question pack no stored answer or option changes. No code, API, dependency or
  lock file changes.

## Known limits of the source

- The 33 refreshed explanation ledger entries come from an AI reviewer, not a
  human. That reviewer proposed most of the new wording, so its second approval
  is not fully independent.
- `measure-line-plot-q01` differs between the question pack and the textbook
  source file. That difference was there before this change, and
  `scripts/build-ccss-practice-pack.mjs` must still not be rerun as it stands.
- The Grade 6-12 California content audits still fail as they do on main.
- The frozen CA004 records for PR308 describe the earlier chapter text and were
  not edited.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records: the source inventory, the recorded local checks, the independent
A11 and A23 decisions with their reports, and the admission. The tooling author
does not write the reviews. Each review binds the actual tooling commit, both
inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. The tooling author did not write this change, but wrote parts of PR340,
which it builds on.

The tooling was prepared in the detached worktree `.worktrees/pr343-admission`
(owner: Claude Code session for the repository owner; target PR 343; created
2026-12-26; expected closeout 2027-01-02).

## What is accepted

The selector accepts only PR343 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 29 California figure and question bank tests, and the native
owner package gate. It does not run the K-5 ledger audits; no CI job does. The
GitHub `validate` check remains required and covers release governance, type
checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR343 merges, the next pull request needs its
own admission, as before.
