# US California lesson pages: math audit and fixes (2026-12-25)

Lane A05, with A18 for content QA. Branch `claude/ca-lesson-math-fixes-20261225`, from `main` at `4671a97c1`.

## Result

- **Read:** 305 lessons, their narrations and the 487 checkpoint questions on the 64 live pages.
- **Fixed:** 145 lessons (134 library lessons, 11 chapter openers), 4 questions and 1 narration.
- **Status:** every item in the lists below is fixed. None was dropped.
- **Found by independent review:** the A23 reviewer rejected the first version. It found a false sentence (`exponential-vs-linear`), float noise (`metric-conversion`), missing parentheses (`complex-conjugates`) and an ambiguous root index (`rational-exponents`). All are fixed and tested, along with smaller notes, including a doubled equals sign in `multiply-divide-words`.
- **Found while fixing:** captions in `add-within-100`, `count-to-100` and `count-to-120` named the wrong colour for the blocks to look at. Fixed.

## How the fixes were checked

- `components/lesson/ccss/lessonMathRegressions.test.tsx` renders lessons at the settings that used to be wrong. Run against the old code, all but 3 of its page checks fail; those 3 are controls.
- Changed figures were rendered and looked at, and their angles, tangency and slopes are measured in the test.
- 13 live pages (96 lessons) were opened in the local app and given 120 random interactions per lesson: no crash, NaN or console error.
- Wording-only fixes were re-read. They do not all have a dedicated test.

## Open items

- **Independent re-review of 4 questions.** Their visible text or answer changed, so the stored review digests no longer match: `compose-2d-q02`, `shape-hierarchy-q03`, `circle-pi-q02`, `function-notation-q03`. The digests were not re-signed. `audit-us-ca-ccss-textbook-k5-independent.mjs` passed before and now reports the first two as unreviewed. The other three question audits and the pack parity audit already failed on `main`.
- **Chapter opener review.** The CA004 currentness tests still pass, but 11 openers, `CcssLessonAdapter.tsx` and `build-ccss-practice-pack.mjs` differ from the reviewed versions.
- **Not audited:** Visualization Lab benches, chapter checks on the `/lesson/california-*-textbook` routes, and bank questions that lesson pages do not use.
- **Port script.** `scripts/port-ccss-lessons.mjs` would overwrite these fixes with the upstream text. It now says so in its header.

## Error list: library lessons

**D** = visible by default or in a main mode. **S** = only at some settings. **W** = imprecise wording or figure.

### K–Grade 2
| Lesson | Error → fix |
|---|---|
| tens-and-ones | S: "10 more than 95 is 99", "10 less than 5 is 0" → true values; handle below 0 |
| add-within-100 | S: 89 + 50 = 99, 10 − 50 = 0 → limit the controls, reset amount on mode change |
| add-subtract-stories | S: 3 − 3 = −2 after a mode change → use the clamped operand |
| make-ten-to-add | S: 5 + 2 becomes "10 + 0" → separate text when no ten can be made |
| compare-length, order-and-measure, compare-two-digit | S: ties described as longer/greater → tie text |
| sort-and-count, picture-graph | S: ties name one winner → list ties |
| estimate-compare-length | S: "0 units longer" → tie text. W: says orange, piece is purple |
| length-number-line | D (Cut off mode): arrow points the wrong way. S: amount ignored at the ends |
| time-five-minutes | S: 11:55 a.m. + 5 min = 12:00 a.m. → switch a.m./p.m. at 12 |
| line-plot | D: "Most were 5 cm" for 4 of 11 → "most common". S: ties, no data |
| bar-graph | D: bars and axis use different scales (9 lines up near 8). S: ties |
| add-subtract-1000 | S: 899 + 899 = 999 → limit operands |
| mental-10-100 (and narration) | S: "only the tens digit changes" for 396 + 10 → state the exception |
| time-to-minute | W: "5 small ticks" → 5 one-minute spaces |

