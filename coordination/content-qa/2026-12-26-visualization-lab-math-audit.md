# Visualization Lab math audit, 2026-12-26

Scope: all 446 catalog labs, that is the 192 California benches, the shared template lab used by Hong Kong, Mainland China and the other US tracks, the dedicated explorers, and the 3D scenes. Every item below is fixed on `claude/viz-lab-math-fixes-20261226`.

## Shared template lab

| Lab type | Error | Fix |
| --- | --- | --- |
| Calculus | Curve drawn at 24 px per unit against ticks at 26.5; tangent ends bent by clamping; `a` called "curvature" | One scale, geometric clipping, "second derivative" |
| Statistics | Curve, bars and axis used three different scales; mean of 0 or 10 drawn off its tick | One relative-density axis from 0 to 1 |
| Measurement | Objects started 4 px left of the ruler's zero | Shared origin; object B no longer hidden by the badge |
| Clock and money | Coins did not add up to the value; bars not proportional; badge hid 12 o'clock | 12 per hour, exact tens and ones coins, proportional bars |
| Probability | Success slice drawn in the failure colour | Matching colour |
| Right triangle | `c = 6.4` for an irrational root; "Converse" stated the theorem | `c = √41 ≈ 6.4`; the converse |
| Cylinder and cone | Radius and height on different scales; rounded volumes after `=` | Common scale; exact multiple of π, then `≈` |
| Vector and conic | Zero vector given an angle; minor axis could exceed major; conic translated as "cone" | Undefined direction; one dial per axis; 圓錐曲線 |
| Functions | Printed `0.83x^2` for 5/6; `k x 2^x` read as a product with x | Exact fifths; `k·2^x` |
| Function graph, Exponential mode | Scale dial read `a=1` while the curve drawn was `5·2^x` | Dial shows the plotted scale, `k=5` |
| Others | Rows and columns reversed against the badge; dome formula false below zero; rounded modulus after `=` | Corrected |

## Explorers and catalog

- Function graph: `b` was labelled "horizontal shift"; it is the linear coefficient.
- Trig wave: `x - -30` for a negative phase.
- Dice: 0% shown with no rolls; an 8% minimum bar height distorted frequencies.
- Grade 3 badge "rows x groups = total" is now "groups x size = total".

## 3D scenes

Many scenes invented parameters that disagreed with the panel beside them. They now read the panel's own model: function graph and family, complex plane, angle (18 against 15 degrees a step), fraction, array, number line, measurement, probability, statistics, coordinate transform, vector and conic, right triangle, balance, clock, base ten.

- The plane's normal was not perpendicular, and the line never met the plane.
- The conic did not lie on its cone or plane, and its focus was arbitrary.
- The marked optimum was not the constrained maximum.
- The function-graph animation ended with the wrong coefficient and the curve lifted off its axes.
- Complex, vector, conic and transform scenes now use equal units on both axes.
- The exam-strategy and curriculum-crosswalk scenes plotted decorative curves under formulas they did not follow. They now plot `S = c·a·t` (mastery, accuracy, time) and a straight readiness bridge from start to target, exactly as printed.
- Scenes assigned over a template (nets, projections, conics, optimization, strategy, crosswalk) kept unrelated slider names such as "x component"; they now name their own parameters once the scene is on screen, and the template's names while the template drawing is shown.
- Values such as 0.4 × 0.7 were marked `≈` because of binary noise; they are exact and now use `=`.

## California benches

