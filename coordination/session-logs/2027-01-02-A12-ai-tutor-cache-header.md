# 2027-01-02 A12 AI Tutor response headers

- Lane: A12 (backend/API)
- Owner: repository owner
- Branch: `claude/ai-tutor-cache-header-20270102` (worktree `.claude/worktrees/wonderful-thompson-909c0d`)
- Baseline: `fb9ad85f5` (`origin/main`)
- Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/373
- Creation date: 2027-01-02
- Expected closeout date: 2027-01-09
- Scope: `GET /api/ai-tutor` sent `private, no-store` and `public, max-age=15...` in one `Cache-Control` header. It now sends only the public value. Chat replies always send `private, no-store`, and no longer repeat `Content-Type`.
- Not done here: merge, deployment, and the `promotion-shadow-gate` approval record.
