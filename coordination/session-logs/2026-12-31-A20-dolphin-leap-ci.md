# Dolphin Leap browser test in CI

- Owner: Claude Code session for the repository owner. Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/352. Created 2026-12-31, expected closeout 2027-01-02.
- Branch `claude/dolphin-leap-ci-20261231`, from `26a7472e9` (the PR 348 merge).
- Why: the A11 review of PR 348 found that no CI job ran `tests/e2e/dolphin-leap.spec.ts`, the only test found to notice when `userStore.ts` stops keeping saved Dolphin Leap progress. Unit tests catch some other ways saving can break.
- Change: the `visualization-browser` job runs it on desktop in the same command as the DOM-contract spec, so the app is built once.
- Verified: the exact CI command passes locally on a production build (4 of 4). With the `dolphin_leap_progress` line removed from `lib/server/userStore.ts`, the Dolphin Leap spec fails after the reload (round 1 instead of round 3).
- Reviews of `083f216eb`: A23 approved it. A11 found the change sound but rejected the entry, because PR 350 merged during the review and the entry was pinned to the earlier main. The entry must be rebuilt on current main.
- Limits: the test uses SQLite on desktop, not Postgres or a phone. `main` requires only `validate` and `promotion-shadow-gate`, so a red `visualization-browser` blocks a release but not a merge by itself.
- Moved: PR 353 merged and voided the rebuilt entry too, so on 2026-12-31 this change moved unchanged from PR 352 (`23b8349cc`) to PR 354 (https://github.com/HUDongpin/MAIS-MVP/pull/354), branch `claude/lesson-save-ci-20261231`. The PR 352 reviews do not carry over.
