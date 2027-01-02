# 2027-01-02 Nova Lens safety, moderation and usage limit

- Lane: A07 (AI tutor)
- Owner: repository owner
- Branch: `claude/hopeful-elgamal-bfc650` (worktree `.claude/worktrees/hopeful-elgamal-bfc650`)
- Baseline: `c6ec635d4` (`origin/main`, the PR 368 merge)
- Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/377
- Creation date: 2027-01-02
- Expected closeout date: 2027-01-09
- Scope: give `app/api/nova-lens/runs/route.ts` the AI Tutor's crisis check, content moderation and per-student limit, and show a clear limit message in the overlay.
- False-alarm check: both classifiers were run over 322,612 strings from `data`, `lib`, `app`, `components` and `public`. No lesson text matched a crisis rule. The profanity rule `媽的` matched `媽媽的…` in two word problems and is corrected in the shared helper.
- Class setting: a class set to `fallback-only` gets a local hint instead of a live reply, as in the AI Tutor chat.
