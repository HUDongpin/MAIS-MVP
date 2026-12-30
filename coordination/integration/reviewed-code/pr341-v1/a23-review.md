# A23 content review of PR 341 (visualization math corrections), SOURCE b6c660aa2

Decision: **approved-for-exact-visualization-math-required-check**

Reviewer: claude-code-subagent/a23_pr341. I am an AI subagent, not a human. I did not write this change. The owner decides whether to merge, and this review allows nothing live.

Reviews of all earlier versions, including my own rejection of `575f24182313b6783f27eddac985b5dd5cbba037`, are superseded and are not used as approval evidence. Where I reuse my own earlier measurements on bytes that did not change, this report says so.

## Bindings I verified

Recomputed with my own Python script, not the checker's code.

- BASE `1058b72b8a05d4e18bbd86f38a4d121e410ecbde`
- SOURCE `b6c660aa25b081e94e4a06005afdd62bb714d9fb`, tree `67237b463bd6be7630330015d0fd0b71efcf42d5`, sole parent `575f24182313b6783f27eddac985b5dd5cbba037`
- TOOLING `424dae55303e20d2e49ed2dd6220f2b9864d6d2c`, sole parent SOURCE
- sourceInventoryDigest `3515c8c663c2a3dacd6f37159d047a2d52b68f8c81d31bf677d17b2d8902ad43`, 143 files; the rows equal the recorded source-inventory.json
- toolingInventoryDigest `f961f2ea52ee6008dd1c7be357c64d4df33ea108242be15bc5088d0564b1dc09`, 4 files
- checksRawSha256 `6db7efe0d47a5c5b31386d09b241c574fc80a32c0d247b4b456c9ef01e06337d`

The checker and its document pin this SOURCE, its tree, file count and commit list, and agree with each other.

## Blocking findings

None found in this version.

## Status of my earlier findings

- **Transversal drawing (was B2): fixed.** I recorded the lines and labels the page really draws and measured each label's wedge from them. I covered all 189 settings of θ (40° to 140°) and tilt (−20° to 20°) at four window widths, 6,048 labels. Every label sits in a wedge of exactly the size it prints. None is cut off by the edge or overlaps another label. The pair families match the picture. On a phone, some labels touch a line in the narrowest cases but stay readable.
- **Place Jump (was B1): fixed.** The new rule, 9 tens for +10 and 0 tens with a hundred to break for −10, predicts all 3,780 allowed jumps correctly.
- **Logarithm at a = 0 (was B3): fixed.** Inverse, asymptote and x-intercept are right for k = 0 and k = 1. The line on the drawing is now called the edge of the domain. The mirror curve is labelled y = bˣ only when a = 1, h = 0 and k = 0.
- **Exponent Rules (was B4): fixed.** The box reads "3 tiles under the bar", "1 tile under the bar", "no tiles" and "1 tile" for m = −3, −1, 0 and 1. The step 2 text now has its condition.
- **Notes on Exponential, Absolute Value and Congruence: fixed.** "Each step above y = k" is true when k is not 0, the colour key says "flat here" at slope 0, and sides read #1, #2, #3.

Other changes in this version:

- **Cross Section:** the new viewpoint is a true parallel projection. I viewed four of its five cuts (not the diagonal wall), and by calculation none of the five is seen edge-on. The old view did show y = z as a line.
- **Box Plot and Multiples:** the new sentences are true for odd and even counts and for one jump.
- **Audit record:** its new account matches the change. I could not verify its statement that the figures of 22 geometry benches were compared; I made my own look instead, below.

## Non-blocking findings

1. ExponentRulesLab.jsx:279: the m dial is described as "how many tiles" although it goes down to −4. The box beside it is right.
2. CompareFunctionsLab.jsx, last step: the spoken text reads out A's start and rate, which are the puzzle. The author left this on purpose because the graph shows the same values. Not a math error.
3. Cross Section, step 1: at h = 0 or h = 2 the blade lies on a face, so "one side per face crossed" does not describe that edge case well. Older wording.

## What I ran on this version

- Read the whole diff from `575f24182` to SOURCE, and the tooling diff.
- Rendered Transversal, Logarithm, Exponent Rules, Exponential, Absolute Value, Multiples, Cross Section and Congruence in the states above.
- Looked at 18 geometry benches at their fifth step with the dials moved. Figures and printed measures agree.
- Headless sweep of all 192 benches: 6,416 numeric equations, 102 lines flagged. All are parser misreads, deliberate wrong choices or an echo of the student's own answer.
- Contract tests 29 of 29 pass. The test files directly in components/visualizations pass, 255 of 255. Eight signature audit scripts pass.

## Reused from my previous round, on unchanged bytes

- My reading of the rest of the diff from BASE: all changed bench lines, and all added lines of the shared template, model, explorers and 3D registry.
- 13,915 checks of the shared model and scene parameters over all dial values, with no failure.
- My reading of the full lesson text of 22 benches this pull request had not changed at that time, with no false statement found. One of them, Congruence, has since had its side labels changed.
- My comparison of the changed English, Traditional Chinese and Simplified Chinese template copy, which say the same thing. This version changes no Chinese text.

## What I did not check

- 3D scenes or the shared template in a browser; I checked their code and numbers only.
- The type check, the full test suite and the production build.
- Every dial position and every drawing of all 192 benches. Reading and sampling cannot show that no error remains.
