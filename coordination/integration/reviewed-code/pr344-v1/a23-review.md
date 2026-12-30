# A23 review of PR344

Result: **approved-for-exact-pr344-required-check**

I am an AI subagent (`claude-code-subagent/a23_pr344`), not a human reviewer. I did not write this change. This approval covers only the exact PR344 required check. It grants no merge, deployment, preview or live authority. The owner decides whether to merge.

## Bindings I recomputed

- BASE `1058b72b8a05d4e18bbd86f38a4d121e410ecbde`: still remote `main` when I checked.
- SOURCE `e47a85a6e7a1d552ecf4b728c0122b38e0f9aebe`: only parent is BASE, and it is the current PR344 head. Tree `0fe644bf00b5c9fbfe54bffe84b1a817d0d47590`.
- TOOLING `37ba801ba1b728921a4693d7cd5069cad98cf9b1`: only parent is SOURCE. It changes exactly four files.
- Source inventory digest `440142495c95bb11a9ec6153f59062466c595d0c52a93ec492f131740c3281a9`; tooling inventory digest `e5ebbb2e8cad30aef852ed3d855141032fa53f1f6fe41f96008d6af98a818e37`. The gate script, the older pr295-e2 code and my own code built on plain git and SHA-256 gave the same values.
- `source-checks.json` SHA-256 `ce8d48d3f18fa04d3f7b577bbab2a2da880cc6a1fb69942604d5ee06952a6020`. The supplied `source-inventory.json` equals the recomputed inventory.

## Gate comparison

- Compared with the PR343 checker, only pins, names, workflow anchors, the source file list and the practice test count (29 to 30) differ. No rule was removed or loosened. The PR342 checker has the same rules.
- All 27 PR343 tests are kept. The only structural change is four added assertions that the PR342 and PR343 files stay untouched.
- The workflow equals `expectedWorkflow(BASE workflow)` byte for byte: one selector branch, one accepted mode and two steps are added, and earlier steps are unchanged. All six permission flags are false.

## Bypass attempts

I ran the real selector shell block from the workflow in a disposable clone. The evidence was synthetic and is not approval.

| Attempt | Outcome |
| --- | --- |
| Control: complete chain, PR event and exact merge push | selected |
| No evidence, SOURCE as head | `PR342_EVIDENCE_TREE` |
| No evidence, TOOLING as head | `PR342_TOOLING_DRIFT` |
| No evidence, all earlier admissions deleted | `CA_ACTIVATION_CHECKER_DRIFT` |
| Same clone, with the PR201 plan also deleted, legacy preflight called directly | `ACTIVATION_CODE_DRIFT` |
| PR343 or PR342 evidence copied in, verbatim or renamed | `PR344_SCOPE` |
| PR number 345 | `PR344_EVENT_PR` |
| Moved base in the event, or merged into the branch | `PR344_EVENT_PR` |
| Push merge onto a moved main | `PR344_EVENT_PUSH` |
| Extra empty commit | `PR344_EVENT_PR` |
| Extra commit adding a file | `PR344_EVIDENCE_TREE` |
| Source altered in the evidence commit | `PR344_EVIDENCE_PATHS` |
| Source altered in tooling, hashes recomputed | `PR344_TOOLING_PATHS` |
| SOURCE commit rewritten, real pins claimed | `PR344_TOOLING_PARENT` |
| Source altered, uncommitted | `PR344_DIRTY` |
| Same, hidden with assume-unchanged | `select` accepts it; `check` blocks with `REVIEWED_CODE_INDEX_FLAGS` |
| Squash merge | `PR344_EVIDENCE_PARENT` |
| Fast-forward push, or reversed merge parents | `PR344_EVENT_MERGE` |
| A23 rejected / A23 decision missing | `PR344_REVIEW` / `PR344_EVIDENCE_PATHS` |
| Earlier workflow step weakened, hashes recomputed | `PR344_WORKFLOW` |

## Source change

- I dumped all California questions at BASE and SOURCE: 2,310 each, same order. Exactly four differ: `us-ca-g6-g12-v2-s4-c01-q05`, `-q38`, `-q42` and `ccss-textbook-practice-v1-classify-triangles-q03`. Only `diagram.elements` differs. Prompts, answers, explanations and alt text are identical.
- I ran the shipped `anglePoints()` text over all 15,931 whole-degree pairs. Angles A and B are correct to rounding error, no triangle is mirrored, and the base is the longest side whenever the third angle is under 30 degrees.
- I looked at all four figures before and after. Before, the 82 and 96 degree labels sat in the middle, nearer the wrong corner's label. After, every label is inside the triangle beside its own angle, with no overlap.
- In all 25 triangles I measured (the "Two angles" questions plus classify-triangles q02 and q03), drawn angles are within 0.06 degrees and each label is nearest its own corner. This includes the narrow angles that the new test skips.
- The new test fails on BASE code (82 degree label 16.2 units off) and passes on SOURCE.

## Checks run

- Contract tests: 27 of 27 pass. Practice tests: 30 of 30 pass. Owner package gate: valid, no errors, 45 resolution checks. All match `source-checks.json`.
- The gate's own strict report parser accepted both test outputs under its cleaned environment.

## Findings

Critical: none.

Important: none.

Minor (all inherited from earlier admissions, none introduced here):

1. `scripts/promotion-reviewed-code-pr344.mjs:197-211`: reviewer identities are plain text, not signatures. My synthetic "approvals" passed `select`. The gate proves that records are consistent, not who wrote them. `docs/pr344-reviewed-code-gate.md:29-40` does not say this plainly.
2. `.github/workflows/promotion-shadow.yml:34-39`: the workflow and checker run from the PR head, so a PR that rewrote both could judge itself. The exact workflow and tooling bindings help only if people inspect the final head. Before merging, confirm that the evidence commit's parent is the TOOLING commit above and that it adds only the seven listed files.

The gate document is otherwise accurate, including its limits on the source test and the statement that reviewers are not human.

## Not checked

- The full `check` command did not finish here. It passed preflight, then stopped with `ENAMETOOLONG`, because the repository has 985-character paths and this folder's prefix exceeds the macOS path limit. I ran its three commands separately. The full-tree byte comparison did not run and must pass in CI.
- I did not see the figures in the running app; I drew them from the scene data with a simple SVG writer.
- I did not run type checking, the production build or other CI jobs, and did not confirm GitHub branch protection settings.
- The real evidence commit did not exist when I reviewed.
