# Exact PR361 games follow-up admission

PR361 fixes two findings from the PR359 reviews. The inherited PR359 selector
admits only its own finite commit sequence, so it rejects every later pull
request. This admission uses the same rules as the earlier ones and precedes the
PR359 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `eaf605ea6c4dba8eba0609a018750b18a7e28253` (the PR359 merge).
- `d33808a7508b176303644a810b737400c58173a3` holds the fixes. It was made on
  `e504440fdbc48ec0fad5122d613374544ec63855`, the PR359 head, an ancestor of BASE.
- `17f6bc6c9c8bc505746fc3cc15854a4be2081666` merges BASE. It changes no file.
- `3d2d0df6154f58892e70e2f5e9bfb662d95684a9` and SOURCE
  `3a6fdb27806af9eea3f7ce6e877c9bd0c0e3372f` change only the session log.

SOURCE differs from BASE in 10 files: nine changed and one new session log. No
table, migration, API route, dependency, lock file or environment setting
changes.

## What changes

- The guided tour, the badge and the rewards panel no longer say that a score
  unlocks a game. The panel shows 28 points for Fishing Master and 35 for
  Adventure Island, which is what the games already pay.
- Each waiting win has its own place on the device, so two open tabs cannot
  overwrite each other. Wins still waiting in the first version's list are moved
  over. The game says a reward is safe only when the device stored it.

What the server pays, and how it checks a move, do not change.

## Known limits of the source

- The original reward rules stay in the code, word for word. The PostgreSQL
  learner authority compares `automaticRewardAuthorityRules()` with the copy it
  last published, and reports an error on a difference. Students read
  `studentRewardEarnRules()` instead. A test pins the published rules.
- Rewards already in a student's history keep the label "Cleared the grade-level
  Adventure Island".
- Three other PR359 findings are not addressed: replays still post a move that
  pays nothing, retries have no back-off, and every refusal below 500 asks the
  child to sign in again.
- No check used PostgreSQL, a deployed preview or the live sites.
- `tests/e2e/practice-games.spec.ts` is not run by the CI workflow. All eight
  tests passed locally against a development server, on the same code before BASE
  was merged. One needed a second run because the server was still starting.
- No teacher has read the new Chinese lines.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr361-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR361 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 75 game, tour and reward tests, and the native owner package
gate. The GitHub `validate` check remains required and covers release governance,
type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR361 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR361 voids this one.
