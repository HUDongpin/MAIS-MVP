# Exact PR359 practice games admission

PR359 rebuilds five practice games in the Dolphin Leap style and lets two of them
pay rewards. The inherited PR347 selector admits only its own finite commit
sequence, so it rejects every later pull request. This admission uses the same
rules as the earlier ones and precedes the PR347 selector. It is not a generic
bypass.

## Exact source

- BASE is merged main `40aafadc328dbcb89e20a6a8e3966a8fdda24d28` (the PR347 merge).
- `f378e392f37c32ab6807e3c22bf74c94496b14b1` rebuilds the games. It was made on
  `8bbf7de7692a96255f83bf328ea368c47f913fab` (the PR357 merge), an ancestor of BASE.
- `74e155d45058157d7aa22558d6697e65ee0418f3` records the pull request in the
  session log.
- SOURCE `53ae9a9ad6a5d8264ee3676f27ce90545c54516f` merges BASE, without conflicts.

SOURCE differs from BASE in 51 files: 28 new, 16 changed and 7 deleted. The
deleted files are the data, rules and tests of three earlier draft games. One new
API route, `app/api/gamification/practice-games`, and one change to
`lib/server/userStore.ts` connect the rewards. No table, migration, dependency,
lock file or environment setting changes.

## What changes for students

- Fishing Master and Adventure Island no longer need an 80% practice round. The
  unlock chain is gone from the Practice page, which gains a card for each.
- Both pay XP and points from moves that the server checks itself. Each find pays
  once per student: at most 28 for Fishing Master and 35 for Adventure Island,
  within the existing daily limits.
- Math Match Quest, Virus Blaster and Mighty Tank Battle are playable at their
  existing `/games/...` addresses, and are not linked. They pay nothing.

## Known limits of the source

- Saving rewards was tested with the local SQLite store only. No check used
  PostgreSQL, a deployed preview or the live sites. The records have the same
  types and fields as the earlier games' records.
- Round progress is kept in the browser. Only rewards reach the account.
- Anyone who works out the winning moves can send them without playing. The
  reward is then the same as for playing, and is still paid only once.
- The earlier reward routes and Phaser games stay in the code, unused.
- `adventure-island.spec.ts`, `fishing-game.spec.ts`,
  `fishing-master-adventure.spec.ts`, `production-game-smoke.spec.ts` and parts of
  `student-button-dropdown-matrix.spec.ts` test the earlier games and are expected
  to fail. The CI workflow runs none of them.
- `tests/e2e/practice-games.spec.ts` is not run by the CI workflow either. It
  passed locally, 7 of 7, on `f378e392f`, before BASE was merged.
- `owner-pathspecs.json` still lists three deleted data files and does not list
  `lib/practiceGames`. The owner package gate is valid.
- Nobody has listened to the audio, no teacher has read the Chinese, and no child
  has played the rebuilt games.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr359-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR359 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 79 game, reward and Practice page tests, and the native owner
package gate. The GitHub `validate` check remains required and covers release
governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR359 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR359 voids this one.
