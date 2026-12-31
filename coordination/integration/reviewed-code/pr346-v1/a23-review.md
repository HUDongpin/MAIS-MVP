# PR346 — A23 review: content correctness and promotion integrity

**Result: APPROVED for the exact PR346 required check.** I found no Critical or Important problem in this version. This approval covers only the versions named below.

I am an AI subagent (`claude-code-subagent/a23_pr346`), not a human. I did not write this change. I grant no merge, deployment, content or live authority; the owner decides whether to merge.

## Versions and bindings

I recomputed every value below with my own code, and they match the checker and the recorded files.

| Item | Value |
| --- | --- |
| BASE | `3eee9e09f5e5edcd8ea8d71be6972b4052946f8f` |
| SOURCE | `d40780502fda5a6f469ba6a8cb54b586db22a510` |
| SOURCE tree | `9219d73a223fa9252cc99711c2bb338431f8aa54` |
| TOOLING | `9dc117f7188d0e499d228037cdc75709213a3094` |
| TOOLING tree | `d704f80baf0e31d635e3bbdc208fb1660cbe5696` |
| Source inventory digest (6 files) | `75be7567a185857b84e05f4fb9431ad6957fcb079875bd5bdb1280ac5a8d0167` |
| Tooling inventory digest (4 files) | `4dd086e47b0c3e32fffa4da12f33ce4afe59a2c8e616352e02acdc3188b84932` |
| SHA-256 of `source-checks.json` | `5a74b84de571493955e09cb858a012efe941ad9d46097176d1285cadefdc9d77` |

The commit parents match the pinned list. Merging BASE into the branch again gives exactly the SOURCE tree. PR344 changes none of the six source files.

## Earlier findings, now fixed

I would have rejected the version at `f111deae8`. Its three findings are resolved:

- **Repeated question (Important).** Grade 3 "Which is more?" asked about the same two fractions twice in about 1 play in 5. In 10,000 plays of each game, my own check now finds no repeat in any game.
- **Jug text gave the answer at 1 to 4 liters (Minor).** It now counts up or down from the printed 5. No sentence for an unprinted level contains the answer, in any of the three languages.
- **Jug text did not say what a line is worth (Minor).** It now says that each line is one liter.

"Same amount" used five different fractions in all 10,000 plays.

## New checks on this version

| Check | Result |
| --- | --- |
| My own solver, without the project's test helpers: 65 games, 10,000 seeds each, 3,250,000 rounds | Every choice round has one right answer, and it is the marked one. Hands-on rounds can be finished. Praise sentences and sums are true. |
| Planted errors in two games | Both caught |
| The gate document's repeat claims, tested word for word | True in all plays |
| Predictability, per game and turn | No card position is right more than 60% of the time, except the "Round it" halfway turn, which is documented and whose prompt says to round up |
| Jug levels 1 to 10 against the drawing, in English, Traditional and Simplified Chinese | All correct and easy to understand |
| Ten frames, scaled charts and ten-and-ones blocks against the drawing | All match |
| Contract tests on TOOLING | 27 of 27 pass |
| Play-lab and page tests on TOOLING | 54 of 54 pass |
| Owner package gate on TOOLING | Valid, no errors, 45 resolution checks |
| Browser at 390 px, English: all 65 games to five stars, wrong tries first | 325 rounds, 571 wrong tries; no page errors, cut-off text or stale hints |
| Browser at 390 px, 14 changed games in each Chinese script | 140 rounds, no problems |
| Browser at 320 px, the same 14 games in English | 70 rounds, no problems |
| Screen-reader labels in those browser runs | All 304 picture labels match the expected text. I also looked at 7 screenshots. |

## Promotion integrity

- **Rules:** compared with the pr342 and pr344 checkers and tests, only pinned values, names, paths and counts differ. I found no loosened rule or bypass. The workflow change only adds the PR346 branch and steps ahead of PR344.
- **Reuse:** I built test evidence and ran the real selector. A complete set passed, both for the pull request and for the correct merge. The admissions and both reviews from pr341, pr342 and pr344 were all refused, even with matching hashes regenerated. Evidence naming the first, unpublished PR346 tooling was also refused.
- **Other refusals seen:** squash merge, swapped merge parents, wrong PR number, moved base, an extra evidence file, a review that allows live use, and each permission flag set to true.
- **Permissions:** all permission flags are false.
- **History:** no earlier record or checker is changed.
- **Documents:** the gate document and session log are accurate.

## Findings

None open. One note that needs no change: some turns share the same words with a different picture, such as "Find the shape with 3 sides!" with two different triangles. The gate document says so.

## Carried over from my earlier review of `f111deae8`

- Reading of the changed text other than the jug sentences, which has not changed since.
- Browser checks of five basket and picture-card games at 360 and 820 px. The layout files have not changed since.
- The gate comparison with pr341.

## Not checked

- No real screen reader, speech, physical phone, Safari or Firefox.
- Taps on circle slices, and a few others, were sent as click events instead of pointer clicks.
- I did not run a type check, a production build or the full regression suite. The GitHub `validate` check covers these.
- I ran the selector on test evidence, but not the full `check` command on the final evidence commit, which does not exist yet.