- Display: 18 benches lost styles on helper components. Fraction and root bars vanished, so the ellipse read `x²25 + y²9 = 1`. Ellipse, hyperbola, normal curve and distance were affected mathematically.
- Rounded values after `=`: Circle, Cone, Cube, Cylinder, Derivative, Distance, Ellipse, Exponential, Hyperbola, Logarithm, Normal, Parabola, Parallelogram, Quadratic Equation, Quadratic Function, Quadratic Polynomial, Quadrilateral, Rectangle, Sphere, Tangent, Trapezoid, Triangle. Exact values no longer carry `≈` on Area, Quadrilateral, Rectangle, Trapezoid and Triangle.
- Hyperbola slopes are fractions (`2/3`, not `0.67`), and its denominators keep all four decimals.
- `TriangleLab` called any angle within 0.5 degrees of 90 "right".
- Wrong or misleading statements: Arcsin, Best Fit, Circle Theorems, Composition, Cross Section, Data, Derivative, Dilations, Division, Equal Areas, Expression, Factor, Formula, Fraction Line Plot, Grams and Liters, Hyperbola, LCM, Line Function, Line Plot, Median, Multiples, Percent Change, Perpendicular Slope, Polynomial Arithmetic, Prime Factorization, Probability, Rational Numbers, Revolution, Sampling Distribution, Series, Shapes, Story Problem, Tangent, Translate, Triangle, Triangle Build, Triangle Solve, Unit Conversion, Volume.

## Independent review

An AI content reviewer rejected the first version. It found side-panel readouts still using `=` for rounded values on benches listed here as fixed, a missing minus sign on the optimization coefficient, `≈` on exact values, and the Exponential dial. A search for the same patterns also found the Quadratic Function roots and constant term and the Tangent asymptotes. Those are fixed above.

A second review passed the regression side but rejected two more readouts: the Triangle area step printed `½ · 7.62 · h = 28` with a rounded side, and the Distance headline marked exact values `≈`. A search for the same patterns also found Cylinder multiples of π cut to two decimals (`3.38π` for 3.375π), unmarked rounded values in the Cone panel, and screen-reader text saying "equals" before rounded values on Sphere, Cube, Quadratic Equation, Cone, Parallelogram and Secant. These are fixed as well.

A third review found two more (`area = 68.3%` on the normal curve and a rounded height in the Parallelogram area line). Reading had now missed cases three times, so all 192 benches were driven in a headless browser through every lesson step with random slider and keyboard input, while every formatter logged which strings it had rounded. Any logged string shown after `=`, inside an equation without `≈`, or exact but marked `≈`, was checked by hand. The sweep also found Unit Circle (`cos t = 0.966`), Standard Deviation (`√3.51` for a rounded variance), the Cosine expanded form (`1.37` for 7π/16), Data, Angle, Closure, Complex Arithmetic, Rational Function and Rectangle, plus rounded coordinates and lengths with no sign. All are fixed.

Limits of the sweep: it covers only the 192 benches, not the shared template lab, the explorers or the 3D scenes; it samples states, it does not cover integers produced by plain rounding, and rounded coordinates of a dragged or preset point (Triangle vertices, the Derivative point) stay unmarked by convention. A reviewer repeated the sweep with mouse hover and dragging, which found one more unmarked value (Cotangent, near an asymptote), now fixed.

A later review found displayed equations that were false, which no check of rounding signs could see: Grams and Liters (`3 × 250 = 500 mL` after moving the dial), Place Jump (`947 + 100 = 999` when a jump hit the 0 to 999 limit) and Vector (`−3² + −1² = 10`, missing brackets). The sweep was then extended to evaluate every numeric equation shown on the 192 benches, about 16,000 per run over every lesson step. It also found `−−4` on Systems of Equations and a crash on Equal Shares (shade piece 4, then cut the cake in halves). Mean, Probability, the spoken text on Sequences and the z-score in `CalculusStatsLab.tsx` were corrected in the same pass. The other mismatches were deliberate wrong answers, notation such as `13 ÷ 5 = 2 R 3`, or lines the parser split badly. The evaluator reads numbers only, so it does not test equations with variables or statements in words.

A final content review read the lesson text of all 192 benches. It found statements that were wrong before this work, now fixed:

