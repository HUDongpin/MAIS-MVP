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

## Corrections after the first A23 review (2026-12-26)

An independent A23 review rejected the first version. Both Important findings are fixed:

- HK S5 and S6 personalized plans can hold only two questions, which left Unit Exercise unavailable with no other way to practise. A plan that cannot fill a five-question, single-topic round now falls back to the question catalog, preferring the plan's topic.
- The "Personalized set complete" banner reused an unlock stored by an earlier round. Unit Exercise now shows it only when the round on screen is complete.

Checked on a dev server: full S3 (personalized) and S5 (catalog) rounds, plus three new E2E tests as committed (S5, S6, returning student). Type check is clean; 129 related unit tests pass.

Other E2E tests also need Free Exploration's filters and are not marked as skipped: `fishing-game`, `math-diagram-boundary`, `student-smoke` and `student-button-dropdown-matrix`. From reading the code, the former chooser already blocked them; the CI workflow does not run them.
