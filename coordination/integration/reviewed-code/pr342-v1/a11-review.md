# A11 review of pull request 342: California K-3 play labs

**Result: APPROVED for the exact PR342 required check.** No Critical or Important problems found; three Minor ones are listed below.

I am an AI subagent (`claude-code-subagent/a11_pr342`), not a human reviewer. I did not write this change. This approval grants no merge, deployment or live authority; the owner decides whether to merge.

This replaces my first review, which rejected SOURCE `1de70cad` with TOOLING `1195087c`. That review is superseded and is not evidence for this version. The gate document describes it accurately.

## Exact version and bindings (recomputed)

- BASE `7f561fec10ec5e540872a50f30dea3493f1b08e7`, which was `main` on GitHub when I finished.
- SOURCE `e01b3696a7650f13b400f6c2cc15304bc84bce65`, tree `5ebf4c80cfefec2008da383fea26270f9cdf21fb`. Every listed parent matches. 19 paths, inventory digest `0cc3ef3de68a3b08bed0a6f9cd575250fb2438182c449215fe760314f2c327f3`.
- Merging BASE changed nothing in the branch's own diff.
- TOOLING `2234ece0c5cf71b07ca988ef978433a25752ac8b`, tree `84b8d394fd40cc5131950e9a7796e1d289abdc60`, only parent SOURCE. 4 paths, inventory digest `05e2cc696ff57a36456c4b033f4ff8f9612c9e4757f32fb5bb9927dcefd33d6a`.
- `source-checks.json` SHA-256 `1afc91770c35d09731b37a23b9b3520a3e90384e2bb9a379b46f8d50c3d8b9af`. The recorded inventory file matches mine.
- The workflow equals `expectedWorkflow(BASE workflow)`. Compared with the PR337 gate, only pins, names, test lists and counts differ. I found no loosened rule or bypass.

## My first findings, checked again

1. Answer position: fixed. Over 6,000 seeds per game, no card in a three-card game is right more than 44% of the time. Two steps, Add blocks and Square rows no longer have a fixed place.
2. Dark phone title: fixed. The title is dark on the white panel at 375 and 639 px, and white on the dark card at 640 and 1280 px.
3. Other position habits (Area, Walk around, Ten more): fixed by the same change.
4. Repeated questions: fixed in "On the line" and "Bigger number"; one case is left, see Minor 1.
5. Undo after ten ones snap together: fixed. 20 went back to 19 with one tap, and so on down to the target. It also works across hundreds.
6. Stale "Not yet" message: fixed in the ordering, sorting and building games.

I also checked the "Two steps" help: its last number equalled the answer in every round over 3,000 seeds, and in the browser. The centimeter ruler reads clearly. Descriptions of shapes and clocks no longer say the answer's name.

## Checks run

- Contract tests 27/27, twice: 191 s on a busy machine, 110 s on a quiet one (CI limit 300 s).
- Play-lab tests 52/52; owner package gate valid with 45 resolution checks; type-check clean; test:visualizations 225/225.
- Passed: test:components, test:signature-labs, test:source-regressions, check:imports, check:stray-types, audit:zh-hans:strict.
- Wider related tests: 347 of 349 passed, including all 28 in `math-diagram-coverage.test.ts`. The two failures, in `threeDTopicCatalogBuilderContract.test.ts`, also fail on BASE.
- Browser (headless Chromium, dev server, disposable clone): all 65 games reached five stars with right and wrong answers. K and grade 3 ran at 375 px, grades 1 and 2 on desktop. No page overflow and no console errors in the completed runs.
- Also seen working: the grown-ups drawer, guest saving, signed-in saving with the account header, a grade 3 lesson embed, Simplified Chinese at 320 px, and a grade 4 lab with no play-lab parts.
- One thing went wrong: the first grade 1 and grade 2 runs both timed out waiting for a lab to appear, at about the same time and under heavy load. Eight later loads of the grade 2 labs worked, and full reruns of both grades passed. I did not prove the cause.

## Findings

Critical: none. Important: none.

Minor
1. "Quick facts" still asks the same fact twice in about 12% of games, never back to back; "Add blocks" and "Add big" do so in about 1%. `questionKey` (`components/visualizations/kidplay/kidPlayModel.ts`) compares the wrong cards too, so it misses these. The session log's "no game repeats a question" is therefore slightly too strong.
2. In the filling, hopping and measuring games the last help message stays until the next Done, so "Too short! Add more cubes" can remain after enough cubes are added (`KidPlayStages.tsx`; these stages do not call `onStep`). From reading the code.
3. The contract tests took 191 of the allowed 300 seconds on a busy machine. A slow CI runner could time out. That would block the merge, not let anything through.

## Limits

- No children have tried it, and I cannot judge how appealing it is to them.
- Teacher accounts were not run. Speech was a stub, so real voices were not heard. No Safari, Firefox, real phone or screen reader was used, and no production build was made.
- I did not run the Playwright end-to-end suites or the layout audit. The author's 65 layout failures on the old benches and the 52-versus-90 3D count are unverified by me.
- Keyboard-only play, sound off and speech stopping on exit were tested on the superseded version, not repeated here.
- Test students were made-up accounts in a throwaway local database, using the repository's own "Test Guardian" consent fixture.
