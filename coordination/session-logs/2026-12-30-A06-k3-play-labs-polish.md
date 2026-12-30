# 2026-12-30 A06 California K–3 play labs: follow-up fixes

- Lane: A06 (Visualization Lab)
- Owner: repository owner
- Branch: `claude/k3-play-labs-polish-20261230`
- Baseline: `1058b72b8` (`origin/main`, the PR342 merge)
- Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/346
- Creation date: 2026-12-30
- Expected closeout date: 2027-01-06
- Scope: the minor findings left open by the PR342 reviews, in `components/visualizations/kidplay/` only.
- Fixed: basket labels fit three across on phones; no game shows the same words and picture twice (or, without a picture, the same words and right card), whatever the wrong cards, colours or order; "Same" and "=" no longer come at a fixed turn, and no turn favours one card; help messages clear when the child fills, hops or adds a cube; screen-reader text no longer gives the total for the jug, ten frames and scaled charts; pictures in "Find it" and "Which makes it?" are larger on phones.
- Kept on purpose: the halfway turn in "Round it" always rounds up, and screen-reader text for one-to-one charts still gives each row's count.
- Overlap: PR341 (`claude/viz-lab-math-fixes-20261226`) and PR344 (`claude/ca-angle-label-20261230`) merged first; neither shares a file with this slice.
- Review: the first A11 and A23 reviews would have rejected the change. Fixed since: the jug text gave the answer at 1 to 4 liters, and "Which is more?" could ask one pair of fractions twice with the bars swapped. "Same amount" now also uses five different fractions.