### Grades 3–5
| Lesson | Error → fix |
|---|---|
| measure-line-plot | S: ties, no data |
| perimeter | D: 6 × 3 has perimeter 18 and area 18, called "different numbers" → new default and an equal case |
| two-step-problems | S: 18 − 24 = −6 pens; "wrong answer" claim false when packs = 1; 1×4 ≈ 0. W: rule over-general |
| arithmetic-patterns | D (×9): digits "always add up to 9", but 99 gives 18 → multiple of 9 |
| lines-angles | D (Line): left arrowhead points inward |
| symmetry | W: "equilateral" triangle is not equilateral |
| measurement-conversion | S: "1 fee = 12 inches" |
| line-plot-fractions | S: all counts at 0 crashes the lesson |
| protractor | S: 0° called acute. W: colour name |
| multiply-divide-words, multiplication-fluency, add-subtract-bignum | W: standard described wrongly; squares have two facts, not four; "close to the estimate" always shown |
| compare-fractions-4 | S: fixed 2/3 vs 3/5 text beside live fractions |
| add-subtract-fractions | D (Subtract): control shows 4 but computes 3/5 − 3/5. S: always says "fifths"; 3/5 = 0 3/5 |
| multiply-fraction-whole | D: "pieces are still 2-5ths" → 1/5 each. W: literal "n" |
| fractions-10-100, decimals-fractions | D: "column" is a tenth, but rows are shaded → shade columns |
| multiplicative-comparison | S: "different from 2 more than 2". W: "5 times smaller" |
| multistep-problems | S: "leftover" text when remainder is 0 |
| growing-patterns | D: 2, 5, 8, 11 described as odd, even, odd, even |
| metric-conversion | S: 3 mm = 0 km; same-unit text. W: "3 steps" |
| line-plot-operations | S: 0 ÷ 0 = 0 |
| powers-of-ten | D (÷ modes): "10² = 0.01" |
| read-compare-decimals-thousandths | W: "a tenth beats any number of hundredths" |
| divide-two-digit | S: check omits the remainder; estimate always "close" |
| add-fractions-unlike | S: 1/3 − 1/2 = 1/6 → larger first |
| fraction-as-division | S: 1 ÷ 3 = 0.333 |
| order-of-operations | S: "different answers" when they match |
| two-patterns-graph | S: y = 1.33 × x → 4/3. W: points dropped silently |

### Grades 6–8
| Lesson | Error → fix |
|---|---|
| divide-fractions | D: says dividing and multiplying by the reciprocal "undo each other"; they are the same operation |
| decimal-arithmetic, complex-unit-rates, sampling, probability-basics | S: rounded "=". W (sampling): larger samples "tend to" be closer |
| probability-models | D: 2/6 = 0.33 |
| gcf-lcm | S: LCM often missing from the listed multiples |
| exponents, integer-exponents | S: "mistake" text when both agree. W: base to the 0 power must be nonzero |
| equivalent-expressions | D (Combine): only the first x is replaced |
| volume-fractional | D: number of half-unit cubes (72) equated with volume (9) → × ⅛ |
| mean-median | D: MAD 1.3 → 1.28 |
| data-displays | W: last histogram bar cut off |
| proportional-relationships | D: y = 2x drawn with slope 1 |
| integer-arrows | W: −3 + (−5) called "bigger" → farther from 0 |
| multiply-divide-integers | S: −3 ÷ 0 = 0; −3 × 0 "positive"; rounded "=" |
| rational-operations | S: "stays positive" at 0 or after going negative |
| construct-triangles | W: some valid triangles are clipped |
| angle-relationships | D (Vertical): 50° drawn as 80°. S: 160° + −70° after switching |
| rational-irrational | W: irrationals have "no pattern" → do not repeat |
| approximate-irrationals | S: false statements at perfect squares |
| linear-equations, systems-of-equations | S: 1.33 for 4/3; (1.67, 5.01) "checks out" |
| graph-stories | W: "curved" path drawn as straight pieces |
| transformations | D: caption calls the original (blue) the image |
| roots | S: false digits before "…"; wrong equation in cube mode |
| line-of-best-fit | D: drawn line shows 75 at x = 5, text says 80. S: scores over 100 |
| two-way-tables | S: "0% much more than 44%"; NaN% |
| pythagorean-theorem, distance-formula | W: rounded digits followed by "…"; picture "proves" |
| volume-3d | W: sphere is ⅔ of a cylinder only when height is 2r |

