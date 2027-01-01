# A11 review of PR347: login redirect fix

Reviewer: an AI subagent, identity label `claude-code-subagent/a11_pr347`. Not a
human. I did not write this change. I did not use the reviews of the voided
`pr347-v1` admission as evidence, and I did not read the A23 review of this one.

## Decision

Approved for the exact PR347 required check. No finding blocks it. This gives no
deployment, preview or content permission.

## What was reviewed

| Item | Value | Result |
| --- | --- | --- |
| BASE | `8bbf7de7692a96255f83bf328ea368c47f913fab` | pinned |
| SOURCE | `b656c743afed3b2570b15eaa2733d01cff3815fc`, tree `7825cea6882cd34c7646fc2fdec1c46787f065ef` | matches |
| TOOLING | `202c6cff967fc93aa7c6f0cb259bcb03b2b247e6`, tree `47868f72fd40e4b245d147931ce4bd39faa72e58`, only parent SOURCE | matches |
| Source inventory, 6 files | `9e11a1246674528ce93b652102397d906deaede42ac7c465f8d104ff6102ab0a` | recomputed, equal |
| Tooling inventory, 4 files | `010bac665bd873804cc31b719d37aa1e66ae9ec99099b150012ebf8f9c614724` | recomputed, equal |
| Raw SHA-256 of source-checks.json | `741ec23777be817d0f8d41fbe4e49b081334791fab76425466fa075adbeeac1b` | computed |

- I computed both inventory digests with my own code and with the repository's
  `pr338` and `pr295-e2` functions. All agree with each other and with the
  recorded inventory file.
- The eight commits in SOURCE but not in BASE are exactly those pinned in
  `SOURCE_PARENTS`. The three merged mains are ancestors of BASE.
- Redoing all three merges (`e0e619875`, `eeccaf208`, `b656c743a`) with
  `git merge-tree` gave the recorded trees, without conflicts. They add nothing of their own.
- The revert `f7c2a4b2b` restores the exact tree from before the voided admission.

## Findings

Blocking, high or medium: none.

Low:

1. The parent role filter has no test that would catch its removal
   (`lib/loginRedirect.ts:48`, `lib/loginRedirect.test.ts:80-89`). I deleted that
   line and both test files still passed. The old test at least checked that the
   source mentioned the parent role. The shipped code is right: a parent sent to
   `/progress` or `/teacher/x` lands on `/parent`. Suggested follow-up: assert
   `safeWorkspaceTarget("/progress", "parent") === "/parent"`.

Information:

2. The student filter lets `/teacher?x=1` and `/%74eacher` through
   (`lib/loginRedirect.ts:49`). The old code did the same, and the admission
   document says so. It affects only the landing page.
3. Accepted targets are now returned in normalized form (`lib/loginRedirect.ts:21`).
   For example, `/中文?q=a b` comes back percent-encoded, and `/teacher/../parent`
   is resolved before the role filter. This is intended.
4. One old test in `lib/loginRedirect.test.ts` fails on BASE, because it expects
   client-side routing that the login page no longer uses. PR347 replaces it with
   a correct one. CI does not run this file, as the document says.

## The guard

- Ordinary targets: 24 paths, 5 role values (including none) and both pages give
  240 comparisons with the old code. 232 were identical. The other 8 all came from
  `/teacher/../parent`, which is now resolved first.
- Hostile input: about 1.5 million random strings in 15 seconds, built from
  slashes, backslashes, tabs, newlines, dot segments, percent encoding, `@`, `:`,
  the placeholder host and similar pieces. I checked every result from both guards
  against an ordinary site, localhost and the placeholder host. None left the site,
  broke the teacher, admin or parent filter, returned to `/login`, or changed when
  parsed again. The old login guard let 15,247 of the same strings off the site.
- Test strength: I made 11 deliberate breaks, one at a time, in a disposable clone.
  The two test files caught 10; finding 1 is the other. The CI-run file alone caught
  all but one of the 6 breaks that reopen a redirect or unhook a page. It missed
  dropping the leading-slash check, which only `lib/loginRedirect.test.ts` caught.
- Newer main commits do not touch the login page, the change-password page or the
  app providers. The one shared change, `PageContent` in `app/layout.tsx`, only
  passes its children through and does not affect this fix.

## The gate

- With the PR number normalized, the checker differs from the PR357 checker only in
  its pins, paths, test list and count, labels, workflow anchors and the source of
  `inventory()`. No rule is loosened. The `pr338` `inventory()` gave the same
  digests as the `pr295-e2` one.
- The workflow at TOOLING equals `expectedWorkflow(BASE workflow)` byte for byte. It
  adds one selector branch, one allowed mode and two steps. The anchors point at PR357.
- The gate's tests differ from PR357's in matching values and in more assertions
  about earlier admissions. None was removed without a replacement.
- I found no false statement in the admission document. Two I could not confirm
  from the repository: what the first A23 review said (only the matching fix commit
  `116c96c25` is there), and that GitHub requires the `validate` check.

## What I ran

On Node v24.15.0, in the review worktree:

- `node --test scripts/promotion-reviewed-code-pr347.test.mjs`: 27 passed, 0 failed.
- `node --import tsx --test lib/loginRedirect.test.ts tests/e2e/reported-bug-source-regressions.test.ts`:
  34 passed, 0 failed.
- `node scripts/release-package-gate.mjs --json`: valid, no errors, 45 resolution checks.
- All three again with the gate's own clean environment. `verifyTestReport` accepted
  the real 27-test and 34-test output.

These match `source-checks.json`. The worktree was clean, at TOOLING, afterwards.

## Not checked

- Type check, component and release governance suites: run separately, not by me.
- No production build, browser or live site. Redirects were judged with Node's URL
  parser, not by signing in.
- The gate's full `check` command on a real evidence commit, which does not exist
  yet. Its tests cover `preflight` with synthetic records.
- Google sign-in: I saw that it has its own guard and is unchanged, but did not test it.
- GitHub state, including the live PR head and whether main has moved.
