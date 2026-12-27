# Exact PR342 California K-3 play labs admission

PR342 opens the 19 California K-3 visualization topics on tap-to-play picture
games instead of signature benches. The inherited PR343 selector admits only its
own finite commit sequence, so it rejects every later pull request. This
admission uses the same rules as PR337 and precedes the PR343 selector. It is not a
generic bypass.

## Exact source

- BASE is merged main `f07fdf27cfc04a75c06553e60b7e289e52664cf2` (the PR343 merge).
- `e2c07d65e17d188526f5378b88179699cfcf23ee` is the play-lab change, made on
  `f2d7c46a5ac30062ee60d0bfb8d03342988fa2b9`, an ancestor of BASE.
- `5ce9900cb8b3e21dcac5347bfff80e306edf2fe4` adds the PR number to the session log.
- `1de70cad857d880387b81c2f7ea5e0a4dd14b8a9` merges the earlier main (PR337).
- `21128a74e39726337b8ba516a8fba303ddbaf1eb` fixes the findings of the first
  independent A11 and A23 reviews. Both rejected the version at `1de70cad`: three
  games always put the right answer on the same card, one game's help ended on a
  wrong answer, and the lab title was unreadable on dark phones. Those reviews and
  their unpublished tooling commit are superseded and are not used as evidence.
- `e01b3696a7650f13b400f6c2cc15304bc84bce65` merges main at `7f561fec1` (PR338).
- `2234ece0c5cf71b07ca988ef978433a25752ac8b` and
  `00d4374703a9edee9bd8eae0ba91bf4efb443c9a` are the first published admission and
  its approvals. The required check passed on them, but PR340 merged first, so
  they can no longer be used. `45c82b5e218103bb2f42662a6fa966ca46721a28` withdraws
  them and restores the exact tree of `e01b3696a`. They are not evidence here.
- `85953f89e76550e3aff639a8fac95be751983205` corrects one sentence in the session
  log. No runtime file has changed since `e01b3696a`.
- `79742087f255cc544789b1ed6a897db261fcb074` merges main at `42255b3ef` (PR340).
- `1a389d2976b736bc6638ad08166e2bcc0564afd4` and
  `b7e35a6b9e476bbdebeea53930b8b727a1d48c6c` are the second published admission
  and its approvals. PR343 merged before the PR could, so they can no longer be
  used. `51f6a533f735315056e09a13ebdeaf6787b2b4d1` withdraws them and restores the
  exact tree of `79742087f`. They are not evidence here either.
- SOURCE `00eb56ccc582510c728d63f7ccb39ec6a01e5d8a` merges BASE into the branch
  without conflicts.
- The SOURCE tree and its exact 19-file inventory against BASE are pinned in the
  checker. This change alters runtime code: the Visualization Lab page, its lab
  card and the lesson embed, plus the new games. No API route, dependency or lock
  file changes. The one new data file holds the titles and routing of the games.

The signature benches are unchanged. For these topics they move into a "For
grown-ups" drawer that is closed by default. The page and card also start
sending the `X-MAIS-Expected-User-Id` header that the existing visualization
session API requires, so signed-in progress is saved.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr342-v3`: the source inventory, the recorded local checks, the independent
A11 and A23 decisions with their reports, and the admission. The tooling author
does not write the reviews. Each review binds the actual tooling commit, both
inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR342 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 52 play-lab and Visualization Lab page tests, and the native
owner package gate. The GitHub `validate` check remains responsible for release
governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR342 merges, the next pull request needs its
own admission, as before.