- Scatter Plot: "middle angles flying farthest" beside a U-shaped plot; the visitor dot had the largest height although the answer key said its numbers were not extreme.
- Prime Numbers: the column panel ruled out 2 and 3 (they are the primes below the width).
- Irrational: `3 < √9 < 4`. Decimal: "a zero on the LEFT" for 30. Coordinate Methods: 8.5 called a rounding of 17/2.
- Composition: machines listed in the wrong order after Swap. Area: "Area 4" beside a rectangle of 8 when the diagonal is drawn.
- Fraction, Ratio, Equivalent Fractions: 1/11 printed as `0.091…`. `CalculusStatsLab.tsx`: a rounded slope after `=`.
- Wording and screen-reader fixes on Proportional, Systems, Sequences, Polynomial, Graphs, Rounding, Unit Conversion, Symmetry, Shapes, Compare Functions, Line and Parabola, Derivative and Standard Deviation.

Later AI reviews found more, now fixed. Page introductions and footers had been skipped, so all 192 of each were then read:

- Coordinate Methods: a readout of 17/2 that never appears (the area is 42), "no square fits", and side lengths from another triangle.
- Composition: "the first operation where order matters", and "the other order" shown before Swap is pressed.
- Variance: squared deviations 4, 0, 8, which no three values can have.
- Introductions and footers of Transversal, Prime Factorization, Irrational, Symmetry, Probability, Rational Numbers, Normal Distribution and Fraction as Division: claims that were too broad.
- The full lesson text of the benches above, and of Compare Functions, Rational Function, Rounding and Absolute Value, was then reread. This fixed the Transversal answer key, which left out that neighbouring angles still add to 180° after a tilt, and smaller overstatements on eleven other benches.
- A fourth review found statements that were right in the opening state but false at some dial setting. The spoken text and fact boxes of all 192 benches, and their canvas captions and hints, were then read as well. Fixed: Median and Box Plot (tied values: half the *places*, not half the values), Transversal ("four" distinct values when there are one, two or three; the tilt dial now stops at 20° so line B never runs along the transversal), Absolute Value (slope 0), Exponential (b = 1), Logarithm (a = 0), Exponent Rules (exponents of 0 or less), Prime Factorization (a prime), Rounding (a number already round), Place Jump (300 − 10), Sphere (a cut at the pole), Integral (a flat road), Compare Functions (rate 0), Multiples, Probability, Standard Deviation, Normal Distribution, and singular words on Graphs and Histogram.
- A fifth review found that the Transversal drawing itself was wrong: line A was drawn at the supplement of its angle, so a label of 65° sat in a wedge of 115°. The bench now draws line A level (its θ dial runs from 40° to 140° so every label has room), the transversal at θ and line B at its true tilt, puts each label on the bisector of its own wedge, and the audit script compares every label with its drawn wedge. The same review found Place Jump saying only 290 and 300 cascade, and leftovers at a = 0 on Logarithm (inverse, asymptote, x-intercept), at m below 1 on Exponent Rules, and at k other than 0 on Exponential.
- The figures of 22 geometry benches were then compared with their printed measures. Cross Section showed the rectangle of the cut y = z exactly edge-on, as a line; its viewpoint moved. Congruence numbered sides 1, 2, 3 as if they were lengths; the labels now read #1, #2, #3.
- Template clock and money labels are now translated, and the statistical-inference scene marks rounded values with `≈`.

The statistical-inference and cross-section 3D scenes still use their own parameters instead of the panel's. No catalog lab was found that shows either one, so they were left as they are.

Known limits: reading and sampling cannot prove that no error remains. In `CalculusStatsLab.tsx` a z-score beyond the graph is marked at its edge, and Graph Story assumes distance is measured along the path.

PR342 later put tap-to-play games in front of the 19 California K–3 topics. This audit does not cover those games, which had their own review in PR342. The K–3 benches corrected here stay reachable from the lab page's "For grown-ups" drawer. After that merge the sweep of all 192 benches was repeated on the combined code, with no new finding.

## Regression tests

`mathScenePanelAgreement.test.ts`, `signatureLabMathClaims.test.ts`, and additions to `configuredVisualizationLabModel.test.ts` and `mathSceneCurriculumMath.test.ts`.
