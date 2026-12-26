# A11 review of PR 343 (QA and content correctness)

Result: `approved-for-exact-pr343-required-check`

I am an AI subagent with the identity `claude-code-subagent/a11_pr343`. I am not a human reviewer. I did not write this change or its gate, and I did not read the A23 report. This approval covers only the required check for this exact source. It grants no merge, deployment, preview or live-content authority.

## Bindings I recomputed

| Item | Value |
|---|---|
| Base | `42255b3efa42a48a25066f3991ffc4cc71c0c7cc` |
| Source | `4bedae45082a2f1d7896b7cc1af344dd050023f9` |
| Source tree | `9934fc06e22f5c54b50891382d328c7e1c05116f` |
| Tooling | `d72965c670e8955b0f42fe0e4da519895bfbdca3` (only parent: the source) |
| Tooling tree | `bb828da0dcdb774fc6591d3cbc2e4ff588f9fac2` |
| Source inventory digest (9 files) | `d08f60f46c5a35bc4866fc6ae847fac1f7e515872ce36e7f59a1eefc78aaaa3e` |
| Tooling inventory digest (4 files) | `cafb9c7bf81fd931616a05bcac6fb729ba396a959dbabc154890fcfe9b579d98` |
| SHA-256 of `source-checks.json` | `ee78aa9dbbeac5d0c4f7bbf629f86e0f9ab45ceeec5533ef08e5153ebeb70d79` |

I computed the inventories with my own script, not the checker's function; both agree. The recorded `source-inventory.json` equals mine. The four source commits and their parents match the checker, and both PR 340 commits named in the document are ancestors of the base. The tooling workflow equals the base workflow plus the declared insertion.

## The 12 changed questions

I worked out each answer from the prompt, options and figure, then compared it with the stored data. In all 12 the stored answer, accepted answers and independent answer agree with mine. No answer or option changed from the base. Each multiple-choice item has exactly one correct option.

| Question | My answer | Judgement |
|---|---|---|
| count-to-100-q03 | 10 | The stated start removes the old "from 0" reading, which gave the option 11. The unchanged explanation lists the same ten numbers. |
| compose-2d-q02 | hexagon | Two trapezoids cannot form a triangle, and straight sides cannot form a circle or oval. The figure shows the long sides facing, as the explanation says. "Can have" is correctly cautious. |
| fluent-within-20-q01 | 14 | Every step of the make-ten chain is equal. Suits Grade 2. |
| multiplication-fluency-q01 | 42 | 35 + 7 = 42; a normal Grade 3 strategy. |
| arithmetic-patterns-q01 | 0 | True, and gives the reason (0 ones). |
| measure-line-plot-q01 | 1½ | The plot has 1, 1¼, 1½, 1½, 1¾, 2. The new text is true for every option; the old text was false for 2½. |
| two-patterns-graph-q02 | 2 times | The prompt now says which pattern is x and which is y. Axes, points and text alternative agree with it and with the four listed pairs. |
| multiply-whole-numbers-q02 | 238 | The working answers the question asked, 34 × 7. |
| multiply-whole-numbers-q03 | 680 | The working answers 34 × 20. 238 + 680 = 918 matches question 1, 34 × 27. |
| divide-two-digit-q02 | 22 | 21.6 rounds to 22. The new rounding instruction rules out 21. The prompt states 432 ÷ 20, so 27 (the exact 432 ÷ 16) is not a fair reading. |
| decimal-operations-q01 | 1.65 | 1.25 + 0.40, with the points lined up. |
| shape-hierarchy-q03 | parallelogram | True and complete. The figure has four sides of length 5 and is neither a square nor a rectangle. |

Figures are attached in code to three of these (compose-2d-q02, two-patterns-graph-q02, shape-hierarchy-q03), and one more has its plot in the pack (measure-line-plot-q01). I read all four text alternatives. I rendered the figures and looked at the first two and the line plot; I checked the rhombus from its coordinates.

## Grade 11 edits

- (2 - 1)/3 + 4 = 13/3 = 4.333..., so "≈ 4.33" is right.
- 25/3 = 8.333..., so "≈ 8.33" is right.
- The lesson files and `source.json` have identical prompts and explanations for these two chapters. No old copy of the 8.33 text remains.
- I searched the Grade 11 practice explanations for other decimals written with "=". Those found (1.75, 0.85, 0.16, 0.0001, 0.02) are exact.

## Source file, scope and ledgers

- Exactly 12 of 810 pack questions differ from the base. Eleven of them match the textbook source file in prompt and explanation. The exception, measure-line-plot-q01, is disclosed and already differed on the base.
- I read all 33 changed explanation records against the current question, options and figure. Every expected answer and every reason is right, and each explanation supports its answer. The three changed records in the independent ledger are also right.
- Neither ledger file says these entries were reviewed by a human. The audit note and the gate document say the reviewer was an AI.

## Commands run

Tests ran in a disposable clone of the tooling commit.

| Check | Result |
|---|---|
| Contract tests | 27 of 27 passed |
| The three practice test files | 29 of 29 passed |
| Owner package gate | exit 0 |
| K-5 explanations audit; K-5 independent audit | both passed, 336 of 336 |
| `audit-us-math-item-quality.mjs` | exit 0; 8 low-level (P2) findings, all in Arkansas items |
| `audit-ca-translations.mjs` | 0 enforced violations |
| `test:ccss-textbook` | passed |
| `test:components` | 936 of 936 passed |
| `test:question-bank` | 105 of 105 passed |
| Two Grade 6-12 audits, source and base | fail with identical output on both |
| Source-to-pack parity audit, source and base | fails on both; the only difference is the changed measure-line-plot-q01 text |
| GitHub checks on the exact source (read only) | all passed, including `validate`, except `promotion-shadow-gate`, which has no admission yet |

In a separate clone I built synthetic evidence and ran the real `select` command. It accepted the valid pull request event and the valid merge. It rejected: another PR number, a moved base, a three-parent merge, a rebuilt evidence commit, an executable report, an altered inventory, a changed source commit, wrong test counts, a rejected review, an extra review field, a report changed after hashing, an extra file, and a PR number stored as text.

I did not run the full `check` command, because it cannot finish on macOS (path length). I ran its three component commands separately.

## Findings

Critical: none. Important: none.

Minor (none block admission):

1. `docs/pr343-reviewed-code-gate.md:29` names only measure-line-plot-q01 as differing between the pack and the source file. Nine questions differ on both the base and the source. The advice not to rerun the build script is still right, and the audit note does mention nine.
2. `scripts/audit-us-ca-ccss-textbook-k5-explanations.mjs:15`, `:18` and `:363` call the ledger "human-reviewed". That is not true of the 33 new entries. The wording is older than this PR, and the ledger does not record who reviewed each entry.
3. The ledger digests do not cover figures attached in code, so a later figure change would not trigger a new review. This is older and is disclosed in the audit note, but not in the gate document's list of limits.
4. The explanation for compare-length-q03 ("color and sound are not lengths") is weak: a song's duration can be measured. The answer "length" is still the intended and best option. This text did not change here.
5. In multiply-whole-numbers-q02 and -q03 the prompts say "a partial product" without naming the larger product. The questions can still be answered, and the audit note discloses this.
