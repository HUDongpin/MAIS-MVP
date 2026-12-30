# A11 review of PR347: login redirect fix, second version

I am an AI subagent (`claude-code-subagent/a11_pr347`), not a human. I did not
write this change. My identity is a plain-text label, not a signature.

I approved the first version and missed a defect in it: `/%2e//mais.invalid/x`
still left the app, and my random inputs never included that host. That approval
is void. This report covers only the commits below.

## Decision

Approved for the exact PR347 required check only. I found no blocking defect.
This is not approval to deploy, and it does not replace the owner's decision.

- Source: `e0e6198756c72d7b907a26d06323cf1a8be1d0f8`
- Tooling: `3d86e45a2ef57965f3f716f2fdf7700daa3518a5`

## Bindings I verified

- Base `3eee9e09f5e5edcd8ea8d71be6972b4052946f8f` was the live `main` on GitHub
  when I checked.
- Source merges `116c96c256422d13fb79cff7d230fa6a8eca60ba` with the base. I redid
  the merge and got the same tree, `0b3d09b8df07b604be5dcca458a399af0a8b10bf`,
  so nothing was slipped into the merge. Tooling is the direct child of source.
- I recomputed both inventories with my own script and they equal the gate's.
  Source digest: `9e11a1246674528ce93b652102397d906deaede42ac7c465f8d104ff6102ab0a`.
  Tooling digest: `dd73a635bb6dd3ae9bc4019fc6baf7f4bbdb94774e1d04b749cb09de5455bded`.
- The recorded source inventory equals mine. The recorded checks file hashes to
  `f6377c8faba172b944535c4076917133438e5ae06ab2d4dca0ba5c9fdf6b49ae`, and its
  counts (27, 34 and 45) match my own runs.

## What I ran

In the review worktree, which was still clean afterwards:

- `npm run type-check`: pass.
- PR347 gate contract tests: 27 of 27 pass.
- `lib/loginRedirect.test.ts` with `reported-bug-source-regressions.test.ts`: 34 of 34 pass.
- `npm run test:components`: 987 of 987 pass.
- `npm run test:release-governance`: 164 pass, 0 fail, 11 skipped. The skips are
  hard-coded in a file this PR does not touch.
- `node scripts/release-package-gate.mjs --json`: valid, 0 errors, 45 checks.

Extra checks with my own scratch scripts:

- 400,000 random `next` values, now including `mais.invalid` forms, across five
  role cases and both guards: no result left the app. The same generator run on
  the first version found the defect, with 29,050 failed origin checks.
- Ten deliberate breakages of the guard, including restoring the first version's
  faulty check. The CI-run regression file caught six, and
  `lib/loginRedirect.test.ts` caught nine (findings 1 and 2).
- In a disposable clone with synthetic reviews, the gate's `select` and full
  `check` accepted a valid PR event and a valid merge. `select` refused a squash,
  a wrong head, a rejected A11 review, an executable report, a wrong tooling
  commit and an unknown review field. The full check refused a hidden file edit.
  On macOS the full check needed a test-only shim (finding 5).

## Gate comparison with PR344

After normalizing the PR number, the checker differs from the PR344 checker only
in pinned commits, digests, paths, labels, the test list and the workflow
anchors. The workflow diff is 27 lines added and 2 replaced: the PR344 `if`
becomes an `elif` behind PR347, and the mode list gains PR347. No earlier step
changed.

## Findings

Blocking: none.

Non-blocking:

1. The CI-run regression test does not really cover the leading-slash check,
   although the fix was meant to add that. Its new input `dashboard` resolves to
   `/dashboard`, which is also the student fallback, so the test passes with the
   check removed. An input such as `progress` would catch it. Off-site values are
   still refused without that check, so this is a test gap, not a security hole.
2. No test covers the parent role filter: with it removed, both test files still
   pass. I ran the current code and it does send a parent asking for `/progress`
   to `/parent`. The teacher filter and the student `/parent` filter are covered
   only by `lib/loginRedirect.test.ts`, which regular CI does not run.
3. The role filter does not catch `/teacher?x=1` or `/%74eacher/x` for a student.
   The old code did the same, and the gate document now lists the first form. By
   reading the code, I confirmed that the teacher and parent layouts check the
   account's role on the server. I did not test that in a running app.
4. `coordination/release-intake/owner-pathspecs.json` line 459 lists the test
   file but not `lib/loginRedirect.ts`. The owner package gate still passes.
5. The full gate check fails closed with `ENAMETOOLONG` on macOS when the
   checkout path is longer than about 37 characters, because one tracked path is
   985 characters long. This predates the PR. Linux CI allows longer paths.
6. The gate accepts a review dated before the change existed and identical report
   text for both roles. `select` alone does not see hidden edits, though the full
   check does. Neither looks for git-ignored files. PR344 has the same limits.
7. When I checked, the PR head on GitHub was still the first version,
   `8c20ae1da6b75dcb6ed7d42119a257f60b741718`, which has the defect. It must not
   be merged in that state.

## What I did not check

- I did not start the app or use a browser, and nobody has recorded a browser
  check of the corrected version.
- I did not run a production build, the Playwright suites, the rest of the CI
  job, or the GitHub workflow itself.
- I did not see the final evidence commit, which did not exist yet, or the other
  reviewer's output. The gate document told me that A23 rejected the first version.
