# US California practice questions: math audit and fixes (2026-12-26)

Lane A04, with A18 for content QA. Branch `claude/ca-practice-math-fixes-20261226`, from `main` at `f2d7c46a5`.

## Scope

All 2,310 live California practice questions: 1,500 generated (Grades 6–12) and 810 textbook (K–12). The Practice page uses all of them; the 64 lesson pages use 487. The 105 chapter checks on the textbook routes were also read.

## How errors were detected

- **Generated bank:** every question was re-solved from its visible prompt, then compared with the stored answer, accepted answers and options.
- **Textbook items:** all 810 were read one by one: prompt, options, answer, explanation, figure.
- **Display:** 17,312 strings were rendered through the real page components and compared with their source.
- **Grading:** all 1,009 multiple-choice questions have exactly one option that the production grader accepts.

## Errors and fixes

### Display (what students saw was wrong)

| Error | Questions | Fix |
|---|---|---|
| Two prices in one sentence were read as LaTeX: "Tickets cost *8eachplusaone−time10* booking fee" | 56 | A closing `$` followed by a digit no longer ends math (`mathTextFormatting.ts`) |
| Options changed the case of symbols: πr² → πR², i → I, m → M, cos θ → Cos θ, ft → Ft | 35 | Only ordinary words are capitalized (`practiceOptionDisplayText.ts`) |
| Dot cards drew one group only: "5 apples + 3 bananas + 4 grapes, how many in all?" showed 5 dots | 3 | No dot card unless it can show every quantity (`countingDotCards.ts`) |

The price fix also repairs about 138 Arkansas strings. Dollar-delimited math in other curricula renders as before.

### Generated bank (`us-ca-math-g6-g12-generated-bank-v2-1500`)

No stored answer was wrong.

| Error | Questions | Fix |
|---|---|---|
| "−1 ÷ 2/5 = −5/2" is false as written | 21 | −1 ÷ (2/5) |
| "Mean = (19, 21, 27, 29) sum 96 ÷ 4 = 24" sets a list equal to a number | 20 | Sum = … = 96. Mean = 96 ÷ 4 = 24. |
| Adjacent signs: "9 + -9 + -4", "(-6 + -2)" | 15 | 9 − 9 − 4; (-6 + (-2)) |
| 120° sector area accepts only 314/3 or 314/75, although π ≈ 3.14 | 5 | Also accept 104.67, 104.7 and 4.19, 4.187 |

### Textbook items (`ccss-textbook-practice-v1`, and its `source.json`)

| Item | Error → fix |
|---|---|
| area-triangles-q02 | "Half of the bounding rectangle" fails for obtuse triangles → same base and height |
| rational-expressions-q01 | x ≠ −2 missing |
| geometric-series-q02 | r ≠ 1 missing |
| periodic-models-q01 | Amplitude is A only when A > 0 |
| complex-solutions-q02 | Conjugate roots need real coefficients |
| coordinate-proofs-q01, q02 | Vertical lines have no slope |
| matrix-transformations-q03 | A negative determinant includes a reflection; it need not be only one |
| gcf-lcm-q01 | "6 divides both" does not show it is the greatest |
| cross-sections-q03 | "Three edges form a triangle" → the cut crosses three faces |
| compose-shapes-q01 | Not every pair of matching triangles makes a square |
| polygons-coordinate-q03, trig-identities-q02, similarity-proofs-q02, triangle-area-sine-q03 | Prompt relied on the previous question ("that rectangle", "this identity") → self-contained |

## Open items

- **Independent re-review:** 20 textbook items changed. Review digests were not re-signed. `audit-us-ca-ccss-textbook-k5-independent.mjs` passes on `main` and now reports three unreviewed items: `compose-2d-q02`, `shape-hierarchy-q03`, `compare-decimals-q03`. The other digest audits already failed on `main`.
- **Do not re-run `build-ccss-practice-pack.mjs` as is.** Its source lacks the nine reviewed data displays, so it overwrites them with older text.
- **Not changed (style, not math):** "1x", "(x − 0)", "1 units", repeated equalities such as "1/9 = 1/9", and very short explanations.
- **Chapter checks:** all 105 answers are correct. Two explanations in `ccss-textbook-claude-v1` write "=" for a rounded value (8.33, 4.33). Left alone because the CA004 review covers that file's lessons.

## Regression test

`components/practice/californiaPracticeMath.test.ts` checks the whole live bank: explanation arithmetic, one correct option, prices, option case and dot cards. Four of its five tests fail on the old code; the fifth (one correct option) already held.

## Second pass (2026-12-26): remaining errors and graphs

### Math

A separately written solver re-solved all 1,500 generated questions from their prompts: no mismatch, and no two options with the same value. All 810 textbook items were read again.

| Item | Error → fix |
|---|---|
| compare-decimals-q03 | "To compare decimals, look at the tenths first" is false for 1.2 and 0.9 → limited to equal whole-number parts |
| compose-2d-q02, shape-hierarchy-q03 | A second option was also correct → replaced, with the same text as PR 338 |
| circle-pi-q02 | Stored answer 31 for 31.4 → 31.4, same as PR 338 |
| function-notation-q03 | "The integers (counting numbers)" → the counting numbers, same as PR 338 |

### Graphs

Before: 9 of 2,310 questions had a figure. Now: 1,347 (896 generated, 451 textbook). The 359 textbook questions without one were listed and read again; they are arithmetic, algebra steps, vocabulary, or questions where the figure would be the answer. The 604 generated questions without one were grouped by template and judged the same way: equations, conversions, function values, discriminants, logarithms and probability or statistics facts.

- **Rule:** a question gets a figure when it is about a shape, angle, coordinates, graph, plotted data, number-line position, clock, or a counting or fraction model. Plain arithmetic, algebraic manipulation and vocabulary do not.
- **No answers given away:** unknown measures are drawn as "?". Some graphs, such as a parabola in a vertex question, can be read for the answer, as in class.
- **Where:** `data/usCaliforniaPracticeGraphs.ts` (what to draw), `lib/figureScenes.ts` (how), and a new validated `scene` figure kind. The question packs are not used, because they carry review digests.
- **Scatter plots:** the points are illustrative, but their least-squares line is exactly the line in the question.

### Checks

- `components/practice/californiaPracticeGraphs.test.ts` measures the finished drawings and compares them with the prompts: curves, points, angles, side ratios, scale factors, data values, clock hands.
- Every textbook figure and up to three per generated template were viewed in light mode, and a sample in dark mode. The production build passes.
- In the running app, on the final state: the API returned all 2,310 questions with the expected figure, and the Practice page rendered 195 different questions (15 per grade, desktop and phone widths) correctly with no page errors. The demo student is fixed to Grade 1, so other grades were shown by changing the grade in the page's question request. All 64 lesson pages were checked just before the last 104 generated figures were added.
