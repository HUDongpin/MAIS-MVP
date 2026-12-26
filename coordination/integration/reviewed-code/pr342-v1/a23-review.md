# A23 review of PR342: California K-3 play labs (second review)

**Result: APPROVED for the exact PR342 required check.** I found no Critical or Important problem. Six Minor ones are listed below.

Reviewer: `claude-code-subagent/a23_pr342`. I am an AI subagent, not a human reviewer, and I did not write this change. This approval grants no live, preview, deployment or content authority.

This replaces my first review, which rejected SOURCE `1de70cad8` with TOOLING `1195087c2`. That review is superseded and must not be used as evidence for this version.

## Bindings I recomputed

| Item | Value |
|---|---|
| BASE | `7f561fec10ec5e540872a50f30dea3493f1b08e7`; still `main` on GitHub at the end of my review |
| SOURCE | `e01b3696a7650f13b400f6c2cc15304bc84bce65`, parents `21128a74e39726337b8ba516a8fba303ddbaf1eb` and BASE |
| SOURCE tree | `5ebf4c80cfefec2008da383fea26270f9cdf21fb`; re-merging the two parents gives the same tree |
| TOOLING | `2234ece0c5cf71b07ca988ef978433a25752ac8b`, only parent SOURCE, tree `84b8d394fd40cc5131950e9a7796e1d289abdc60` |
| Source inventory digest | `0cc3ef3de68a3b08bed0a6f9cd575250fb2438182c449215fe760314f2c327f3` (19 files; I hashed each blob separately) |
| Tooling inventory digest | `05e2cc696ff57a36456c4b033f4ff8f9612c9e4757f32fb5bb9927dcefd33d6a` (4 files) |
| source-checks.json SHA-256 | `1afc91770c35d09731b37a23b9b3520a3e90384e2bb9a379b46f8d50c3d8b9af` |

These match the pins and the supplied files.

## My first findings, checked again

| Finding | Now |
|---|---|
| I1: right answer always on one card in three games | Fixed. Over a play, no game puts the answer on one card more than 59% of the time. |
| I2: "Two steps" help pointed at a wrong answer | Fixed. The last number was the answer in all 10,000 rounds, and I saw it in the app. |
| I3: old BASE | Fixed. |
| M1: inch and centimeter drawn the same size | Fixed. Centimeters are now drawn shorter. They are not to true scale. |
| M2 to M5: "how many more", rounding words, Chinese rounding term, area unit | Fixed in all three languages where they apply. |
| M6: screen-reader text gave away answers | Fixed for shape names and clocks. The water level still gives its number (see 5 below). |
| M7: crash on unusual fractions | Fixed. |
| M8: hop count spoken wrongly | Fixed in the code. I did not listen to it. |

From the other reviewer's list, I confirmed in the app that the title is readable on dark phones, that one tap takes back an extra block (9, 10, back to 9), and that the old "You have 9" message clears. Repeated questions are only partly fixed (see 2 below).

## Findings

### Critical

None.

### Important

None.

### Minor

1. **Basket labels spill over on phones.** `components/visualizations/kidplay/KidPlayStages.tsx:295`. In the last round of Kindergarten "Sort", three labels do not fit below about 640 px. Words are cut ("flower", "acorns") and labels overlap. At 360 px and wider each basket's picture stays at least 80% visible. At 320 px words shrink to pieces such as "coo" and a picture can be partly cut off. The round can still be finished and the answer is right. Fix this next.
2. **Some questions can still repeat in one play.** `kidPlayModel.ts:1253`. The check counts a question as new if its wrong cards or colors differ. The same sum came up twice in 10.5% of "Quick facts" plays, 1.7% of "Add blocks" and 1.2% of "Add big". The same picture question repeated in 16.7% of "Longest" and 13.2% of "Flat or solid". So "no game repeats a question" in the session log (line 13) is overstated.
3. **Fixed answer order in Grade 1 "Which is more?".** `kidPlayModel.ts:699`. The answers are always `<`, `>`, `=`, `>`, `<`. In Kindergarten "Who has more?" (line 324) the third answer is always "Same". My first review missed this. No single card wins, so it is much weaker than I1.
4. **Some "not yet" messages can still go stale.** `KidPlayStages.tsx:166,404`. "Too short! Add more cubes." stays after the child adds cubes. The paint and hop games behave the same way.
5. **Screen-reader text still states some answers.** `kidPlayDescribe.ts:58,93`. This affects the water level and pictures described by their total, such as "14 shells".
6. **Small pictures on phones.** Cards in "Find it" and "Which makes it?" are small at 390 px but can be read.

## The gate

- Compared with PR337, only names, pins, file lists, workflow anchors and the test list and count differ. I found no loosened rule or bypass.
- PR338 pinned a file count and allowed areas. This gate pins the exact file list, which is stricter.
- The workflow change is exactly the expected insertion, and earlier steps are unchanged.
- All permission flags are false.
- The gate document is accurate. The session log is accurate apart from the repeat claim in finding 2.

## What I ran and saw

- **Maths:** my own script read answers from the drawings and question text for all 65 games and 195,000 rounds. It found no wrong marked answer, no second right card and no mismatch between picture, question and praise.
- **Blocks and clocks:** about 895,000 simulated block taps kept the right total. All 720 clock descriptions were right.
- **Wording:** I read all changed English, Traditional and Simplified Chinese text and found no wrong meaning.
- **Tests:** 27 of 27 contract tests and 52 of 52 play-lab tests passed.
- **Phone, dark mode (390 px):** I played all 65 games to five stars, 325 rounds, with no page or console errors and no sideways scrolling.
- **Desktop and Chinese:** I also played 9 topics on desktop, 2 in Traditional Chinese and 2 in Simplified Chinese on a phone.
- **Lesson page:** a Grade 1 lesson showed its play lab.
- **Session header:** the seeded California student's load and save requests carried their own id and returned 200, and the lab was stored. A missing or wrong id returned 409. A guest sent no session requests.
- **Scope:** no API, permission, dependency, lock, credential or deployment file changed, apart from the CI workflow. Hong Kong Grades 1 and 2, Mainland Grade 3 and US Grade 4 showed no play labs.

One early browser run failed because my script clicked the page header by mistake. It passed after I fixed the script.

## What I did not check

- No children have tried the games, and I did not listen to real speech.
- I did not test real phones, tablets or browsers other than Chromium.
- I checked 320 px only for the "Sort" game.
- I did not run the owner package gate, type check, production build, full regression suite or layout audit. I did not verify the author's reported failures there or the "Take off" timeout.
