# Exact PR346 California K-3 play lab fixes admission

PR346 fixes the minor findings that the PR342 reviews left open in the California
K-3 play labs. The inherited PR344 selector admits only its own finite commit
sequence, so it rejects every later pull request. This admission uses the same
rules as PR342 and precedes the PR344 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `3eee9e09f5e5edcd8ea8d71be6972b4052946f8f` (the PR344 merge).
- `64a2768c8c7cdeee988136c1ab0addd6402af798` is the change, made on
  `1058b72b8a05d4e18bbd86f38a4d121e410ecbde` (the PR342 merge), an ancestor of BASE.
- `cc631fc610609c676b54e0d82bebd8a093f15237` and
  `1d4e95e7e60b767751b334b9404b22ff05b56a5e` update the session log only.
- `f111deae869902b41aa01385fa188e0f9a38addb` merges the earlier main (PR341).
- `8d289ab1312ea269e0b6b1c5e0c20df20cd348ee` fixes the findings of the first
  independent A11 and A23 reviews. Both would have rejected the version at
  `f111deae8`: the jug's screen-reader text gave the answer at 1 to 4 liters, and
  "Which is more?" could ask one pair of fractions twice. Those reviews and their
  unpublished tooling commit are superseded and are not used as evidence.
- `f25fc0c5c77eb082c4b3417e89635cba88625048` updates the session log only.
- SOURCE `d40780502fda5a6f469ba6a8cb54b586db22a510` merges BASE into the branch
  without conflicts.

SOURCE differs from BASE in six files: four product files and one test file under
`components/visualizations/kidplay/`, and one session log. It changes no API,
permission, dependency, stored data or deployment file, and no other lab.

- Basket labels in "Sort" stack the picture over the word, so no word spills out.
- No game shows the same words and picture twice, whatever the wrong cards,
  colours or order. Without a picture, the words and the right card never repeat
  together; "Detective" can still ask for 3 or 4 sides twice, with another shape.
- "Same amount" uses five different fractions in every game.
- "Same" and "=" no longer come at a fixed turn, and "Put together" and "Ten and
  more" no longer favour one card on some turns. The halfway turn in "Round it"
  still always rounds up, on purpose.
- Help messages clear once the child fills, hops or adds a cube.
- Screen-reader text no longer gives the total for ten-frame pictures, scaled
  charts, or a water level that is not printed on the jug (0, 5 and 10 are).
  One-to-one charts still give each row's count.
- Pictures in "Find it" and "Which makes it?" are larger on phones.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr346-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR346 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 54 play-lab and Visualization Lab page tests, and the native
owner package gate. The GitHub `validate` check remains responsible for release
governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR346 merges, the next pull request needs its
own admission, as before.
