# A23 review of PR347: login redirect fix and its exact admission gate

Reviewer: an AI subagent, `claude-code-subagent/a23_pr347`. Not a human. I did not write this change, and I did not see the A11 reviewer's work.

**Decision: approved for the exact PR347 required check only.** No blocking finding. This grants no deployment or live authority, and the owner still decides whether to merge.

## Commits and digests recomputed

| Item | Value |
| --- | --- |
| BASE | `8bbf7de7692a96255f83bf328ea368c47f913fab` |
| SOURCE | `b656c743afed3b2570b15eaa2733d01cff3815fc`, tree `7825cea6882cd34c7646fc2fdec1c46787f065ef` |
| TOOLING | `202c6cff967fc93aa7c6f0cb259bcb03b2b247e6`, tree `47868f72fd40e4b245d147931ce4bd39faa72e58`, only parent SOURCE |
| Source inventory digest | `9e11a1246674528ce93b652102397d906deaede42ac7c465f8d104ff6102ab0a` |
| Tooling inventory digest | `010bac665bd873804cc31b719d37aa1e66ae9ec99099b150012ebf8f9c614724` |
| source-checks.json SHA-256 | `741ec23777be817d0f8d41fbe4e49b081334791fab76425466fa075adbeeac1b` |

Both inventory digests came out the same from the pr338 `inventory()` the gate uses and from the older pr295-e2 version that PR357 used. The recorded source inventory matches.

## Findings

No critical, high or medium findings.

Low or informational, none blocking:

1. `lib/loginRedirect.ts:56-58`: `/change-password` does not filter by role, so a student opening it with `next=/teacher/...` is sent there. The `/login` check also compares the path as written (`:36-38`), so `/Login`, `/%6cogin` and `/teacher?x=1` pass. All stay in the app and the old code did the same. The gate document mentions only the `/login` student filter.
2. `lib/loginRedirect.ts:16-29`: `//mais.invalid/x` is accepted but reduced to `/x`. It stays in the app, so it is harmless.
3. `lib/loginRedirect.test.ts` is not run by the CI workflow. After this one-time admission, only the shorter test in `tests/e2e/reported-bug-source-regressions.test.ts:41` keeps running there. The gate document says so.
4. `coordination/session-logs/2026-12-30-A01-login-redirect-fix.md:6` still says "target PR: pending".
5. The local record of the remote PR branch is at `eeccaf208`, so SOURCE and TOOLING did not appear to be pushed when I looked. I made no live query. The final head must be the evidence commit on top of TOOLING, with main still at BASE.

## Security of the redirect

- `/login` reads `next`, passes it through `safeWorkspaceTarget`, and only then calls `window.location.replace` (`app/login/page.tsx:430-433`). For a forced password change, the checked path is encoded into `/change-password?next=`.
- `/change-password` checks the value again before `router.push` (`app/change-password/page.tsx:65`).
- I ran 479,184 generated values through the guard, resolving results with the WHATWG URL parser against three page origins, including one on the guard's own placeholder host. They mixed slashes, backslashes, control characters, dot segments, encodings, user info, Unicode look-alikes and a lone surrogate. Every role was tried on both pages and through the hand-off. No result left the app, and checking a result again never changed it. 12,114 of the same values would have passed the old prefix check and left the app.
- I searched the other navigation calls in `app`, `components` and `lib`. I found no other place that navigates to a user-supplied `next`, apart from Google sign-in.
- Google sign-in receives the raw `next`, but its unchanged server guard sent all seven bypass strings I tried to `/dashboard`.

## Integration

- Each of the three merges of main has exactly the tree that `git merge-tree` produces from its parents, so nothing was added by hand. Each merged main is an ancestor of BASE.
- The revert of the earlier admission restores the tree from before it exactly. The fix's diff against main is byte-identical before and after the later merges.
- No commit on main since the fix's starting point touched the login or change-password pages, `AppProviders.tsx`, `middleware.ts`, the Google sign-in code or the two test files.

## Gate

- After accounting for names, the checker differs from PR357's only in its pins, paths, test list and count, labels, and the faster inventory function, which PR338, PR340, PR343 and PR344 already use. I found no loosened rule.
- The workflow equals BASE plus the expected insertion. All permission flags are false.
- I ran the real `select` command in a disposable clone with the real TOOLING commit, the recorded inventory and checks, and clearly labelled synthetic reviews:

| Case | Result |
| --- | --- |
| Valid PR event | accepted |
| Valid `[BASE, evidence]` merge | accepted |
| Wrong base, or head at TOOLING | refused, `PR347_EVENT_PR` |
| Wrong previous main commit | refused, `PR347_EVENT_PUSH` |
| Squash | refused, `PR347_EVIDENCE_PARENT` |
| Reversed parents, older main, extra commit after the merge | refused, `PR347_EVENT_MERGE` |
| Altered source, in the PR or inside the merge | refused, `PR347_EVIDENCE_TREE` |
| Old `pr347-v1` records copied to `pr347-v2` | refused, `PR347_SCOPE` |
| TOOLING without `pr347-v2` records | refused, `PR347_BLOB` |
| A23 result "rejected" | refused, `PR347_REVIEW` |
| Admission removed and added again | refused, `PR347_EVIDENCE_HISTORY` |

- The `pr347-v2` admission counts as added exactly once on both the evidence commit and the merge. No `pr347-v1` record remains in the TOOLING tree.

## Other checks run

- `node --test scripts/promotion-reviewed-code-pr347.test.mjs`: 27 passed, 0 failed.
- Login redirect and source regression tests: 34 passed, 0 failed.
- `scripts/release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.
- Gate document: I checked the commits, file list, test counts, known limits and acceptance rules, and found them accurate. The first version of the guard does return `//mais.invalid/x` for `/%2e//mais.invalid/x`. I did not confirm what the first A23 review said.
- Changed files: a pattern search and reading the diff found no credentials or personal data.

## Not checked

- Type check, component and release governance suites, which are being run separately.
- The gate's full `check` command, a production build, a real browser, a running server or the live sites.
- GitHub state, including current main, the PR head and CI results.
- Who wrote the reviews. Reviewer identities are plain text, not signatures.
