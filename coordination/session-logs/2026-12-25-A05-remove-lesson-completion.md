# A05 — remove the "Lesson completion" section from lessons

- Owner: Claude Code session, borrowing A05.
- Branch / worktree: `claude/remove-lesson-completion-20261225` at `.worktrees/remove-lesson-completion`.
- Baseline: `f2d7c46a5`. Target PR: pending.
- Created: 2026-12-25. Expected closeout: 2027-01-01.
- Owner decision: remove the self-check section, including its "Mark lesson complete" button, from every lesson. Completion now comes from practice mastery. The progress API and saved records are unchanged.

## Verification

- `npm run type-check` clean; 110/110 lesson, onboarding and progress-request unit tests pass.
- Browser (dev server, desktop and mobile): section absent for California P1, P5, S1 and S4; practice renders with no page errors. A completion saved through the API still appears on the unit map after reload.
- `lesson-world-menu.spec.ts`: two edited tests still stop on expectations unrelated to this change: "personalized unit stops" expects 16 Grade 1 units (4 are served), and "Shape Reasoning" expects a "4.4 Interactive lab" menu label.
- `lesson-all.spec.ts` and `student-button-dropdown-matrix.spec.ts` were edited but not run.
