# A23 review of PR 343

**Result: approved-for-exact-pr343-required-check**

I am an AI subagent (identity `claude-code-subagent/a23_pr343`), not a human reviewer. I did not write this change. This approval covers only the exact required check for the commits below. It grants no merge, deployment, preview, content or live authority.

## Bindings I recomputed

I computed these with my own script, not the repository's functions.

- BASE `42255b3efa42a48a25066f3991ffc4cc71c0c7cc` (live `main` when I checked)
- SOURCE `4bedae45082a2f1d7896b7cc1af344dd050023f9`, tree `9934fc06e22f5c54b50891382d328c7e1c05116f` (live PR 343 head when I checked)
- TOOLING `d72965c670e8955b0f42fe0e4da519895bfbdca3`, tree `bb828da0dcdb774fc6591d3cbc2e4ff588f9fac2`, single parent SOURCE
- Source inventory digest `d08f60f46c5a35bc4866fc6ae847fac1f7e515872ce36e7f59a1eefc78aaaa3e` (9 files, all mode 100644)
- Tooling inventory digest `cafb9c7bf81fd931616a05bcac6fb729ba396a959dbabc154890fcfe9b579d98` (4 files, all mode 100644)
- `source-checks.json` SHA-256 `ee78aa9dbbeac5d0c4f7bbf629f86e0f9ab45ceeec5533ef08e5153ebeb70d79`
- The recorded source inventory equals mine. BASE..SOURCE holds exactly four commits, with the pinned parents. The workflow equals `expectedWorkflow(BASE)`.

## Findings

**Critical:** none. **Important:** none.

**Minor (do not block)**

1. **The audit scripts still describe a human ledger.** `scripts/audit-us-ca-ccss-textbook-k5-explanations.mjs:15`, `:18` and `:363` say the ledger is human-reviewed and that a human must check a change before it is updated. `scripts/audit-us-ca-ccss-textbook-k5-independent.mjs:17` says "human review ledger". This change refreshes 33 explanation records and 3 answer records after an AI review, and nothing in the ledgers marks those records as AI-reviewed. The comments predate this change, but they are now wrong for these records. They should be corrected, or a human should review the 33 items.
2. **The known limits omit the 3 answer-ledger entries.** `docs/pr343-reviewed-code-gate.md:26-28` names only the 33 explanation entries as AI-reviewed. `count-to-100-q03`, `two-patterns-graph-q02` and `divide-two-digit-q02` also got new digests and reasons in the answer ledger.
3. **The known limits name only the Grade 6-12 audits as failing** (`docs/pr343-reviewed-code-gate.md:32`). That is accurate but incomplete. Six other California audits I ran also exit non-zero on both BASE and SOURCE: source-pack parity (32 issues on SOURCE), K-5 visible explanation consistency, K-5 visible prompt solvability, exercise inventory, question alignment and lesson content. So does lesson equations. None got worse.
4. **One merge was not automatic.** `4270d8536` had a text conflict in `coordination/content-qa/2026-12-26-us-ca-practice-math-audit.md`, which the gate doc does not mention. It was resolved by hand in that file only, and no text from main is lost.
5. The 12 changed pack items keep the status `accepted-ccss-textbook-hand-check`, as all 810 items do. The status does not say who checked the new wording.
6. A symlinked tooling document fails with the code `PR338_INVENTORY`, from the imported inventory reader. It fails closed; only the name may mislead.

## Checker, tests and workflow

- Against the PR 340 checker, the differences are the commit, tree, digest and path pins, the parent map, names and error codes, workflow anchors, identities, the scope text, and the practice test list. The list drops three files for code this change does not touch, so the count goes from 41 to 29. No validation rule is removed or relaxed.
- The tests differ in names, the path count (9), the rejected PR numbers, and two added assertions that PR 340 files are preserved.
- The workflow change is one selector branch, one accepted mode and two steps, all placed before the PR 340 ones. No older checker, test or record changed between BASE and TOOLING.
- In a disposable clone I built synthetic evidence chains and ran the real selector step from the workflow, with the PR 340 and PR 338 admissions also present. The valid PR event and the exact post-merge push both select `reviewed-code-pr343`.
- These were all rejected:
  - events: PR 340, 342 and 344, moved base, other base branch, fork head, merge queue, manual dispatch, wrong push `before` or ref
  - merges: squash, reversed, octopus, fast-forward, other base, altered tree, later commits
  - files: an extra file, an edited older record, checker or workflow step, an edited source file, a changed source commit, executable modes, symlinks, an untracked file
  - records: missing, rejected, mismatched, wrong-identity or future-dated reviews, changed report or checks bytes, wrong digest, widened or extra permissions, extra keys
