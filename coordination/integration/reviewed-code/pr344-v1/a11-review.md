# A11 review of PR344

**Result: approved-for-exact-pr344-required-check.** Critical 0, Important 0, Minor 3.

I am an AI subagent (`claude-code-subagent/a11_pr344`), not a human reviewer. I did
not write this change. This approval covers only the exact commits below. It grants
no merge, deployment or live authority.

## Bindings I recomputed

- BASE `1058b72b8a05d4e18bbd86f38a4d121e410ecbde`. A live query showed it is still `main`.
- SOURCE `e47a85a6e7a1d552ecf4b728c0122b38e0f9aebe`. Its only parent is BASE, and it was the PR head on GitHub.
- TOOLING `37ba801ba1b728921a4693d7cd5069cad98cf9b1`. Its only parent is SOURCE.
- Source inventory digest `440142495c95bb11a9ec6153f59062466c595d0c52a93ec492f131740c3281a9`
- Tooling inventory digest `e5ebbb2e8cad30aef852ed3d855141032fa53f1f6fe41f96008d6af98a818e37`
- `source-checks.json` SHA-256 `ce8d48d3f18fa04d3f7b577bbab2a2da880cc6a1fb69942604d5ee06952a6020`

Both inventory digests matched three ways: the gate export, the older pr295-e2 code,
and my own script built on plain git commands. The recorded inventory equals the
recomputed one, and the pinned SOURCE tree is correct.

## What I ran

| Check | Result |
| --- | --- |
| Three practice and figure test files | 30 of 30 pass |
| PR344 contract tests | 27 of 27 pass |
| `npm run type-check` | pass |
| `scripts/release-package-gate.mjs --json` | exit 0 |
| New test file against BASE's data and code | 13 pass, 1 fails: the new test, on `q05`, 82° label 16.2 units off |
| New test file with the label-to-corner mapping deliberately swapped | 2 tests fail, as they should |

## Product change

- **Geometry is right.** I drew 13,861 whole-degree angle pairs through the public
  function and measured the corners. Every angle was at the correct corner within
  0.23°, which is coordinate rounding. This includes equal, right and very narrow
  angles. No triangle was flipped upside down. When the third angle is under 30°,
  the new base is always the longest side, as the code comment says.
- **Only drawings change.** I compared all 2,310 California questions. Exactly four
  differ, and only in the drawing's `elements`: `us-ca-g6-g12-v2-s4-c01-q05`, `-q38`,
  `-q42` and `ccss-textbook-practice-v1-classify-triangles-q03`. The alt text is
  unchanged and still true. Only the California question bank imports this drawing file.
- **The pictures are better.** I rendered all four and looked at them. Every label is
  inside its own corner, with no overlap or clipping. On BASE, the 82° and 96° labels
  were stacked above the other label, as the author says.
- **Other triangle figures.** I measured the angle labels in the other California
  figures that draw angle arcs and looked at every one my measurement flagged, or
  one example of each repeated kind. I found no remaining misplaced label.

## Test quality

The limit of 7 units is sensible: the largest gap now is 5.2, and the two defects
measured 16.2 and 9.2.

## Tooling

- Apart from PR numbers, the checker differs from the PR343 version only in its pins,
  source paths, practice test count (29 to 30), workflow anchors and descriptions.
  No rule is loosened, and I found no bypass. The contract tests keep the same 27 cases.
- The workflow file equals the expected insertion into BASE's file exactly.
- The gate document matches the code and states the source's known limits.

## Findings

**Critical:** none. **Important:** none.

**Minor**

1. `data/usCaliforniaPracticeGraphs.ts:113`: the 30° cutoff fits today's questions but
   is not a general guarantee. Of 6,216 possible angle pairs with a third angle of 30°
   or more, 218 would fail the new test, for example 60°/90°/30°. So would 68 of 1,755
   pairs below 30°. No current question uses one, and the test would catch a new one of
   this type.
2. `components/practice/californiaPracticeGraphs.test.ts:253`: the test skips angles
   under 45°, the "?" label and textbook figures. The gate document says this for
   narrow angles and textbook figures, but not for "?". I checked these separately and
   they are fine today.
3. `components/practice/californiaPracticeGraphs.test.ts:253`: the test stops at the
   first bad figure, so on BASE it reports `q05` but not `q38`. I confirmed separately
   that `q38` is also over the limit.

## Not checked

- The figures in the running app, in dark mode or on a phone. I drew them from the
  question data with my own simple SVG script, which leaves out the app's text halo.
- The full regression suites, the production build and the GitHub `validate` check.
- The final evidence commit and admission record, which did not exist yet.
