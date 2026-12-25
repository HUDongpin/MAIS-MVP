# A23 review of PR336: README admission, second version

**Result: APPROVED for the exact documentation required check only.** No Critical, Important or Minor finding is open.

Reviewer: `claude-code-subagent/a23_pr336`, an AI subagent (Claude Code). This is not a human review. The owner decides whether to merge.

This approval covers one README rewrite, one session log and the finite check that admits them. It grants no live, preview, deploy, content, whole-pack or historical authority.

## Bindings computed for this review

| Item | Value |
| --- | --- |
| BASE | `4671a97c13e7edabc0643092209ac825219dd99b` (also live `main` when queried) |
| SOURCE | `048e3c3308461a6d118fe1aa1585879bf74dc346` |
| SOURCE tree | `fcf7260a884302fac29fca0caa941a4f20c28da1` |
| Source inventory digest | `8d8b9b3b9a23c001b8f32fd889acd309b7240a898ee10a879779ef985bff76bc` |
| TOOLING | `86a5b1402c8714e34595e119965a3440ee16f36c` |
| TOOLING tree | `2ea1c6266d979ec267b1868fda3994fac033626c` |
| Tooling inventory digest | `a77b93d6aae0de681b8522089acd4b7677bdcdedd76b5a7303c3b79bf82255c5` |
| source-checks.json raw SHA-256 | `73ef44de9b1e89a0e2a7b12fedea74fe7024a17adf2a07f85afd77e9c07ec308` |

Digests came from the exported `inventory` and `digest` functions. Paths, modes and object IDs were cross-checked with `git diff --raw`, and raw file hashes with `git show` piped to `shasum`. The commits form the documented single-parent chain from BASE to TOOLING. The recorded source inventory equals the one computed here, and the recorded checks name these commits and this tooling digest.

## Earlier findings

The first version (SOURCE `424dc5b04ca9fbb3a5d70832da3484047b3181fa`) was rejected by this role. All three findings are resolved:

| Earlier finding | Now |
| --- | --- |
| Important: Florida textbook beta listed as current | `README.md:13` says "in preparation; not open to learners yet" |
| Minor: Arkansas lacked a sign-up qualifier | `README.md:12` says "not offered on the sign-up or login pages yet" |
| Minor: the session log overstated its comparison | The log names the files that settle the claims and records the correction |

## README claims

Every claim was checked against the code at SOURCE. Counts come from loading the live topic, lesson and question aggregates and calling `getPublicQuestionsFromStore` for four states and 13 grades.

| Claim | Verdict | Evidence |
| --- | --- | --- |
| California textbook and lesson beta | Supported | 64 live lessons, with some in every grade from K to G12 |
| California practice, K to G12 | Supported | 30 to 305 questions in every grade |
| California adaptive practice, K to G5 | Supported | `adaptiveContentUnavailableFor`: K to G5 open, G6 to G12 blocked |
| California is the only US state offered at sign-up | Supported | `app/register/page.tsx:201` and `:211` list only California for the US |
| Arkansas practice questions, K to G5 | Supported | 250 questions per grade from K to G5, none from G6 |
| Arkansas not offered on the sign-up or login pages | Supported | Absent from registration; hidden at `app/login/page.tsx:175` |
| Florida G6 to G8 in preparation, not open | Supported | 0 topics, lessons and questions; `lib/server/questionStore.ts:132` returns an empty list. A candidate G6 to G8 package exists in `data/usFloridaMiddleSchoolTopics.ts` |
| North Carolina in preparation, not open | Supported | 0 topics, lessons and questions; `contentUnavailableFor` returns a "not open" message |
| K3 to G12 is the target; the selector starts at Kindergarten | Supported | `data/grades.ts` starts at `K`. The target range is the owner's decision, and the README says K3 and K4 still need to be added |
| US accounts use English only | Supported | `components/ui/LanguageToggle.tsx` offers only English to all four US tracks and resets other saved choices |
| Grade ID mapping | Supported | `lib/i18n.ts` returned K, G1 to G6 for `P1` to `P6`, and G7 to G12 for `S1` to `S6` |
| Other tracks offer Simplified and Traditional Chinese | Supported | `LanguageToggle.tsx` options |
| A starter item for every roadmap topic | Supported | 0 of 441 live topics lack a question |
| Named paths: `data/grades.ts`, `data/topics.ts`, `data/ccssStandards.ts`, `lib/curriculumProfile.ts` | Supported | All exist |

The session log's statement that Florida has no live content also holds. One Florida visualization lab remains in a generated catalog, but it is on the candidate hold list in `threeDSceneMath.ts`. The direct-route lookup returned nothing for it, and the main lab catalog has no Florida entry.

README text that this change did not touch was not audited, apart from the starter-item claim.

## Tooling changes since the first version

The whole old-to-new diff was read. It touches five files: the README, the session log, the gate document, the checker and its test.

- **Checker:** only the pinned SOURCE, lineage, tree, inventory digest and test count (23 to 26) changed. No rule changed.
- **Tests:** one test was widened to cover a rejected verdict and a review with live permission. Three were added, for invalid review times, other event names, and squash, reversed or content-changing merges.
- **Workflow:** byte-identical to the first version. It again equals the checker's exact transform of the BASE workflow, so earlier selector branches and steps are preserved.

## Authority

- All six permission flags are pinned to false, and a review must carry `liveAllowed: false`. The workflow token is `contents: read`. The new steps only run the checker and upload its proof.
- BASE and TOOLING differ in six paths only: the README, the session log, the workflow, the gate document, the checker and its test. All application code, data, dependencies, earlier checkers, receipts and evidence are byte-identical. No candidate content becomes reachable.
- Reuse is blocked by the pinned PR number, repository, base, source chain, tooling parent and evidence head. After merge, only the exact two-parent merge of BASE and evidence passes.
- The production release workflow is unchanged, and the part read shows a manual `workflow_dispatch` trigger. Hosting-provider settings outside the repository were not inspected.

## Gate document

`docs/pr336-documentation-gate.md` matches the checker on scope, pinned commits, evidence files, accepted events, failure cases and permissions. GitHub lists both `validate` and `promotion-shadow-gate` as required on `main`. The document also says an A11 decision on the first version is superseded. This review did not read any A11 output, so it does not confirm that decision's content.

## What was run

| Check | Result |
| --- | --- |
| `node --test --test-reporter=tap scripts/promotion-docs-pr336.test.mjs` | 26 tests, 26 pass, 0 fail, 0 skipped |
| `node scripts/release-package-gate.mjs --json` | Exit 0, valid, no errors, 45 owner resolution checks |
| Bindings, recorded evidence and workflow transform | All match |
| Live aggregates, question store, availability, grade labels and lab lookup, loaded with a temporary Node hook | Results above |
| `git diff --check` from BASE to TOOLING | Clean |

The checker logic not shown in the old-to-new diff was read in full during the first review and is unchanged. That reading is relied on here. The tests, gate, digests and content counts were all rerun for this version.

## Limits

- Full tree materialization was not verified: this worktree is sparse. Excluded paths were compared through Git objects only. The Ubuntu required check must cover it.
- The checker's `select` and `check` commands were not run on the real evidence commit, because it does not exist yet. The contract tests use synthetic evidence.
- No type check, build, browser session or repository question-bank test was run.
- The live site was not checked.
- This approval is void for any other SOURCE, TOOLING or evidence bytes.
