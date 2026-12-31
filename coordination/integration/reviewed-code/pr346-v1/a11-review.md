# PR346 independent A11 review (code and architecture)

The reviewer is an AI subagent (`claude-code-subagent/a11_pr346`), not a human. It did not write the change. It grants no merge, deployment or live authority.

**Result: APPROVED for the exact PR346 required check.** There is no Critical or Important finding, and there are 5 Minor ones. The approval covers only the versions below.

## Versions and bindings

I recomputed the inventories with my own code as well as the gate's.

- BASE: `3eee9e09f5e5edcd8ea8d71be6972b4052946f8f`
- SOURCE: `d40780502fda5a6f469ba6a8cb54b586db22a510`, tree `9219d73a223fa9252cc99711c2bb338431f8aa54`
- TOOLING: `9dc117f7188d0e499d228037cdc75709213a3094`, tree `d704f80baf0e31d635e3bbdc208fb1660cbe5696`
- Source inventory digest (6 files): `75be7567a185857b84e05f4fb9431ad6957fcb079875bd5bdb1280ac5a8d0167`
- Tooling inventory digest (4 files): `4dd086e47b0c3e32fffa4da12f33ce4afe59a2c8e616352e02acdc3188b84932`
- Recorded checks, raw SHA-256: `5a74b84de571493955e09cb858a012efe941ad9d46097176d1285cadefdc9d77`

All pinned parents, trees, file lists and ancestors match. The recorded source inventory equals mine. Repeating the merge of BASE gives the SOURCE tree exactly, and PR344 shares no file with this change.

## Earlier findings

My review of the earlier version, SOURCE `f111deae869902b41aa01385fa188e0f9a38addb`, would have rejected it.

- **Jug answer spoken at 1 to 4 liters (Important): fixed.** The text now counts lines from the printed 5. In 15,000 simulated jug rounds, no unprinted answer was spoken in English, Traditional or Simplified Chinese. The test now covers every unprinted level and fails on the old text.
- **Repeated questions (Minor): fixed.** "Same amount" uses five different fractions. In 3,000 games of every game, my own check found no repeated words and picture, and no repeated words and right card where there is no picture. The new test fails on the old model, and when the bar-order rule is removed.
- **No automated test for the screen changes, and off-centre blocks (Minor): unchanged.** See findings 1 and 2.

## Findings (all Minor)

1. The basket labels, larger pictures and clearing of help messages (`KidPlayStages.tsx`) have no automated test. They worked in the browser.
2. Block pictures sit left of centre on wide "Find it" cards (`KidPlayPicture.tsx`, line 140). This is cosmetic.
3. The session log says the jug text no longer gives the total, without the exception for 5 and 10, which are printed on the jug. The gate document states it correctly.
4. "How many squares fill it?" can show 2 rows of 3 and then 3 rows of 2 in one game (494 of 3,000 games). The pictures differ, so the claim holds, but the answer is 6 both times.
5. Removing the rule in `questionKey` that ignores the order of compared numbers fails no test. My check found no such repeat, so nothing is wrong today.

## Gate

- Apart from pinned values, names, file lists, comments and the selector it precedes, the checker has the same rules as PR342.
- Against PR344 it also differs in its test suite (play-lab instead of practice) and in using the original shared inventory reader. No rule is loosened.
- The gate's tests differ from PR342 only in matching values and example files. They name fewer earlier admissions than PR344's, but the exact workflow comparison still protects all of them.
- The workflow equals `expectedWorkflow(BASE workflow)`. It adds one selector branch, one allowed mode and two steps. Every earlier branch, mode and step remains.
- I found the gate document accurate.

## Checks run on this TOOLING (new results)

| Check | Result |
|---|---|
| Contract tests | 27 of 27 passed |
| Play-lab tests (three files) | 54 of 54 passed |
| Owner package gate | valid, 45 resolution checks, no errors |
| Type check | passed |
| `test:components` | 989 of 989 passed |
| `test:visualizations` | 255 of 255 passed |
| `audit:zh-hans:strict` | passed |

The first three match the recorded counts. I made short trial edits to game files in my own clone while the first type check, component, visualization and language runs may still have been going, so I repeated all four on the restored files. They passed again with the same counts.

Browser, on a local development server in English:

- Liters and the grade 3 chart (two games each), "Same amount" and "Which is more?" at 320, 390 and 1280 px.
- The grade 1 chart at 320 and 1280 px; "Ten and more" and "Find it" (teen numbers) at 320 and 390 px.
- Every game reached five stars, with no page error and no sideways overflow. Each picture's accessible label matched the expected text. I looked at 10 of these screenshots.

## Carried over from the earlier version

These were not repeated. `KidPlayStages.tsx` and `KidPlayPicture.tsx` have not changed since that version.

- "Sort", "Which makes it?" and "Compare" (tens) at 320, 390 and 1280 px, and "Find it" at 1280 px
- "Build it", "Frog hops", "Cube train", "Fill the ten", "Flat or solid" and "Shape families", each at one or two widths
- Basket labels stayed inside their baskets, and help messages cleared on the next tap in fill, hop, measure and build

## Not checked

- A real screen reader, a real phone or spoken audio
- Chinese layouts in the browser
- The gate's `select` and `check` commands on the real evidence commit, which does not exist yet; the contract tests cover them with synthetic commits
- The production build and the GitHub checks
