# PR 340 independent A11 review (QA and regression)

**Result: approved-for-exact-pr340-required-check.**

I am an AI subagent, identity `claude-code-subagent/a11_pr340`, not a human. I did not write this change. This approval covers only the exact commits below for the `promotion-shadow-gate` check. It grants no merge, deployment, preview or live authority.

It supersedes my earlier rejection of SOURCE `fb5e56710cdf6519cad32ec0825833bd9e0863c8` with TOOLING `70a48bc39aafb1749b51da93fc099e502a4f22dc`. I rejected those because `npm run audit:us-math-items`, a step of the required `validate` job, could not read 30 simplified prompts. The new SOURCE fixes the audit's solvers without changing its baseline, and the audit now passes.

## Bindings recomputed

- BASE `7f561fec10ec5e540872a50f30dea3493f1b08e7`
- SOURCE `b5e8d2494f47fb3404d24c7bf69f47c9cda6d5d0`, tree `ca9d2dffaca262036ecc3be3bb423b0534ef689b`
- TOOLING `af9797c072124766882660ccf79ee3eddc0b49ba`, only parent SOURCE
- Source inventory digest (25 files): `71c8973ecb6d284cd5c5dad904a58848e61929302a6bd8ed6a19baec64086595`
- Tooling inventory digest (4 files): `742c6f55442cc85595bb2e2167c72b1cbd8e08660718d506ad37fdab74571e15`
- SHA-256 of `source-checks.json`: `9d7803243c99778becf61af7f83577ba8fec3007abc1fb73fa486aa904bed08b`

My own implementation, the PR 338 inventory reader now used by the checker, and the original reader all give the same two inventory digests. The recorded inventory equals mine, the pinned parents match, and the workflow equals `expectedWorkflow(BASE)`.

## Findings

**Critical:** none. **Important:** none.

**Minor (not blocking)**

1. `us-ca-g6-g12-v2-s4-c01-q38`: the 61° and 96° labels are stacked in a narrow triangle, so 96° sits away from its angle. The angles are drawn correctly. The audit record lists this.
2. `components/practice/californiaPracticeGraphs.test.ts` does not notice swapped leg labels on the tan A triangles (`data/usCaliforniaPracticeGraphs.ts`, tan A rule). The labels are right in the samples I viewed.
3. Some figures can be read for the answer: parabola vertex and maximum, sine amplitude and period, the roots of one quadratic, the dice-sum table, and the marks in `constructions-q02`. This is ordinary classroom use and I do not think it should block. The parabola case is disclosed in the gate doc.
4. Figures make Grade 8 question data about 1 MB larger before compression (about 19 KB to 74 KB compressed). The audit record lists the size before compression.
5. The promotion check does not run `audit:us-math-items`, so on its own it would not have caught the earlier failure. The required `validate` job does.

## Re-run on the new commits

**Audit solvers (`431a2ad86`)**
- The audit exits 0 on BASE and TOOLING with identical full reports: 1,500 of 1,500 independently verified. The provenance baseline file is unchanged.
- The new solvers on unchanged BASE data also give an identical report, so no row in any audited bank changed status.
- I corrupted the answers of all 30 simplified questions in a disposable clone. The audit exited 1 and reported all 30 as P0 wrong answers.
- I read all eight changed patterns and found no loose match.

**Merge (`498a5db43`)**
- A fresh `git merge-tree` of its parents gives the committed tree.
- No file changed only by PR 338 differs from BASE. The shared files keep all four textbook corrections of PR 338.
- All 2,310 live questions equal the ones I reviewed before, except the figures of `counting-ten-frame-q01` and `scaled-graphs-q01`. The source, distractor and generated-bank files are byte-identical to the earlier SOURCE.
- 22 textbook items now differ from BASE instead of 26, because PR 338 already brought four of them.
- Textbook pack and source agree except for the same nine data-display items as on BASE.

**Figures and labels (`b5e8d2494`)**
- I rendered both redrawn figures in light and dark mode. They show 10 counters in a 2 by 5 frame and a row of 4 symbols, and their text alternatives no longer state the answer.
- All 1,347 figures pass validation and are unchanged by normalization. The position check of all 896 generated figures again flags only Minor 1 (sector and Venn figures are checked by label only).
- Completing one-language labels changes no live figure.

**Gate**
- In disposable repositories built on the real tooling commit, the valid pull request and merge were accepted and all 16 invalid cases were rejected.

**Gate document**
- I confirmed its counts: 24 against 20 and 26 against 21 unreviewed inputs, 184 of 336 K-5 items with a figure attached in code, the K-5 independent audit failing on BASE and passing here, and the S6 digest that was valid on BASE. I found nothing inaccurate in what I checked.

| Command (disposable clone of TOOLING) | Result |
|---|---|
| Six PRACTICE_TESTS files | 41 of 41 pass |
| Contract tests | 27 of 27 pass |
| `scripts/release-package-gate.mjs --json` | valid, 45 resolution checks |
| `npm run type-check` | exit 0 |
| `npm run audit:us-math-items` | exit 0 |

**GitHub, read only:** both CI runs on this exact SOURCE succeeded. In the pull request run (51905274751) I saw every step of `validate` pass, including release governance, component tests, question bank, visualizations and the production build. `promotion-shadow-gate` fails there, as expected before an admission exists. I did not repeat the slow `validate` steps locally.

## Carried over from the earlier review

The live question text and answers are unchanged, and so is every figure except the two above. The shared display files are also unchanged apart from the label completion. I therefore did not repeat this work:
- My own solver matched all 1,500 generated answers, with exactly one correct option each.
- I read every textbook item changed by PR 340.
- I viewed all 451 textbook figures (two since redrawn and viewed again), 132 generated figures, and 31 in dark mode.
- I compared display behaviour over the text exported by the `data` modules for all curricula: 79 math-text strings, 145 options and 12 dot-card questions changed, all improvements.
- I ran the new regression tests against the old code and saw them fail there.

Not done: I did not run the app in a browser or build it locally.