### High school
| Lesson | Error → fix |
|---|---|
| real-number-closure | D: √2 + √2, √2 + π, π·π labelled rational |
| interpret-expressions | D: 1000(1.05)³ = $1160 → $1157.63 |
| interpret-function-graphs | D: stated domain includes negative heights → h = 8 − (t−4)²/2 |
| solve-quadratics | D: "−5² − 24 = 1" and "−−5" → parentheses |
| graphs-and-solutions | D: drawn line misses the marked intersection. S: identical lines called parallel; rounded y |
| rational-exponents | S: 27 beside 27.023. W: principal root |
| create-equations | S: wrong slope when clamped; −3.33 miles |
| quadratic-vertex-form | D: reflects "over its axis" → x-axis. S: vertex shown at a = 0 |
| solve-equations-steps | S: divides by 0 when a = c |
| rewrite-expressions | S: repeated root "crosses" → touches |
| function-notation | W: domain wording |
| prove-angle-theorems | D: figure labels acute and obtuse angles the wrong way round |
| similarity-transformations | D: "similar" triangles are not similar. S: third angle −40° |
| conic-sections | D: foci and directrix in the wrong places |
| correlation | D: stated r does not match the points (0.45 vs 0.73) → compute r, new weak set |
| prove-triangle-theorems | D (Isosceles): triangle is scalene |
| coordinate-proofs | S: 3 × −0.33 = −1 → −1/3. W: non-vertical lines |
| statistical-displays, compare-distributions, constructions | W: unequal bins; IQR as a range; "add" replaces a value; same median, not centre; theorem called a definition |
| set-operations-events | D ("A only", "not A"): wrong region shaded |
| circle-constructions | D: incircle and circumcircle miss the triangle → centres (120, 90.68) and (120, 95), radii 44.7 and 89.62, with the triangle moved up to fit |
| addition-rule, independence | S: probability 1.6; false "Independent ✓" → limit overlap, exact test |
| similarity-proofs, volume-formulas | W: part-to-whole called the split ratio; pyramid base not stated |
| exponential-vs-linear | S: "has passed" when always above |
| trig-ratios, triangle-area-sine, laws-sines-cosines | W: figure ignores the angle control |
| inverse-trig, trig-identities | S: arcsin(sin 10°) = 9.79°; "1.01 = 1" |
| complex-solutions | S: real roots shown as complex; missing parentheses. W: multiplicity |
| remainder-theorem | S: repeated roots, clamped curve and point |
| compare-treatments | S: a tie called significant |
| complex-plane, complex-conjugates, vectors, vector-operations | S: zero vector given a direction; 1/0; k = 1 "longer" |
| sampling-inference, units-quantities, rational-expressions, special-angle-values, matrices | W: "won't match exactly"; false precision; missing excluded values; 45° figure unequal; when matrices multiply |

**Rounded "=" only (11):** constraints-formulas, linear-quadratic-systems, matrix-equations, arc-length-sector, conditional-probability, two-way-probability, multiplication-rule, trig-symmetry, random-variables, expected-value, construct-linear-exponential. The same rule applies to several lessons above.

## Error list: chapter openers

| Opener | Error → fix |
|---|---|
| g7-ch05 | S: 39/40 ≈ 0.97 → 0.98; round on integers |
| g9-ch03 | S: a meeting at t = 0 called "after the throw" |
| g11-ch05 | D: margin 7.4 → 7.3; it is rounded before doubling |
| g11-ch02 | S: names a week after the pond is full |
| g12-ch04 | W: ≈ on exact decimals; double negative; shifted exponentials |
| g12-ch01 | W: rounded range stated as the true one |
| g11-ch03 | W: 1.047 called "exactly" π/3 |
| g10-ch01 | W: SSA does settle it here (hypotenuse-leg) |
| g9-ch05 | W: "no drift" is guaranteed by least squares |
| g8-ch05, g6-ch05 | W: contradictory "nonlinear" caveat; rounded mean unmarked |

## Error list: checkpoint questions

- `compose-2d-q02`: "square" is also correct → replace the distractor in `curated-distractors.json`.
- `shape-hierarchy-q03`: "trapezoid" is also correct under the inclusive definition → replace it, same file.
- `circle-pi-q02`: answer 31 → 31.4, and the prompt now asks for the nearest tenth, in `ccss-textbook-source-v1/source.json`.
- `function-notation-q03`: "the integers (counting numbers)" → "the counting numbers", same file.

The pack was edited directly, not regenerated: `build-ccss-practice-pack.mjs` is already out of step with the committed pack and would drop hand-added diagrams.
