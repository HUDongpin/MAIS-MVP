# A23 review of PR 340 (new commits)

**Result: approved-for-exact-pr340-required-check**

I am an AI subagent (identity `claude-code-subagent/a23_pr340`), not a human reviewer. I did not write this change. This approval covers only the exact required check for the commits below. It grants no merge, deployment, preview, content or live authority.

**This supersedes my earlier rejection** of SOURCE `fb5e56710` / TOOLING `70a48bc39`. I rejected that version because 30 simplified prompts broke `audit:us-math-items`, a step of the required `validate` check. That is fixed here without weakening the audit, so the reason for rejection is gone.

## Bindings I recomputed

- BASE `7f561fec10ec5e540872a50f30dea3493f1b08e7` (live `main` when I checked)
- SOURCE `b5e8d2494f47fb3404d24c7bf69f47c9cda6d5d0`, tree `ca9d2dffaca262036ecc3be3bb423b0534ef689b`
- TOOLING `af9797c072124766882660ccf79ee3eddc0b49ba`, tree `253743b2855ef9198b3e4b712264937c982d5974`, single parent SOURCE
- Source inventory digest `71c8973ecb6d284cd5c5dad904a58848e61929302a6bd8ed6a19baec64086595` (25 files, all mode 100644)
- Tooling inventory digest `742c6f55442cc85595bb2e2167c72b1cbd8e08660718d506ad37fdab74571e15` (4 files)
- `source-checks.json` SHA-256 `9d7803243c99778becf61af7f83577ba8fec3007abc1fb73fa486aa904bed08b`
- The recorded inventory equals mine. All seven pinned commits have the pinned parents. The workflow equals `expectedWorkflow(BASE)`.

## Findings

**Critical:** none. **Important:** none.

**Minor (do not block)**

1. 184 of the 336 K-5 review ledger items show a figure attached in code that the ledger digests do not cover. The gate doc and audit record now say so.
2. `scripts/audit-us-ca-ccss-textbook-k5-independent.mjs:17` still says "human review ledger", although seven entries come from an AI review in this change. The gate doc and audit record label it correctly. The label was already inaccurate before this PR.
3. Some changed items keep superseded `independentSolution` wording, and changed textbook items keep the `accepted-ccss-textbook-hand-check` status.
4. Grade 8 public question data is 1121 KB raw against 219 KB without figures (62 KB against 12 KB gzipped). Disclosed.
5. The privacy test checks only the top-level keys and the text alternative of a scene, not its elements.
6. A failure in the imported inventory reader reports the code `PR338_INVENTORY` from the PR 340 checker. It still fails closed; only the name may mislead.

My earlier Minor findings on answers in text alternatives, one-language scene labels, the undisclosed S6 digest and slow contract tests are resolved.

## Re-run on these commits

**Audit solver change (`431a2ad86`).** It is not a weakened safeguard.
- The audit exits 0 on BASE and SOURCE with identical reports: 1500 solved and matched, 0 unparsed, 0 mismatched. `scripts/solvability-provenance-baseline.json` is unchanged.
- In a disposable clone I replaced the stored answers of all 30 simplified items with wrong ones. The audit exited 1 and flagged all 30.
- The new patterns only add an implied coefficient of 1, an omitted term of 0 and a root of 0. The answers are still computed from the prompt.

**Legacy-successor contracts.** The attempt 008 and 009 manifests pin a historical copy of the audit script (`8ce651de...`), read from an old commit. The current script already differed from it on BASE. The checker records the current bytes and does not pin them. Its tests and the audit-alias tests pass on BASE and TOOLING (8 and 2).

**Merge (`498a5db43`).** Re-merging the two parents gives exactly the committed tree. Four files were touched on both sides. I compared the three data files field by field across the common ancestor, both sides and SOURCE: 19, 4 and 2 fields were changed by both sides, always to the same value, and nothing was lost. The fourth file, the pack build script, equals BASE.

**Last fixes (`b5e8d2494`).**
- `counting-ten-frame-q01` and `scaled-graphs-q01` no longer state the answer. I viewed both drawings: ten counters in a 2 by 5 frame, and four symbols. Across the 451 textbook figures, only these two text alternatives changed.
- One-language scene labels are completed. The inputs that crashed before now validate and render in English, Traditional and Simplified Chinese. Hostile inputs are still rejected or escaped.
- All 2,310 California public questions carry only allowed fields, and all 1,347 figures normalize, validate and render.

**Gate.** Compared with the PR 338 checker, the differences are pins, names, anchors, an exact path list instead of area prefixes, the practice tests, and keeping output of a failed command.
- The imported inventory reader gives the same digests as the original for both ranges and throws on bad revisions. It accepts only regular file modes and checks object id, size and end of data for each blob.
- I repeated the synthetic chains in a disposable clone. The valid PR event and the exact post-merge push are accepted. Every other case that reached `select` is rejected: wrong PR (including 338), moved base, fork, later commits, squash, reversed, octopus and altered merges, extra files, edited older checker or workflow steps, widened permissions, missing, rejected, swapped or mismatched reviews, unsafe modes, a symlinked report and untracked files. A symlinked tooling document is refused by the inventory reader itself.
- With the PR 338 and PR 340 admissions both present, the real workflow selector step chooses PR 340. No older promotion checker or record is changed.

**Local tests on TOOLING.** Contract tests 27 of 27 (75 s, against 1065 s before under heavier load), practice tests 41 of 41, owner package gate valid with 45 resolution checks, `type-check` exit 0. The one failing privacy test case fails on BASE too.

**California textbook audits.** The numbers in the gate doc are right: K-5 explanations 20 to 24 unreviewed, Grade 6-12 21 to 26, and the K-5 answer audit fails on BASE and passes on SOURCE. No CI job runs them.

**GitHub CI, read with `gh`.** On exactly SOURCE, `validate`, the browser, end-to-end and PostgreSQL jobs pass. Inside `validate` I confirmed the item audit, component, question bank, visualization and build steps. Only `promotion-shadow-gate` fails, with `PR338_EVIDENCE_TREE`, as expected without an admission.

## Carried over from my earlier review (content unchanged)

- Reading every changed prompt, option and answer, and the text alternatives of the 451 textbook figures, plus viewing 84 figures as images. I found no mathematical error. I did not re-solve the whole bank.
- The comparison of the shared display code over the JSON content under `data/`. The affected strings I sampled improve. Lesson text held in TypeScript was not compared.
- The secrets, API and dependency check of the earlier commits. The new commits add none.

## Limits

- The full `check` command cannot finish on this machine: a deeply nested historical path exceeds the macOS path limit in my scratch directory (`ENAMETOOLONG`). I ran its three commands separately. The PR 338 gate, which uses the same materialization function, passed on GitHub's Linux runner.
- I did not repeat the slow `validate` steps locally and rely on the CI result for them.
