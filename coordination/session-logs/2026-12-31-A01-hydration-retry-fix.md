# 2026-12-31 A01 page start-up error (React #418)

- Lane: A01 (app shell)
- Owner: repository owner
- Branch: `claude/hydration-retry-fix-20261231`
- Baseline: `187b8b29f` (`origin/main`, the PR346 merge)
- Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/350
- Creation date: 2026-12-31
- Expected closeout date: 2027-01-07
- Problem: some page loads on both live sites logged React error #418 and drew the whole page twice. It is not tied to the K–3 labs: `/about` does it too, and the layout, error page and Next version are unchanged since the release before.
- Cause: when the shared `app/error` script arrives just after the layout script, the React inside Next 15.5.28 retries `<main>` without going back to its start in the server's HTML. React 19.3 (Next 16) fixes this; Next 15.5.31 does not.
- Proof: on the live `/about` page, every load that retried `<main>` failed (16 of 16). With only React's own fix added in the test browser, none did (0 of 28).
- Fix: `PageContent` sits between the tag and the page in the root layout and `ParentShell`. Production builds under the same script timings: 20 errors in 367 loads before, 0 in 367 after.
- Limit: the parent area uses the same pattern but was not measured, because it needs a signed-in parent.
