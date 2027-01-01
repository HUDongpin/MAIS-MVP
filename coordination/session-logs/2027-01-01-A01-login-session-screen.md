# A01 session log: login session screen

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/login-session-screen-20270101` / `.worktrees/login-session-screen`
- baseline: `main` at `40aafadc3`
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/366
- creation date: 2027-01-01
- expected closeout date: 2027-01-08
- scope: signing in, registering and resetting a password showed the account-change screen ("Refreshing your session"). Its "Try again" button, or switching tabs while the next page loaded, reloaded `/login` and cancelled the navigation. Sign-in now has its own screen, offers a retry only after 10 seconds, and the retry continues to the chosen page. Real account changes keep the existing screen and checks.
- scope, added by the owner on 2027-01-01: the same screen on `/student/tools/visualizations`. Leaving and returning to a page now uses the neutral loading text while the account stays hidden and is rechecked. A background request refused with 401/403/409 now rechecks the session itself; before, the screen stayed until someone pressed "Try again". After one recheck, further 401/403 answers within 60 seconds do not hide the page again. 409 always does.
- evidence: `tests/e2e/login-signing-in-screen.spec.ts` and `tests/e2e/visualizations-session-screen.spec.ts` (not part of CI; all four fail on the baseline) and `components/providers/appProvidersSessionIsolation.test.ts` (CI).
