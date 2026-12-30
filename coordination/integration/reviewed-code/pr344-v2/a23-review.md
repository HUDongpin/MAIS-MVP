# Second A23 review of PR344

Result: **approved-for-exact-pr344-required-check**

I am an AI subagent (`claude-code-subagent/a23_pr344`), not a human reviewer. I did not write this change. My first approval was pinned to an older main and does not count here. This approval covers only the exact PR344 required check on the commits below. It grants no merge, deployment, preview or live authority.

## Bindings I recomputed

- BASE `2d296367259ad1e28b4c80252cca38bba3a173fd`: still remote `main` when I checked.
- SOURCE `2a7ac1bd30dbc58bd352486e78bf2579113cb2d1`: parents `30dc51903fb5656343360b9c1b920f84f05a6f4b` and BASE. Tree `c56e5aa1b1a8410aeddbda508faf4e7decafb0f5`.
- TOOLING `20874387010895cbb3be3036b51156b64e3c1dc7`: only parent is SOURCE. It changes exactly four files.
- Source inventory digest `440142495c95bb11a9ec6153f59062466c595d0c52a93ec492f131740c3281a9`; tooling inventory digest `9629e24ccf2d13544d985639831e76744ad9628a0c6d138cb38e3ef557a2dd24`. The gate script, the older pr295-e2 code and my own code built on plain git and SHA-256 gave the same values.
- `source-checks.json` SHA-256 `73447e62b98ab509a9cc8b1709207338625d6c4fc75ab2979665e7d00bd0a01a`. The supplied `source-inventory.json` equals the recomputed inventory.

## The move to the new main

- `30dc51903` has the same tree as `e47a85a6e`. Re-merging the two parents of SOURCE gives SOURCE's tree with no conflicts.
- The diff from BASE to SOURCE is byte-identical to the one I reviewed before.
- I dumped all 2,310 California questions at the new BASE and SOURCE. Both dumps are byte-identical to my dumps from the old BASE and source, so PR341 changes no question. The same four questions differ, only in `diagram.elements`. The figure code and renderer files are unchanged by PR341.

## Gate comparison

- Compared with the version I reviewed, the checker changes only its pins, the list of source parents, the workflow anchors (now PR341), the evidence folder (`pr344-v2`) and comments. No rule changed.
- The test file gains two assertions and loses none.
- The workflow equals `expectedWorkflow(BASE workflow)` byte for byte, so earlier steps are unchanged. All six permission flags are false.

## Bypass attempts

I ran the real selector shell block from the workflow in a disposable clone. The evidence I made was synthetic and is not approval.

| Attempt | Outcome |
| --- | --- |
| Control: complete chain, PR event and exact merge push | selected |
| No evidence, SOURCE head / TOOLING head | `PR341_EVIDENCE_TREE` / `PR341_TOOLING_DRIFT` |
| No evidence, all earlier admissions deleted | blocked, exit 2 (code not captured this time) |
| PR341, PR342 or PR343 evidence copied in, verbatim or renamed | `PR344_SCOPE` |
| PR number 345; moved base in the event or merged in | `PR344_EVENT_PR` |
| Merge pushed onto a moved main | `PR344_EVENT_PUSH` |
| Extra commit, empty / adding a file | `PR344_EVENT_PR` / `PR344_EVIDENCE_TREE` |
| Source altered in evidence / tooling / SOURCE / worktree | `PR344_EVIDENCE_PATHS` / `PR344_TOOLING_PATHS` / `PR344_TOOLING_PARENT` / `PR344_DIRTY` |
| Altered source hidden with assume-unchanged | `select` accepts it; `check` blocks with `REVIEWED_CODE_INDEX_FLAGS` |
| Squash merge | `PR344_EVIDENCE_PARENT` |
| Fast-forward push, or reversed merge parents | `PR344_EVENT_MERGE` |
| A23 rejected / decision missing | `PR344_REVIEW` / `PR344_EVIDENCE_PATHS` |
| Earlier workflow step weakened | `PR344_WORKFLOW` |

Reusing the withdrawn v1 approvals (the committed A23 files are the ones I wrote):

| Attempt | Outcome |
| --- | --- |
| v1 folder restored on the new tooling | ignored, then `PR341_TOOLING_DRIFT` |
| v1 files copied to `pr344-v2`, verbatim or with paths renamed | `PR344_SCOPE` |
| New admission bound to the genuine v1 reviews, with or without renamed paths | `PR344_REVIEW` |
| Old v1 checker swapped into the new tooling | `PR344_BLOB` |
| Old v1 head with an event on the new main | `PR344_EVENT_PR` |

The old v1 head is still accepted if the event names the old main, as designed. See finding 1.

## Checks run now, on TOOLING

- Contract tests: 27 of 27 pass. Practice tests: 30 of 30 pass. Owner package gate: valid, no errors, 45 resolution checks. All match `source-checks.json`.
- The gate's strict report parser accepted both test outputs under its cleaned environment.
- All 12,426 files in my clone hash to their index entries, the index equals the TOOLING tree, and no file has a hidden-change flag.
- In 25 measured triangles, drawn angles are within 0.06 degrees and each label is nearest its own corner.

## Carried over from my first review, with identical inputs

- I looked at the four figures before and after. My regenerated drawing file has the same hash as the one I looked at.
- `anglePoints()` is correct for all 15,931 whole-degree pairs. That file and the triangle helper are unchanged.
- The new label test fails without the fix. Its file and the pre-fix question data are unchanged.

## Findings

Critical: none.

Important: none.

Minor:

1. When I checked, the remote PR head was still the old evidence commit `2b5605f8e`, and GitHub reported it as conflicting. Any green result there belongs to the old main. Merge only after the check passes on the new evidence commit.
2. `scripts/promotion-reviewed-code-pr344.mjs:203-217` and `.github/workflows/promotion-shadow.yml:34-39`: reviewer identities are unsigned text, and the checker runs from the PR head. Both limits are inherited, and `docs/pr344-reviewed-code-gate.md` now states them. Before merging, confirm that the evidence commit's only parent is TOOLING and that it adds only the seven listed files.

The gate document is accurate, including the added limits.

## Not checked

- The full `check` command cannot finish in this folder, because the repository's 985-character paths exceed the macOS path limit here. My file hash comparison covers similar ground on TOOLING, but the command itself must pass in CI.
- I did not see the figures in the running app.
- I did not run type checking, the production build or other CI jobs, did not confirm branch protection settings, and did not review PR341 itself.
- The real evidence commit did not exist when I reviewed.
