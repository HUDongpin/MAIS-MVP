# A11 QA and regression review of PR341

Reviewer: an AI subagent (claude-code-subagent/a11_pr341), not a human. I did not write this change. The owner, a human, decides whether to merge.

## Decision

Approved for the exact visualization math required check. I found no blocking defect. This covers regression, test quality and tooling. It is not a guarantee that no math error remains, and it grants no deployment or live authority.

## Bindings verified

- BASE 1058b72b8a05d4e18bbd86f38a4d121e410ecbde
- SOURCE b6c660aa25b081e94e4a06005afdd62bb714d9fb, tree 67237b463bd6be7630330015d0fd0b71efcf42d5, sole parent 575f24182313b6783f27eddac985b5dd5cbba037
- TOOLING 424dae55303e20d2e49ed2dd6220f2b9864d6d2c, sole parent SOURCE
- Source inventory 3515c8c663c2a3dacd6f37159d047a2d52b68f8c81d31bf677d17b2d8902ad43, 143 files
- Tooling inventory f961f2ea52ee6008dd1c7be357c64d4df33ea108242be15bc5088d0564b1dc09, 4 files
- Recorded checks 6db7efe0d47a5c5b31386d09b241c574fc80a32c0d247b4b456c9ef01e06337d

I recomputed the digests with my own canonical JSON. The inventory rows came from the checker's function; separate git calls confirmed that every changed path, object id and SHA-256 appears in them. The recorded source inventory equals the recomputed one.

Superseded and not used as approval evidence: every review, by any reviewer, of a4e255802, df076654a, 1e6be4b66, 8b5bb373a, 623071285, adfce5f8b, e38507cf6, 09a58a309, f887338fe and 575f24182. That includes my own rejection of 575f24182.

## What I ran on this version

| Check | Result |
| --- | --- |
| npm run type-check | exit 0 |
| npm run test:components | 986 pass, 0 fail |
| npm run test:signature-labs | exit 0 |
| PR341 contract tests | 29 pass, 0 fail |
| release-package-gate.mjs --json | valid, 45 resolution checks |
| Supplied sweep on the 11 benches changed since 575f24182 | 87 steps, 1100 equations, no page errors. All 28 "FALSE" lines are on Exponent Rules and are parser misreads of superscripts, thousands commas and split chains |
| Own browser script on those 11 benches, every step, dials at minimum, maximum, 0 and 1, widths 1200 and 360 | no page errors, no NaN or Infinity |
| Transversal drawing measured from the canvas | see below |
| Logarithm at a = 0 and at five other settings or toggles; Exponent Rules at m = -4, -1, 0, 1, 4 | text correct |
| Own adversarial gate cases, synthetic evidence | 23 select cases, all as expected |

The gate accepted only the exact PR341 head and the true merge. It rejected a wrong PR, moved base, other base branch, fork, other event types, squash, fast-forward, swapped parents, octopus merge, merge onto a moved main, a merge that alters a lab, later commits, an extra evidence file, a rejected review from either role, a raised permission and a dirty worktree.

## The Transversal drawing

I did not rely on the new model functions alone. I recorded the lines and labels the canvas really draws, worked out the wedge that holds each label from those lines, and compared its size with the printed number.

- 318 recorded states at each of two widths (1200 and 360 pixels). They cover all six steps and, wherever the step has the dial, every θ from 40 to 140 degrees and every tilt from -20 to 20.
- Every numbered label sat in a wedge of its own printed size, to within 0.01 degrees. No label left the canvas and no two text labels overlapped.
- θ = 90 is safe. tan(90°) is a very large finite number in floating point, so the horizontal run becomes 0 and the transversal is drawn vertical.
- All six challenge cases read correctly at 360 pixels, with the posted angle and the "?" in the right wedges. I checked the text of all six and looked at all six pictures.
- The headline now shrinks to fit. At 360 pixels it is about 11 to 14.5 pixels high.
- The new audit check compares every wedge with its label over a wider range than the dial allows. The older audit checks in that file are untouched by this commit.

## Review of the other changes

- Place Jump: my blocking finding is fixed. The text now gives the general rule for +10 from 9 tens and -10 from 0 tens. A test forbids the old wording.
- Cross Section: the new projection is a true parallel view along (0.53, 0.848, 0.49). None of the six cutting planes is edge-on to it. I looked at the deck, tilt, corner and hexagon pictures, and each section reads as its named shape.
- Congruence: the canvas now says #1, #2, #3, which matches the "Side 1" to "Side 3" buttons.
- Exponential: the per-step rate now says "above y = k" when k is not 0, which is where the percentage is true.
- Logarithm at a = 0: range, x-intercept, asymptote and inverse text are correct, and no inverse curve is drawn.
- Exponent Rules, Multiples, Box Plot, Median and Absolute Value: wording is correct, and the shorter Absolute Value caption now fits at 360 pixels.
- Tests: two assertions and one stricter pattern were added. None was removed or loosened.
- Tooling: only the pins, the path count and one lineage entry changed in the checker. Its test and the workflow are identical to the previous version. The workflow change against BASE only adds to it; the earlier selector turns from "if" into "elif".

## Work reused for unchanged bytes

On 575f24182 I read the full signature bench and audit diff from BASE and most of the template lab and test diffs. I also ran the tests in components/visualizations/three on it and on my own BASE clone: 46 identical failures on each. No file in that folder, and no shared model file, changed since, so I did not rerun them. SOURCE still does not touch PR342's files.

## Non-blocking findings

1. TransversalLab.jsx, 360-pixel width only: at the most extreme tilts (for example θ = 40, tilt -20) some labels cover a few pixels of a neighbouring line. 14 label and line pairs were affected over all states. The numbers stay readable.
2. CrossSectionLab.jsx: the challenge headline "posted: the edge-to-edge tilt y = z" is cut off by about 14 pixels on each side at 360 pixels. This commit did not change that text.
3. CompareFunctionsLab.jsx:462: in the final challenge the table hides A's values as "?", but the spoken text reads them out. This is older behaviour.
4. mathDiagramResponsiveRegressions.test.ts:66-67: two layout clearances are thin (12 and 3) for the three-row coin layout. Nothing overlaps by that calculation.
5. Most of signatureLabMathClaims.test.ts matches source text. It keeps old wording out but cannot show that new wording is true.
6. scripts/run-component-tests.mjs:38 excludes components/visualizations/three, so the updated tests there are not part of that gate.

## Doubts

- Place Jump says two digits change "whenever +10 starts with 9 tens". From 990 to 999 the bench refuses the jump, because it stays within 0 to 999, and says so. I do not count this as false.
- The audit note says 22 geometry benches were compared with their printed measures. I checked only the Transversal drawing by measurement and Cross Section by eye.

## Not checked

- The full "check" command on a synthetic admission. I ran its contract tests, owner package gate and "select" separately.
- WebGL rendering, a production build, end-to-end tests, a real phone or a screen reader.
- The other 181 benches in a browser on this version.
- The 3D scene registry source line by line, and the truth of every lesson sentence.
- GitHub state and Linux CI.

The reviewed files in my clone are unmodified.
