# A23 review of PR 337, second version

Result: approved for the exact PR 337 required check. No Critical or Important finding is open.

Reviewer: `claude-code-subagent/a23_pr337`, an AI subagent, not a human. I did not write this change. I did not open the A11 review files; the gate document told me that A11 had approved the first version. This approval grants no live, preview, deployment or content authority.

## The first version was rejected

I rejected SOURCE `6b5316584ccba4c8fee605fbd9a0f9972ab5daad` with tooling `81f7c75bdd847be5a3335b38941acb451173b484` for two Important findings. Both are resolved in this version.

1. HK S5 and S6 had no practice round, because their personalized plans hold two questions. The page now uses a personalized plan only if it fills a five-question, single-topic round. Otherwise it uses the question catalog and prefers the plan's topic. In the running app, new HK S5 students (en, zh-Hans) and an HK S6 student (zh) got question 1 of 5, and I completed a five-question round in each case.
2. Returning students were told an unanswered round was complete. The banner in Unit Exercise now needs the round on screen to be complete. I completed a real HK S3 round: the banner appeared. After a reload, with the stored unlock still present, question 1 of 5 showed without the banner.

The earlier Minor findings on tour copy and lost failure output are also fixed. The tour no longer claims the questions come from what the student is learning now, and its anchor is absent when no round is available (seen for North Carolina).

## Bindings I computed

- BASE `f2d7c46a5ac30062ee60d0bfb8d03342988fa2b9`, tree `c0413ba0d6d58ee1714a373913bd81e7027cbe8c`.
- SOURCE `8967d72515bf7558b9499ace568641d6a908eb26`, tree `fe98a3a7463fae235b5607f501a3568df4ae4112`, sole parent `6b5316584ccba4c8fee605fbd9a0f9972ab5daad`. 10 files changed against BASE.
- TOOLING `4071da4ec82bbaf39cb00641941a89db4d953977` (HEAD), tree `833321a8e1d9135182f04ea2619669602930e837`, sole parent SOURCE. 4 files changed.
- Source inventory digest `5fdecf5db13e9ceeec100f9fc2bf5acd17b5ac83b8efcdb391961874e042f0fc`, equal to the pin. `source-inventory.json` equals my recomputation.
- Tooling inventory digest `e05635cccb99eb126237bd1cff693e82d4fe321964a90723e52d75348b38ecfe`, equal to the recorded value.
- Raw sha256 of `source-checks.json`: `b96aef788b853cd8473e1032c95d1420d3d4e35d905886b0b4173328faa296dc`.
- The workflow equals `expectedWorkflow(BASE workflow)` byte for byte.

## Scope and content

- No data, question bank, API, permission, dependency, lock or deployment file changes.
- The fallback uses the existing question endpoint, which scopes signed-in students to their own curriculum and guests to the default one. BASE already offered the same catalog through Free Exploration.
- I compared plan and catalog results for new students in six tracks, for the default request and up to six requested topics per grade. Every fallback round had five questions, all from the chosen topic and the student's grade.
- Tracks and grades with an empty catalog stayed unavailable: North Carolina, Arkansas Grade 6 and up, Kindergarten in HK and mainland, and the three Florida grades reached.
- California Grade 6 and up still gets `content-unavailable` for personalized practice and uses its existing catalog, as on BASE.
- The changed en, zh and zh-Hans copy matches the behaviour I saw or read in the code. I saw the "Unit Exercise complete" and "answers checked" wording in all three languages. The all-correct wording and the "This round" fallback label I checked in code only.

## Gate rule

Compared with the prior tooling, the checker has new pins, one more pinned source commit, 74 practice tests, and saves command output before stopping on a failure. The admission logic is otherwise unchanged. It stays limited to this PR, base, source, tooling paths, evidence paths and an exact two-parent merge. Earlier selectors and steps are preserved, and all permission flags are false. I found no bypass. The document and session log claims I checked are accurate.

## Findings

Critical: none. Important: none.

Minor, not blocking:

1. `app/practice/page.tsx:1443`: a link to a topic with fewer than five catalog questions opens a round on another topic without saying so (seen in the API results for some California Kindergarten topics).
2. When the personalized plan is refused or missing, "Could not load the personalized practice set." still appears next to a ready catalog round (seen for California S3). This is older than the PR.
3. PR307 bounded review times by commit times and refused loader flags inside the script. This checker does not. I do not consider that a bypass.

## What I ran

- Contract tests: 27 pass, 0 fail. Practice and guided tour tests: 74 pass, 0 fail.
- `node scripts/release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.
- `tsc --noEmit --incremental false`: exit 0.
- TOOLING in Chrome through `next dev`, from a disposable clone with a fresh local database and no AI provider keys. I also opened the page as a guest: question 1 of 5, with "Log in to check answers".
- The three new E2E tests as committed: pass.
- The practice test that CI runs ("unpersisted attempt feedback") timed out as committed on its `networkidle` wait under `next dev`. It passed in a temporary copy with that wait replaced by a fixed delay, as did the Unit Exercise navigation test.

My first page probe timed out during the server's cold compile, and one API sweep stopped on a connection reset while other checks were running. Both passed when repeated.

## Limits

- Ten Florida grades were not reached, because test registration returned 400.
- I did not test a production build, the full E2E suite, a live GitHub run, or branch protection, so I did not confirm that `validate` is actually required.
- I did not exercise the background AI refresh; I reviewed that change in code only. The sweep used new students, not students with learning history.
- The clone omitted `coordination/`. I made no changes to the checkout.
