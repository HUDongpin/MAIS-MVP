# A23 review of PR350: page start-up fix (React error #418)

**Result: APPROVED for the exact PR350 required check.** I found no Critical or Important problem and five Minor ones.

I am an AI subagent (`claude-code-subagent/a23_pr350`), not a human. I did not write this change. This review grants no merge, deployment, content or live authority; the owner decides whether to merge.

## Exact versions and bindings

I recomputed these with my own script and compared them with the checker's pins and the recorded files. All match.

- BASE `26a7472e90d7a4c1dd4c46ad2df21e8a2bf2e610`
- SOURCE `37c46d7b633c48d570acd3ba4161aa81ce049d16`, parents `a5831a644f90ce3470d09486b6de1d2e9b03baa4` and BASE, tree `85743ccb902dbd9293f798cf2f3ddc88a8ae95ca`. Redoing the merge gives the same tree.
- TOOLING `1a5b37a2782e65756c289e903440378a1a975dd9`, only parent SOURCE, tree `768101800fc03fcab8e64dd570b840f48aaae289`
- Source inventory digest `ffc66f5ae18b46530fe9de74b8a3130737e88c42d8e18d9a6d5e9e5ee2d24e2f`
- Tooling inventory digest `ec3f8fce0b721c619e61ae83f33782d019207a8b00f54de81964b92732492252`
- SHA-256 of the recorded checks file `30716e6eb0c9f5951984ada41f7e7e1fa41dc3fc7f11b28ee3c31d27f9babc3f`

## What users see

I made production builds of BASE and SOURCE and ran both on local servers with the project's own demo accounts.

- I compared 126 page views (21 addresses, at 390 and 1280 px, in English, Traditional and Simplified Chinese): 54 as a guest, 24 as a student, 18 as a teacher and 30 as a parent. They included home, about, practice, two visualization lab views, Dolphin Leap, sign-in and a not-found page.
- The HTML from the server matched on all 126, ignoring scripts, preload links, build file names, times and random ids. Page size and layout also matched on all 126.
- The page as drawn, or its screenshot, differed on 18. Two of these were BASE itself hitting error #418; SOURCE never did. The other 16 were a moving icon, randomly chosen toys, generated ids, or a few hundred pixels or fewer. Comparing BASE with itself, or loading it repeatedly, gave the same kinds of difference.
- On `/about`, the only addition to the data sent with the page is the reference to `PageContent` and its place in the layout. No page or account data is added.
- Moving between pages, going back, keyboard Tab order and focus gave the same results. So did the parent area's busy state and message, and the root and parent error screens. The app has no separate loading screens.
- I looked at twelve of the SOURCE screenshots and saw nothing wrong.

## Does it fix the error?

I held back the error-page script by 0 to 24 ms after the layout script, on the real merged builds.

| Page | BASE errors | SOURCE errors |
| --- | --- | --- |
| `/about` | 11 of 167 loads | 0 of 167 |
| Visualization lab | 8 of 95 | 0 of 95 |
| Parent pages (three runs) | 0 of 475 | 0 of 472 |
| Teacher overview | 0 of 173 | 0 of 172 |

The root layout change works after the merge with PR348. The parent change does no harm, but I could not show that it was needed.

## Author's claims

- The author's raw records support 20 errors in 367 loads before and 0 in 367 after, and 16 of 16 against 0 of 28 for the retried tag.
- The React code inside Next 15.5.28 and 15.5.31 lacks the reset step. The React 19.3 build inside Next 16.5.3 has it.
- The gate document says that the timing runs predate the merge and did not cover `ParentShell`. Those limits are stated fairly.

## Promotion integrity

- Apart from names, pins and test lists, the checker and its tests have the same rules as the PR348 and PR346 versions. Nothing is loosened.
- The workflow equals `expectedWorkflow(BASE workflow)`. It adds one selector branch, one accepted mode and two steps, and removes no earlier rule.
- No earlier record or checker is changed, and all six permission flags are false.
- On TOOLING, 27 of 27 contract tests and 13 of 13 page start-up tests pass. The owner gate is valid with 45 checks and no errors. Type checking passes on SOURCE.
- In throwaway repositories the exact synthetic chain was accepted and 20 bypass attempts of mine were refused. They included reusing the PR348 and PR346 approvals, editing earlier checkers or records, missing or swapped reviews, changed permissions, an executable evidence file, extra commits and wrong merges. The PR348 and PR346 selectors also refuse a PR350 event.

## Findings

Critical: none. Important: none.

Minor:

1. `components/layout/PageContent.tsx:12` and line 11 of the session log say the fix comes with Next 16. I confirmed it only in Next 16.5.3. Before removing `PageContent`, check the React inside the Next version actually installed.
2. `components/parent/ParentShell.tsx:180`: this is a precaution. BASE gave no error in 475 parent page loads, so the fix is not proven there.
3. `components/teacher/TeacherShell.tsx:443` also puts the page directly inside an HTML tag, and no document mentions it. It gave no error in 173 BASE loads and is unchanged by this PR.
4. `components/layout/pageContent.test.ts` checks the source text only. It would not notice if the error came back another way.
5. The pull request description is out of date: it gives an older component test count and says the visualization tests were not run. It should be refreshed before merging.

## Not checked

- The live sites, other browsers, real phones and screen readers.
- The end-to-end suites, and the author's wider test runs beyond reading their results.
- The checker's full `check` command from start to finish. It stopped on my Mac because my copy sat in a folder whose path was too long for macOS. I ran its three test commands separately, and its selection step passed on a synthetic chain. The complete run still has to pass on GitHub.
