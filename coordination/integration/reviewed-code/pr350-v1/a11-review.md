# A11 independent review: PR350 page start-up fix

**Result: APPROVED for the exact PR350 required check.** I found no Critical or Important problem, and four Minor ones.

I am an AI subagent (`claude-code-subagent/a11_pr350`), not a human. I did not write this change. This review grants no merge, deployment or live authority.

## What was reviewed

- BASE `26a7472e90d7a4c1dd4c46ad2df21e8a2bf2e610`
- SOURCE `37c46d7b633c48d570acd3ba4161aa81ce049d16`, tree `85743ccb902dbd9293f798cf2f3ddc88a8ae95ca`
- TOOLING `1a5b37a2782e65756c289e903440378a1a975dd9`, tree `768101800fc03fcab8e64dd570b840f48aaae289`
- Source inventory digest `ffc66f5ae18b46530fe9de74b8a3130737e88c42d8e18d9a6d5e9e5ee2d24e2f`
- Tooling inventory digest `ec3f8fce0b721c619e61ae83f33782d019207a8b00f54de81964b92732492252`
- Recorded checks, raw SHA-256 `30716e6eb0c9f5951984ada41f7e7e1fa41dc3fc7f11b28ee3c31d27f9babc3f`

I recomputed the trees, parents, inventories and digests with my own script, and they match. Repeating the merge of BASE gives the SOURCE tree exactly, so the merge commit hides no edits.

## The cause is as described

Next 15.5.28 bundles React `19.2.0-canary-0bdb9206-20250818`. In that code, `replayBeginWork` repeats a waiting HTML tag from the start, but does not move the hydration position back to that tag. React then looks for the tag inside itself and reports a mismatch. A function component goes through `replayFunctionComponent`, which claims no server HTML, so it can be repeated safely. `PageContent` moves the wait onto such a component.

I tested this by adding a log line, and then a rewind step, to the React script of the unfixed build in the test browser (80 loads each on `/about`):

| Build | Repeats of `<main>` | Errors |
| --- | --- | --- |
| Without the change | 13 | 13, one for each repeat |
| Without the change, rewind step added | 7 | 0 |
| With the change | 0 | 0 |

## The effect, measured on new builds

I made production builds of BASE and TOOLING (whose app code is the same as SOURCE). The `app/error` script arrived 0 to 29 ms after the other route scripts. An error always came with a replaced `<main>` element.

| Page, signed out | Without the change | With the change |
| --- | --- | --- |
| `/about` | 91 errors in 360 loads | 0 in 360 |
| `/` | 6 in 80 | 0 in 80 |
| `/student/practice` | 8 in 40 | 0 in 40 |
| `/student/lessons` (redirects to login) | 9 in 40 | 0 in 40 |

The last two rows used the build with the log line. The fixed build also gave 0 errors in 40 loads of `/student/roadmap/primary`, and 0 in 80 loads with a late page script; I did not run those on the unfixed build. Fully random script delays gave 0 errors in 100 loads on both builds, so that run proves nothing either way.

**Parent and teacher areas.** I signed in with the project's seeded demo accounts. `/parent` gave 0 errors in 120 loads on each build, and `/teacher` gave 0 in 60 on each. The unfixed build shows no error either, so this does not show that the `ParentShell` change does anything. The reason is in finding 1.

## Findings

1. **Minor. The `ParentShell` change has no effect on this error today.** `components/parent/ParentShell.tsx:180`. For signed-in users the server HTML holds only the session check screen (`components/providers/AppProviders.tsx:604` and `:2463`). The parent pages are drawn in the browser afterwards, so there is no server HTML to mismatch. The wrapper is harmless and would help if that screen were removed. The session log says only that this area was not measured.
2. **Minor. `TeacherShell` has the same shape and is not wrapped or mentioned.** `components/teacher/TeacherShell.tsx:442-444`. It is not affected today, for the reason in finding 1. The teacher area also has no error page of its own whose script could arrive late.
3. **Minor. The new test checks source text only.** `components/layout/pageContent.test.ts:5-11`. It failed when I removed either wrapper. It still passed when I made `PageContent` draw a `<div>`, which puts an HTML tag directly around the page again. It cannot detect the error in a browser, a new layout with the same pattern, or a React change.
4. **Minor. The author's figures come from an older build.** The 20 in 367 and 0 in 367 predate the merge of PR348 and include only the root layout change. The gate document says so; the session log does not mention the build. My measurements cover the merged code.

I found no regression in the diff. `PageContent` adds no HTML element, so layout, styles and accessibility attributes stay the same. Server-rendered pages still pass through it as children, and do not become client code.

## The gate

- Apart from names, commits, digests, paths, test lists and comments, the checker and its tests match the PR348 versions. The PR348 checker matches PR346 in the same way. I found no loosened rule or bypass.
- The workflow equals `expectedWorkflow` applied to the BASE workflow. It adds one selector branch, one allowed mode and two steps. No earlier step changes.
- The gate document matches the code and the commit history. The recorded counts match my own runs.

## Checks run on TOOLING

| Check | Result |
| --- | --- |
| Gate contract tests | 27 of 27 passed |
| Page start-up tests | 13 of 13 passed |
| Owner package gate | valid, 45 resolution checks, no errors |
| `type-check` | passed |
| `test:components` | 1011 of 1011 passed |
| `test:source-regressions` | 26 of 26 passed |
| `test:parent-console` | 76 of 76 and 407 of 407 passed |
| `audit:zh-hans:strict` | passed |
| Production builds of BASE and TOOLING | both passed |

## Not checked

- The live sites, and the author's live-site figures.
- The statements about React 19.3, Next 16 and Next 15.5.31.
- Browsers other than headless Chromium, and real slow networks.
- Signed-in student pages.
- The final evidence commit and the GitHub runs, which did not exist yet.