- A file edit hidden with an index flag passes `select` but is rejected by the materialization test that `check` runs before and after its commands.
- TOOLING without evidence is rejected by the PR 340 selector, as expected.

## Source integrity

- Only the 9 pinned files change. There is no code, API, dependency or lock file change, and I found no secrets.
- Re-merging the parents of SOURCE gives exactly its tree. The net change against BASE has the same size, file by file, as the original content commit plus its log line.
- In the question pack 12 of 810 items change, and only in prompt, explanation and `independentSolution`. No answer or option changes.
- Rebuilding the `ccss-textbook-claude-v1` snapshot from its chapter files reproduces the committed `source.json`.

## CA004 and PR 308 records

- The old digests of the three chapter files appear only in frozen records: the CA003 and CA004 candidates, a CA004 diagnostic observation and an old session log. The CA004 checker reads the candidate files at a pinned historical commit, not from current main.
- `ca004-currentness-finalize.yml` runs only on one old branch or by manual dispatch. It completed on main on 2026-11-02. It requires current main to be the exact PR 308 merge with an exact tree, so it could not pass on BASE either. This change breaks nothing there.
- The runtime loader imports `source.json` directly and checks no digest.
- The CA003 and CA004 contract tests pass 145 of 145 on BASE, SOURCE and TOOLING.
- Leaving the frozen records unedited is right: they describe what was reviewed then. They must not be cited as a review of the two new "≈" signs.

## Ledger refresh

The refresh is acceptable for this check. The pull request, gate doc and audit record all say the reviewer was an AI and that its second approval is not fully independent. The project contract assigns content review to an agent role and does not require a human. Earlier ledger refreshes on main also used AI solvers. No new text claims human review. The old script comments do conflict with this, which is finding 1. No CI job runs these audits, and the admission keeps `contentApproval` false.

## Content

I read all 12 changed questions, all 33 refreshed records and both chapter checks, and worked the answers myself. The arithmetic and reasoning are correct, and every stored answer matches. The three prompts now allow one answer. The figures attached in code to the changed items agree with the new wording. 25/3 ≈ 8.33 and 1/3 + 4 ≈ 4.33 are right.

`measure-line-plot-q01` does differ between the pack and the textbook source, on BASE as well, as the gate doc says.

## Commands run

| Check | Result |
|---|---|
| Contract tests (TOOLING) | 27 of 27 |
| Practice tests (TOOLING) | 29 of 29 |
| Owner package gate (BASE, SOURCE, TOOLING) | valid, 45 resolution checks |
| `type-check` (SOURCE) | exit 0 |
| `test:release-governance` (TOOLING) | 164 pass, 0 fail, 11 skipped |
| `test:ccss-textbook` (BASE, SOURCE, TOOLING) | pass |
| K-5 explanations audit | BASE fails (24 inputs, 9 explanations unreviewed); SOURCE passes 336 of 336 |
| K-5 independent answer audit | passes on both |
| `audit:us-math-items` script | exit 0 on both, identical output |
| Grade 6-12 explanation and answer audits | exit 1 on both, identical output |

These agree with `source-checks.json`.

GitHub CI, read with `gh`, on exactly SOURCE: `validate`, the browser, end-to-end and PostgreSQL jobs pass. Only `promotion-shadow-gate` fails, with `PR340_EVIDENCE_TREE`, as expected without an admission.

## Limits

- I did not run the full `check` command, because of the macOS path length limit. I ran its three commands separately.
- I relied on CI for the production build and the other slow steps.
- I did not verify statements about who wrote the change or the tooling.
