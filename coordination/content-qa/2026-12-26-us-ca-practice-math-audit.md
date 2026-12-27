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

- **Independent re-review:** done for the seven K–5 items that `audit-us-ca-ccss-textbook-k5-independent.mjs` bound to older wording (see "K–5 re-review" below); that audit passes again, 336 of 336. The other digest audits already failed on `main` and were not re-signed.
- **Do not re-run `build-ccss-practice-pack.mjs` as is.** Its source lacks the nine reviewed data displays, so it overwrites them with older text.
- **Not changed (style, not math):** "1 units", repeated equalities such as "1/9 = 1/9", and very short explanations.
- **Chapter checks:** all 105 answers are correct. Two explanations in `ccss-textbook-claude-v1` wrote "=" for a rounded value (8.33, 4.33); now "≈". The CA004 records are frozen evidence for PR 308 and were not edited.

## Regression test

`components/practice/californiaPracticeMath.test.ts` checks the whole live bank: explanation arithmetic, one correct option, prices, option case and dot cards. Five of its six tests fail on the old code; the sixth (one correct option) already held.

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

Before: 9 of 2,310 questions had a figure. Now: 1,347 (896 generated, 451 textbook; the third pass swapped three figures out and three in). The 359 textbook questions without one were listed and read again; they are arithmetic, algebra steps, vocabulary, or questions where the figure would be the answer. The 604 generated questions without one were grouped by template and judged the same way: equations, conversions, function values, discriminants, logarithms and probability or statistics facts.

- **Rule:** a question gets a figure when it is about a shape, angle, coordinates, graph, plotted data, number-line position, clock, or a counting or fraction model. Plain arithmetic, algebraic manipulation and vocabulary do not.
- **No answers given away:** unknown measures are drawn as "?". Some graphs, such as a parabola in a vertex question, can be read for the answer, as in class.
- **Where:** `data/usCaliforniaPracticeGraphs.ts` (what to draw), `lib/figureScenes.ts` (how), and a new validated `scene` figure kind. The question packs are not used, because they carry review digests.
- **Scatter plots:** the points are illustrative, but their least-squares line is exactly the line in the question.

### Checks

- `components/practice/californiaPracticeGraphs.test.ts` measures the finished drawings and compares them with the prompts: curves, points, angles, side ratios, scale factors, data values, clock hands.
- Every textbook figure and up to three per generated template were viewed in light mode, and a sample in dark mode. The production build passes.
- In the running app, on the final state: the API returned all 2,310 questions with the expected figure, and the Practice page rendered 195 different questions (15 per grade, desktop and phone widths) correctly with no page errors. The demo student is fixed to Grade 1, so other grades were shown by changing the grade in the page's question request. All 64 lesson pages were checked just before the last 104 generated figures were added.

## Third pass (2026-12-26): separate AI review

A separate AI reviewer, given the questions but not this record, solved the five items corrected in the second pass and passed them all. It judged which of 896 question templates need a figure before seeing which have one, then compared descriptions, labels and data for up to two figures per template. It did not look at rendered images. It found no wrong stored answer and no figure that contradicts its question. Acted on:

| Finding | Fix |
|---|---|
| scaled-graphs-q01 | "A row shows 4 books" → 4 📕 |
| normal-distribution-q02 | Never said the data is normal → stated |
| graph-inequalities-q01 | Half-plane needs an inequality in two variables → stated |
| place-value-relationship-q01 | Gave no number → "In 330, …" |
| complex-solutions-q03 | "Exactly n roots" needs multiplicity and n ≥ 1 → stated |
| flat-shapes-q02, compose-shapes-q01 | Options "diamond" and "pentagon" were defensible → oval |
| 30 generated questions | "1x", "0x", "+ 0", "(x − 0)" → simplified |
| money-q01, money-q02, measure-with-ruler-q03 | No figure → coins, and a ruler not yet lined up |
| congruence-q03, remainder-theorem-q03, systems-elimination-q03 | Figure gave the answer → removed |
| complex-plane-q02 | Figure drew the parallelogram asked for → only z and w |

Not acted on: templates it rated optional, parabola and sine graphs that can be read for the answer, and two option lists with an easily excluded choice.

## K–5 re-review (2026-12-26): second AI reviewer

At the owner's request, a new AI reviewer derived the answers to the seven changed K–5 items from the prompt, options and diagram only, without stored answers or this record. This is an AI review, not a human one. All seven resolved to one answer, matching the stored answers, and the review ledger holds its answers, reasons and digests: `compose-2d-q02`, `shape-hierarchy-q03`, `compare-decimals-q03`, `flat-shapes-q02`, `compose-shapes-q01`, `scaled-graphs-q01`, `place-value-relationship-q01`.

Notes left open, none of them a math error: `flat-shapes-q02` names its answer in the prompt ("A square … is still a…"); `compare-decimals-q03` has one option that does not fit the sentence; `compose-2d-q02` and `compose-shapes-q01` are true for suitable shapes only, which "can" allows.

## Admission review (2026-12-26): two AI reviewers

Two separate AI reviewers (A11, A23) checked the finished change for the PR 340 admission and rejected its first version for one reason: the CI audit `audit:us-math-items` could not parse the 30 simplified generated prompts, so 1,470 of 1,500 rows were independently verified. They found no wrong answer. Acted on:

- The audit's solvers read "x" as "1x" and a missing constant as 0. It again verifies 1,500 of 1,500, and the provenance baseline is unchanged.
- The text alternatives of `counting-ten-frame-q01` and `scaled-graphs-q01` stated the answer; both now describe what to count.
- A scene label given in one language only is completed, so it cannot crash the page. No California figure had one.

Left open: 184 of the 336 K-5 ledger items have a figure attached in code, which the ledger's digests do not cover; in `us-ca-g6-g12-v2-s4-c01-q38` the 96° label sits away from its narrow angle; and figures make the Grade 8 question data about 1 MB larger before compression.

## K–5 explanations review (2026-12-26): follow-up PR

`audit-us-ca-ccss-textbook-k5-explanations.mjs` listed 33 items changed since their last sign-off. A new AI reviewer (not a human) derived each answer from the visible question first, then judged the explanation. It found no false equation, approved 23 and rejected 10. After the fixes it derived the answers again and approved all of them. The audit now passes, 336 of 336, and so does the independent answer audit.

| Item | Change |
|---|---|
| fluent-within-20-q01, multiplication-fluency-q01, multiply-whole-numbers-q02, multiply-whole-numbers-q03, decimal-operations-q01 | Explanation showed no working → worked calculation |
| arithmetic-patterns-q01, shape-hierarchy-q03, compose-2d-q02 | Explanation gave no reason, or an unclear one → reason stated |
| measure-line-plot-q01 | "Every other length has one X" was false for the option 2½ → corrected |
| two-patterns-graph-q02 | Prompt never said which pattern is x or y; explanation ignored the start at 0 → both stated |
| count-to-100-q03 | Starting at 0 gives 11, which is an option → "Start at 10" |
| divide-two-digit-q02 | "Whole number" allowed 21 → "Round to the nearest whole number" |

The reviewer proposed most of the new explanations, so its second approval is not fully independent of the wording. Left alone as minor: symbols a grade early (< in kindergarten, × in Grade 2), and "a partial product" in multiply-whole-numbers-q02 and -q03, which names no larger product.
