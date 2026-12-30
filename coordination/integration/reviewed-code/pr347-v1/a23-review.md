# A23 integration review of PR347, second version

Reviewer: `claude-code-subagent/a23_pr347`, an AI subagent, not a human. I did not write this change.

## Decision: approved for the exact PR347 required check

I found no blocking defect. My rejection of the first version is superseded and is not approval evidence.

## Bindings verified with my own script

- BASE is `3eee9e09f5e5edcd8ea8d71be6972b4052946f8f`.
- SOURCE `e0e6198756c72d7b907a26d06323cf1a8be1d0f8`: parents are `116c96c256422d13fb79cff7d230fa6a8eca60ba` then BASE; tree `0b3d09b8df07b604be5dcca458a399af0a8b10bf`. Redoing the merge gave the same tree with no conflicts.
- TOOLING `3d86e45a2ef57965f3f716f2fdf7700daa3518a5`: only parent is SOURCE; tree `961d4a7e218704faaf9d7c125d6c7f01807133d9`.
- Source inventory, 6 files: `9e11a1246674528ce93b652102397d906deaede42ac7c465f8d104ff6102ab0a`. The recorded inventory file has the same content.
- Tooling inventory, 4 files: `dd73a635bb6dd3ae9bc4019fc6baf7f4bbdb94774e1d04b749cb09de5455bded`.
- Recorded checks, SHA-256: `f6377c8faba172b944535c4076917133438e5ae06ab2d4dca0ba5c9fdf6b49ae`.

## Earlier blocking finding: closed

**B1.** The first version could return an address on the guard's own placeholder host, such as `//mais.invalid/x`. `lib/loginRedirect.ts:24` now refuses any result that starts with `//`. The two inputs I reported fall back to the student dashboard in Chrome on both pages.

## Non-blocking findings

- **N1, still present and now disclosed.** The student role filter compares the path as written, so `/teacher?x=1` passes. Percent-encoded letters such as `/%74eacher` also pass, which the gate document does not mention. The old code did the same, and it affects only the landing page. The reworded comment no longer promises access control, although "unless it belongs to another role's workspace" is still slightly too strong for these inputs.
- **N3. The session log was not updated for the second version.** It still gives the original baseline `2d2963672` and "target PR: pending". It is accurate as a record of the start, and the gate document gives the current history.

My earlier note N2 about PR344 is settled: PR344 is in BASE.

## What I ran on this version

- Fuzzer with the placeholder host among its tokens, 300,000 inputs: no off-site result for login, change password, the round trip between them, or the Google guard. The only role-filter misses were the N1 kind.
- Chrome's own URL parser on 48,470 accepted results from that run: all stayed on the app's address.
- Headless Chrome against a local development server in a disposable clone, with a throwaway database and outside hosts blocked: 13 cases on the two pages. Every crafted link stayed in the app, including `/\evil.example`, `/%2e//mais.invalid/x` and `//mais.invalid//mais.invalid/x`. Normal targets kept their query and fragment.
- Forced password change in the same browser setup, 3 cases: login to change password to final page stayed in the app and kept a normal target. I set the "must change password" flag by altering the login response in the browser. An earlier attempt to set it in the database had no effect, so that run did not test the round trip.
- `node --test scripts/promotion-reviewed-code-pr347.test.mjs`: 27 passed, 0 failed.
- `node --import tsx --test lib/loginRedirect.test.ts tests/e2e/reported-bug-source-regressions.test.ts`: 34 passed, 0 failed.
- Owner package gate: valid, 45 checks. The reviewed worktree was clean afterwards.

## Scope and documents

- I read the source and tooling changes. The source changes only the six listed files, and PR344's files are identical to BASE.
- The workflow change is purely additive: removing the inserted text gives the BASE file byte for byte. No permission is raised.
- The gate document describes the commits, the limits and my earlier rejection correctly. I could not verify its statements about the author's own checks.

## Reused from my first review

The login page, change-password page, Google sign-in, middleware and session code are unchanged since then. I reused my browser proof that the old code was vulnerable, and my search for other redirects. That search found no other place that sends the browser to a user-supplied address.

## Not checked

- A production build, the live sites, a real Google sign-in, and browsers other than Chrome.
- The full GitHub `validate` job, and the gate's `check` command on the real evidence commit, which does not exist yet.
