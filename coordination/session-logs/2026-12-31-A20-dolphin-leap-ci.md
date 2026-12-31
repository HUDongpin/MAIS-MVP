# Dolphin Leap browser test in CI

- Owner: Claude Code session for the repository owner. Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/352. Created 2026-12-31, expected closeout 2027-01-02.
- Branch `claude/dolphin-leap-ci-20261231`, from `26a7472e9` (the PR 348 merge).
- Why: the A11 review of PR 348 found that no CI job ran `tests/e2e/dolphin-leap.spec.ts`, the only test that notices when saved progress is lost.
- Change: the `visualization-browser` job runs it on desktop in the same command as the DOM-contract spec, so the app is built once.
- Verified: the exact CI command passes locally on a production build (4 of 4). With the `dolphin_leap_progress` line removed from `lib/server/userStore.ts`, the Dolphin Leap spec fails after the reload (round 1 instead of round 3).
