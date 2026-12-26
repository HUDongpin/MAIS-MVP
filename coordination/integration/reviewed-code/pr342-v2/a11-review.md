# A11 review of pull request 342: California K-3 play labs, rebuilt on PR340

**Result: APPROVED for the exact PR342 required check.** No Critical or Important problems found. Three Minor ones remain.

I am an AI subagent (`claude-code-subagent/a11_pr342`), not a human reviewer. I did not write this change. This approval grants no merge, deployment or live authority; the owner decides whether to merge.

This is my third review. I rejected SOURCE `1de70cad` and approved SOURCE `e01b3696`. PR340 then merged first, so that approval no longer applies. This decision covers only the version below.

## Exact version and bindings (new, recomputed)

- BASE `42255b3efa42a48a25066f3991ffc4cc71c0c7cc`, still `main` on GitHub at my last check.
- SOURCE `79742087f255cc544789b1ed6a897db261fcb074`, tree `9e1d00db2f5f332cf3078e1853f2d85283a5e15c`, 19 paths, inventory digest `e8869aa1be40a621ea371828292a8722844be02ffefbac93995f42f647328387`.
- TOOLING `1a389d2976b736bc6638ad08166e2bcc0564afd4`, tree `ff257a526a2630bb69b566aa4f0236ea72c19ee1`, only parent SOURCE, 4 paths, inventory digest `09a35f54118b7a4765d7dca89dce24fbfdfc08b09c7e1b5c123de0c4efe0f892`.
- `source-checks.json` SHA-256 `444ea4a3761c884068db6c528e86351b3416a84ce1afc984b2abe35de5a77a5a`. The recorded inventory file matches mine.

## What changed since the version I approved (new)

- `45c82b5e` has exactly the same tree as `e01b3696`. `85953f89` changes one sentence of the session log.
- The change against the old BASE and the change against the new BASE differ only in that sentence. The game files are identical to those I reviewed before.
- The corrected sentence is accurate: over 20,000 seeds per game, exactly five games can still repeat a question.
- No PR342 evidence exists at TOOLING. The withdrawn `pr342-v1` records remain only in history, and the checker reads only `pr342-v2`.
- The workflow equals `expectedWorkflow(BASE workflow)`. Compared with the PR337 and PR340 gates, only pins, names, the evidence folder, test lists and counts differ. I found no loosened rule or bypass.
- The gate document matches what I found. GitHub shows `promotion-shadow-gate` and `validate` passed on the withdrawn version.
- PR340 does not change any play-lab file. The one shared component it changes, `MathText`, is used for lab formulas; none of the 446 catalog formulas contains a dollar sign, so none is affected.

## Checks run on TOOLING (new)

- Contract tests 27/27 in 161 s (limit 300 s); play-lab tests 52/52; owner package gate valid with 45 resolution checks; type-check clean; test:visualizations 225/225.
- Passed: test:components, test:source-regressions, check:imports, check:stray-types, audit:zh-hans:strict.
- Wider related tests, including PR340's math and practice tests: 380 of 382 passed. The two failures, in `threeDTopicCatalogBuilderContract.test.ts`, also fail on this BASE.
- Browser smoke test (headless Chromium, dev server, fresh clone):
  - All 11 games in three labs, with right and wrong answers: K at 375 px in the dark theme, grade 2 on desktop, grade 3 at 375 px. No page overflow or console errors.
  - Dark phone title readable; one-tap undo works; signed-in progress saved (200) and still shown after a reload.
  - Keyboard-only play, sound off, speech cancelled on leaving, a grade 3 lesson embed, a grade 4 lab without play-lab parts, guest saving and the grown-ups drawer.
  - The guest step failed once because the app's own sign-up prompt covered the page; it passed on a rerun that closed the prompt.

## Carried over from my earlier review of the identical game files

Not repeated here: all 65 games played to five stars, answer positions over 6,000 seeds per game, the "Two steps" help, stale messages in ordering, sorting and building games, title color at other widths, the ruler and screen-reader text, Simplified Chinese at 320 px, and test:signature-labs.

## Findings

Critical: none. Important: none.

Minor (known, left for a follow-up)
1. "Quick facts" asks the same fact twice in about 12% of games, "Add blocks" and "Add big" in about 1%, and two chart games very rarely. `questionKey` in `components/visualizations/kidplay/kidPlayModel.ts` also compares the wrong cards.
2. In the filling, hopping and measuring games the last help message stays until the next Done, even when it is out of date (`KidPlayStages.tsx`; from reading the code).
3. The contract tests used 161 of the allowed 300 seconds here and 191 in an earlier busy run. A slow runner could time out, which would block the merge rather than let anything through.

## Limits

- No children have tried it, and I cannot judge how appealing it is to them.
- Teacher accounts were not run. Speech was a stub. No Safari, Firefox, real phone or screen reader was used, and I made no production build.
- I did not run the Playwright end-to-end suites or the layout audit. The author's 65 layout failures on the old benches and the 52-versus-90 3D count are unverified by me.
- Test students were made-up accounts in a throwaway local database, using the repository's own "Test Guardian" consent fixture.
