# A01 session log: login redirect fix

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/login-redirect-fix-20261230` / `.worktrees/login-redirect-fix`
- baseline: `main` at `2d2963672`
- target PR: pending
- creation date: 2026-12-30
- expected closeout date: 2027-01-06
- scope: `/login` and `/change-password` accepted `?next=/\evil.example`, which browsers open as `https://evil.example/`. Both now use the shared guard in `lib/loginRedirect.ts`. Google sign-in has its own guard and is unchanged. The approach comes from PR 292, which stays open for its other changes.
- evidence: `lib/loginRedirect.test.ts`, plus a bypass test in the CI-run `tests/e2e/reported-bug-source-regressions.test.ts`.
