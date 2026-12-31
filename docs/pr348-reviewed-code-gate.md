# Exact PR348 Dolphin Leap game admission

PR348 adds Dolphin Leap, a fraction number line game for students. The inherited
PR346 selector admits only its own finite commit sequence, so it rejects every
later pull request. This admission uses the same rules as PR346 and precedes the
PR346 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `187b8b29f` (the PR346 merge). The full id is pinned in the
  checker.
- `f6721c12b` adds the game, made on `3eee9e09f` (the PR344 merge), an ancestor of
  BASE. `2c6f4ab08` records the pull request in the session log.
- `781200a09` fixes two saving bugs that the first automated pull request reviews
  found: a two-fish round forgot its first way after a reload, and a win during
  another save was not sent right away and could be sent twice.
- `ae7037760` merges BASE into the branch without conflicts.
- `881f1eecf` sends every waiting leap when a student leaves. Before, only the
  first 40 were sent.
- `7dcad1e29` answers the first A11 and A23 reviews. A23 rejected `881f1eecf`
  because the closing question asked for one pair of spots the same distance from
  1, and there are two. It also corrects hints, save messages and Chinese wording,
  makes leaping wait up to five seconds for earlier progress, and moves four test
  files into `components/games/`.
- SOURCE `32483ef4a` answers the second reviews. A11 and A23 both rejected
  `7dcad1e29` because, on phones, a landing label could sit under a whole number
  the leap did not reach. The label is now a bubble over the dolphin, at the true
  landing spot. It also says when earlier progress is loading, and makes the
  Chinese closing question clearer.

SOURCE differs from BASE in 23 files:

- The game is in `components/games/` and `lib/dolphinLeap*.ts`, with a card on
  `/practice` and one new practice game address. No score unlocks it.
- The new API `/api/gamification/dolphin-leap` lets a signed-in student read and
  save only their own progress. Requests must name that student.
- `lib/server/userStore.ts` gains one stored collection, `dolphin_leap_progress`.
  It is removed when the account is deleted.
- It awards no XP, points or badges, and changes no dependency, environment
  setting, database migration or deployment file.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr348-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR348 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 26 Dolphin Leap and practice game rule tests, and the native
owner package gate. The GitHub `validate` check remains responsible for release
governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR348 merges, the next pull request needs its
own admission, as before.
