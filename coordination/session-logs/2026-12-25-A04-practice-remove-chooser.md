# A04 — remove the two-door chooser from /practice

- Owner: Claude Code session, borrowing A04.
- Branch / worktree: `claude/practice-remove-chooser-20261225` at `.worktrees/practice-remove-chooser`.
- Baseline: `4671a97c1`. Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/337. Merged with `main` at `f2d7c46a5` before gate admission.
- Created: 2026-12-25. Expected closeout: 2027-01-01.
- Owner decision: `/practice` opens directly in Unit Exercise. Free Exploration code is retained but has no entry point.

## Verification

- `npm run type-check` clean; 71/71 focused unit tests pass.
- Browser (dev server, desktop and 375px): page opens on question 1 of 5; full five-question round, summary, and guided tour work.
- E2E: Unit Exercise, lesson deep-link and California cases pass in temporary copies that replace `networkidle` waits (never idle under `next dev`, also on `/about`) or add the now-required parental consent to registration. The committed specs keep those pre-existing problems.
- Nine E2E tests that need Free Exploration are skipped via `skipWhileFreeExplorationIsHidden()`, including math keyboard and handwriting coverage on `/practice`.
