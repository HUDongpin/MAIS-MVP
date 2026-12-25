# A11 independent review: PR336 documentation admission

Result: **approved for the exact documentation required check only**.
Open Critical findings: 0. Open Important findings: 0.

The reviewer is an AI subagent (`claude-code-subagent/a11_pr336`), not a human
reviewer. It did not write the change and did not read any other reviewer's
output. This approval grants no merge, deployment, preview, content or live
authority. The repository owner decides whether to merge.

This is a second review. The first A11 approval covered SOURCE `424dc5b04ca9`
and TOOLING `da842bbe446f`. It is superseded and must not be reused. It also
contained a mistake: it reported no false README statement, although that
version listed the Florida textbook beta as current coverage.

## Bindings verified

| Item | Value |
| --- | --- |
| BASE | `4671a97c13e7edabc0643092209ac825219dd99b` |
| SOURCE | `048e3c3308461a6d118fe1aa1585879bf74dc346` |
| SOURCE tree | `fcf7260a884302fac29fca0caa941a4f20c28da1` |
| SOURCE lineage | SOURCE, `424dc5b04ca9fbb3a5d70832da3484047b3181fa`, `105c8febc9156655f8e2d1aa0a402bd9ed45a7b4`, `5a443d5b03d25f01054e722ac559c303d5556037`, BASE; each commit after BASE has one parent |
| Source inventory digest | `8d8b9b3b9a23c001b8f32fd889acd309b7240a898ee10a879779ef985bff76bc` |
| TOOLING | `86a5b1402c8714e34595e119965a3440ee16f36c`, sole parent SOURCE |
| TOOLING tree | `2ea1c6266d979ec267b1868fda3994fac033626c` |
| Tooling inventory digest | `a77b93d6aae0de681b8522089acd4b7677bdcdedd76b5a7303c3b79bf82255c5` |
| source-checks.json raw SHA-256 | `73ef44de9b1e89a0e2a7b12fedea74fe7024a17adf2a07f85afd77e9c07ec308` |
| source-inventory.json raw SHA-256 | `28c381e971a770a5b521a48d131e5ff854a175c78fa4d4a98b2885cfb4ed4969` |

Both inventory digests came from the exported functions and matched a separate
Python calculation built only from `git diff --raw` and `git cat-file`. The
source inventory file equals the recomputed inventory. SOURCE changes exactly
two files and TOOLING exactly four, all mode 100644. No app, data, dependency or
lock file changes.

## What was run on this TOOLING

| Check | Observed result |
| --- | --- |
| Contract tests, Node 24.15.0 | 26 tests, 26 pass, 0 fail, 0 skipped |
| The same TAP output through the gate's own parser | accepted at 26, rejected at 25 |
| Owner package gate, direct and in the gate's command environment | valid, 0 errors, 45 resolution checks |
| Release governance trio | 175 tests, 164 pass, 0 fail, 11 skipped; the skipped names equal the list already in the PR308 checker |
| `git diff --check` from BASE to TOOLING | clean |
| Own adversarial script in disposable repositories | 60 of 60 expected outcomes: 2 accepted, 58 rejected |

The two accepted cases used the real TOOLING commit and the real checks and
inventory files with synthetic reviews: the exact PR event, and the exact
`[BASE, evidence]` merge. Rejected cases included other event names, a
fast-forward push, a squash, reversed parents, an octopus merge, merges with a
changed tree or wrong second parent, a later commit, a moved base, altered or
missing evidence, unsafe modes, a symlink, swapped or widened reviews, a future
review time, evidence deleted and re-added, and bad command-line arguments. Five
cases were added for this round: the superseded A11 approval, reviews bound to
the superseded source or tooling, the superseded tooling commit, and the new
tooling files placed on the superseded source. All five were rejected.

## Changes since the superseded tooling

The whole difference was read.

- The checker changes only the pinned SOURCE, its lineage, tree and inventory
  digest, and the test count from 23 to 26. All other checker lines are
  identical, so the first-round comparison with the PR293 checker still holds:
  the lineage check is at least as strict, and dropping the owner-tests command
  is acceptable because the owner configuration is unchanged. Those three tests
  are in the release governance suite, which the required `validate` check
  runs, and they passed again here.
- The workflow file is byte-identical to the superseded tooling. Removing the
  insertions was checked again and gives back the BASE workflow byte for byte.
  The first-round YAML comparison also applies: earlier steps are unchanged,
  except that the selection step gains a first branch and one allowed mode.
- The tests now cover rejected verdicts, review-level live permission, review
  times, unexpected event names, and squash and reversed merges. These were
  gaps in the first round.
- The gate document describes the new lineage and the superseded reviews
  correctly.

## README compared with the code

| State | What the code shows | README |
| --- | --- | --- |
| California | The only US option on the sign-up and login pages. Practice items exist in every grade from Kindergarten to G12, and lessons are built for the live topics. Adaptive practice is limited to Kindergarten to G5. | correct |
| Arkansas | 1,500 live questions, 250 in each grade from Kindergarten to G5. Not listed at sign-up and hidden on the login page. | correct |
| Florida | Content for G6 to G8 exists in the repository, but the question store returns an empty list, and the topics and lessons are not in the live registries. Not listed at sign-up and hidden on the login page. | correct |
| North Carolina | No live tracks or questions, and the app shows a not-open notice. | correct |

The page options come from `app/register/page.tsx:195` and
`app/login/page.tsx:175`. The internal grade IDs, English-only US accounts and
missing K3 and K4 levels also agree with the code. K3 to G12 is a target, and
the README says so. No false or harmful statement was found this time.

## Findings

Critical: none. Important: none.

Minor, no change required before evidence:

1. `scripts/promotion-docs-pr336.test.mjs:236` accepts any error for a merge
   with changed content. Its fixture has no admission file, so it stops at the
   missing file and never reaches the evidence-tree rule. A merge that keeps
   the evidence but alters the README was tested here and was rejected by that
   rule.
2. `scripts/promotion-docs-pr336.mjs:140`: the selection preflight relies on
   `git status`, so it does not see README drift hidden by an assume-unchanged
   flag. The materialization check in the verification step does reject it, and
   a fresh CI checkout has no such flags.
3. Outside this change: `components/ui/CurriculumTrackSelector.tsx` still says
   that the Florida beta is live. No other source file imports that component.

Design limits, inherited from PR293:

4. `scripts/promotion-docs-pr336.mjs:39` and `:154`: the tooling commit is not
   pinned in code, and reviewer identities are plain strings, not
   authentication. A fully re-authored tooling, review and admission chain
   passed in a disposable repository. The gate proves consistency, not who
   wrote a review. The merger should confirm that the admission names the
   TOOLING commit above.
5. `scripts/promotion-docs-pr336.mjs:178`: only a merge commit passes after the
   merge. When the settings were read in the first round, the repository also
   allowed squash and rebase merging, and branch protection did not require an
   up-to-date branch. The owner must choose a merge commit while `main` is
   still BASE, or the post-merge check will fail.

## Limits

- This worktree is sparse. Complete tree materialization, a full `check` run and
  `scripts/rebase-promotion-baseline.test.mjs` were not run here. The Ubuntu
  checks must cover them.
- State availability was read from source code and data files. The app was not
  started, and the deployed site was not checked.
- No type check, build, browser test or question-bank test was run.
- The final evidence commit did not exist at review time. This approval covers
  only the SOURCE, TOOLING and checks bytes listed above.
