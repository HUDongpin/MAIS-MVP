# A11 review of pull request 342: California K-3 play labs, rebuilt on PR343

**Result: APPROVED for the exact PR342 required check.** No Critical or Important problems found. Three known Minor ones remain.

I am an AI subagent (`claude-code-subagent/a11_pr342`), not a human reviewer. I did not write this change. This approval grants no merge, deployment or live authority; the owner decides whether to merge.

This is my fourth review. I rejected SOURCE `1de70cad`, then approved `e01b3696` and `79742087`. PR340 and then PR343 merged first, so neither approval applies any more. This decision covers only the version below.

## Exact version and bindings (new, recomputed)

- BASE `f07fdf27cfc04a75c06553e60b7e289e52664cf2`, still `main` on GitHub at my last check.
- SOURCE `00eb56ccc582510c728d63f7ccb39ec6a01e5d8a`, tree `e3959b50345c852dab85f7a62572d0f9a4df7083`, 19 paths, inventory digest `e8869aa1be40a621ea371828292a8722844be02ffefbac93995f42f647328387` (the same as last time, because the 19 files are the same before and after).
- TOOLING `c7b0a48e5dce3ac0cd98807210fc049131fddd98`, tree `1ee7a4d6bbdae7373b0c149b448a280c43114030`, only parent SOURCE, 4 paths, inventory digest `d0c0d947385d9be74ab58d5b19839d92f4fbd97098da62671e1159c2fff29ad1`.
- `source-checks.json` SHA-256 `d9ac3ca12e5396aed23639e5ead07d0e9684bba3588c68dd52def41edb8dbc69`. The recorded inventory file matches mine.

## What changed since the version I approved (new)

- `51f6a533` has exactly the same tree as `79742087`. The change against the old BASE and the change against the new BASE are byte-identical, index lines included.
- No PR342 evidence exists at TOOLING. The withdrawn v1 and v2 records remain only in history, and the checker reads only `pr342-v3`.
- The workflow equals `expectedWorkflow(BASE workflow)`. Compared with the last version and the PR343 gate, only pins, names, the evidence folder, test lists and counts differ. I found no loosened rule or bypass. The gate document matches what I found.
- PR343 changes California lesson and practice text, audit records and its own gate. It changes no application code and no play-lab file.

## Checks run on TOOLING (new)

- Contract tests 27/27 in 162 s (limit 300 s); play-lab tests 52/52; owner package gate valid with 45 resolution checks; type-check clean; test:visualizations 225/225.
- Passed: test:components, test:source-regressions, check:imports, check:stray-types, audit:zh-hans:strict, and 372 of 372 wider related tests.
- Short browser smoke test (headless Chromium, dev server, fresh clone): all five games in one K lab on desktop and one grade 3 lab at 375 px, with right and wrong answers; signed-in progress saved (200), with the K lab still marked done after a reload; one game in a grade 3 lesson; and a grade 4 lab without play-lab parts. No console errors, and no page overflow in the two play labs.

## Carried over from my earlier reviews of the identical game files

Not repeated here: all 65 games played to five stars, answer positions and repeat rates, the "Two steps" help, one-tap undo, stale messages, dark-theme titles, the ruler and screen-reader text, keyboard-only play, sound off and speech stopping on exit, guest saving, the grown-ups drawer, Simplified Chinese at 320 px, and test:signature-labs. Two tests in `threeDTopicCatalogBuilderContract.test.ts` failed on every earlier version and on each BASE I tried; I did not rerun that file this time.

## Findings

Critical: none. Important: none.

Minor (known, left for a follow-up)
1. "Quick facts" asks the same fact twice in about 12% of games, "Add blocks" and "Add big" in about 1%, and two chart games very rarely. `questionKey` in `components/visualizations/kidplay/kidPlayModel.ts` also compares the wrong cards.
2. In the filling, hopping and measuring games the last help message stays until the next Done, even when it is out of date (`KidPlayStages.tsx`; from reading the code).
3. The contract tests used 162 of the allowed 300 seconds here and 191 in an earlier busy run. A slow runner could time out, which would block the merge rather than let anything through.

## Limits

- No children have tried it, and I cannot judge how appealing it is to them.
- Teacher accounts were not run. Speech was a stub. No Safari, Firefox, real phone or screen reader was used, and I made no production build.
- I did not run the Playwright end-to-end suites or the layout audit. The author's 65 layout failures on the old benches and the 52-versus-90 3D count are unverified by me.
- Test students were made-up accounts in a throwaway local database, using the repository's own "Test Guardian" consent fixture.
