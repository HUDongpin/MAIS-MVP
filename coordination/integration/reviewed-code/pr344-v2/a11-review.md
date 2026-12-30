# A11 second review of PR344

**Result: approved-for-exact-pr344-required-check.** Critical 0, Important 0, Minor 2.

I am an AI subagent (`claude-code-subagent/a11_pr344`), not a human reviewer. I did
not write this change. This replaces my first approval, which no longer applies because
PR341 merged first. It covers only the exact commits below and grants no merge,
deployment or live authority.

## Bindings I recomputed

- BASE `2d296367259ad1e28b4c80252cca38bba3a173fd`. A live query showed it is `main`.
- SOURCE `2a7ac1bd30dbc58bd352486e78bf2579113cb2d1`. Parents: `30dc51903fb5656343360b9c1b920f84f05a6f4b`, then BASE.
- TOOLING `20874387010895cbb3be3036b51156b64e3c1dc7`. Its only parent is SOURCE.
- Source inventory digest `440142495c95bb11a9ec6153f59062466c595d0c52a93ec492f131740c3281a9`, the same as last time.
- Tooling inventory digest `9629e24ccf2d13544d985639831e76744ad9628a0c6d138cb38e3ef557a2dd24`
- `source-checks.json` SHA-256 `73447e62b98ab509a9cc8b1709207338625d6c4fc75ab2979665e7d00bd0a01a`

My own script, built on plain git commands, gave the same two digests. The recorded
inventory equals the recomputed one.

## Claims tested

- **The branch history is as described.** `30dc51903` has the exact tree of
  `e47a85a6e`. Merging its two parents again gives SOURCE's tree without conflicts.
  The content diff against the new BASE is byte-identical to the one I reviewed. The
  checker pins the parents of all five commits that are not in BASE.
- **PR341 does not affect these questions.** Outside `components/visualizations`,
  docs, records, scripts and the workflow, it changes only `data/visualizationLabs.ts`.
  I exported all 2,310 California questions at the old and new BASE, and at the old and
  new SOURCE. Each pair is byte-identical. The same four drawings change, nothing else.
- **The gate rules are unchanged.** Compared with the checker I reviewed before, only
  the pins, parent list, evidence folder, workflow anchors and comments differ. The
  tests gain two assertions. The workflow equals the exact expected insertion into
  BASE's file.
- **The first approvals cannot be reused.** I tried it in a throwaway clone:
  - All v1 records copied into the v2 folder: blocked, `PR344_SCOPE`.
  - v1 reviews with a freshly built, correct admission: blocked, `PR344_REVIEW`.
  - Only the v1 folder restored: blocked by the PR344 and PR341 checkers.
- **The document is accurate**, including the added limits on the "?" label, on
  reviewer identity and on the checker running from the PR head.

## Run now on TOOLING

| Check | Result |
| --- | --- |
| Three practice and figure test files | 30 of 30 pass |
| PR344 contract tests | 27 of 27 pass |
| `npm run type-check` | pass |
| `scripts/release-package-gate.mjs --json` | exit 0, 45 resolution checks |

## Carried over from my first review, not rerun

The source files, questions and drawing code are byte-identical, so these still hold:

- Every angle is drawn at the correct corner, across 13,861 angle pairs.
- I looked at the four figures before and after. The new labels are clear, with no
  overlap or clipping. I found no misplaced label in other California figures with angle arcs.
- The new test fails on the old drawing code and when the corner mapping is swapped.

## Findings

**Critical:** none. **Important:** none.

**Minor** (both carried over; neither affects a current question)

1. `data/usCaliforniaPracticeGraphs.ts:113`: the 30° cutoff fits today's questions but is
   not a general guarantee. Some unused angle pairs, such as 60°/90°/30°, would still get
   a misplaced label. The new test would catch such a question.
2. `components/practice/californiaPracticeGraphs.test.ts:253`: the test stops at the first
   bad figure, so on the old code it reports `q05` but not `q38`.

My earlier note about the "?" label is resolved: the document now states that limit.

## Not checked

- The figures in the running app, in dark mode or on a phone.
- The full regression suites, the production build and the GitHub `validate` check.
- The final evidence commit and admission record, which did not exist yet.
- GitHub's view of the new commits. When I looked, the PR head there was still
  `2b5605f8e`, and SOURCE and TOOLING had not been pushed.
