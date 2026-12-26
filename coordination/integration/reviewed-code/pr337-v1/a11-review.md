# A11 independent QA / regression review: PR337, second version

Result: **approved for the exact PR337 required check**. No Critical or Important finding is open. Three Minor findings are listed below.

This report supersedes the first A11 report, which approved SOURCE `6b531658` with TOOLING `81f7c75b`. That approval was wrong to find nothing Important: it missed that HK S5 and S6 had no available round, and that an unanswered round could be labelled complete. It must not be used. Everything below was checked again on the new commits.

The reviewer is an AI subagent (Claude Code, `claude-code-subagent/a11_pr337`), not a human. It did not write this change and did not read the A23 review files. It knows of the A23 rejection only from the session log, the gate document and the coordinator's request. This approval grants no merge, deployment or live authority.

## Bindings recomputed

- BASE `f2d7c46a5ac30062ee60d0bfb8d03342988fa2b9`.
- SOURCE `8967d72515bf7558b9499ace568641d6a908eb26`, tree `fe98a3a7463fae235b5607f501a3568df4ae4112`, sole parent `6b531658`; the older commits have the pinned parents.
- TOOLING `4071da4ec82bbaf39cb00641941a89db4d953977`, tree `833321a8e1d9135182f04ea2619669602930e837`, sole parent SOURCE.
- BASE..SOURCE changes 10 files and SOURCE..TOOLING changes 4 files, matching the pinned lists.
- Source inventory digest: `5fdecf5db13e9ceeec100f9fc2bf5acd17b5ac83b8efcdb391961874e042f0fc`. The supplied inventory equals a recomputation.
- Tooling inventory digest: `e05635cccb99eb126237bd1cff693e82d4fe321964a90723e52d75348b38ecfe`.
- `source-checks.json` raw SHA-256: `b96aef788b853cd8473e1032c95d1420d3d4e35d905886b0b4173328faa296dc`.

## Commands run and observed

| Check | Observed |
| --- | --- |
| PR337 contract tests | 27 pass, 0 fail |
| Practice page, tour and shell tests | 74 pass, 0 fail |
| `verifyTestReport` on both captured TAP outputs | accepted, 27 and 74 |
| Six test files that reference the changed files (includes the 74) | 137 pass, 0 fail |
| `scripts/release-package-gate.mjs --json` | valid, no errors, 45 resolution checks |
| `npm run type-check` | exit 0 |
| `git diff --check` BASE to TOOLING | clean |
| `expectedWorkflow(BASE workflow)` compared with the TOOLING workflow | identical |
| Playwright, production build, desktop Chrome | 11 pass, 0 fail |

The Playwright run used a temporary clone of TOOLING, deleted afterwards. Seven tests ran as committed: the three new ones, both Unit Exercise tests changed by this PR (navigation, and California English-only), the attempt-persistence test that CI runs, and the adaptive locked-mode test. I added four temporary tests:

- A full HK S5 round. The API returned a two-question plan for `advanced-functions`, and the page served five questions from that topic. The summary read "Unit Exercise complete" and "5 answers checked", with no free-selection wording. No "Personalized set complete" banner appeared, island stars were stored under the topic's region, no page error occurred, and no further question or plan request was made in four idle seconds.
- `?topicId=` links for S3 (five-question plan, personalized round) and S5 (two-question plan, catalog round).
- A signed-out guest, who received a five-question round.

I also checked the question data. For every grade that has catalog questions in the HK, Mainland PEP, BNU and HJB, California and Arkansas curricula, every topic counted as large enough still has at least five questions after the page removes duplicates. The fallback therefore does not select a topic that cannot fill a round. North Carolina and Florida returned no catalog questions.

For the gate, 16 cases of my own ran in disposable repositories. The valid PR event and the exact two-parent merge push were accepted. The other 14 were rejected, including the superseded tooling commit, another PR number, a moved base, an extra commit, an octopus merge, a missing review and an edited older selector.

## State handling (by reading)

- Personalized state derives from one decision value. A plan that cannot fill a round behaves as no plan, so its unlock flags, summary and game payload stay empty and the catalog round supplies them.
- The fallback topic is always in the catalog, so the effect that clears unknown topics cannot loop with the effect that selects it.
- The background refresh replaces a plan only when both plans fill a round and the learner has not touched a question. It cannot swap a personalized and a catalog round.
- Teachers and guests get no plan and use the first suitable catalog topic, as before.
- In Explore, the banner condition is unchanged for plans that fill a round. Short plans no longer show it there, and catalog browsing does not depend on it.

## Gate changes since `81f7c75b`

Only the pins, the added parent entry, the count of 74 and the order of saving output changed. Output is now written before the exit status is checked, and a failing command still stops the gate. No check was removed. The gate document matches what I observed.

## Findings

- Critical: none.
- Important: none.
- Minor 1: a catalog round is always the first five questions of its topic (`app/practice/page.tsx:1574`). After completing an S5 round and reloading, I received the same five questions. With Free Exploration hidden, S5 and S6 learners cannot reach the topic's other questions until the recommendation moves. The selection rule predates this PR, but these learners now depend on it.
- Minor 2: the three new unit tests match source text rather than behaviour. The new E2E tests do cover the behaviour, but the CI workflow does not run them.
- Minor 3: when no round can be built at all, the learner has no retry button or alternative. This follows from the owner's accepted decision to hide Free Exploration.

The first report's findings on unlisted E2E tests and the untested tour anchor are resolved by the session log and the new test.

## Limits

- I did not test the background model refresh with a live provider, a signed-in teacher in the browser, mobile, or Chinese in the browser. Those were checked by reading only.
- The Explore view was checked only by reading and source tests, since it has no entry point.
- I did not run the gate's full `check` operation or GitHub Actions, and did not query GitHub. The final evidence commit did not exist at review time.
- The session log's "129 related unit tests" names no file set, so I could not reproduce that number.
