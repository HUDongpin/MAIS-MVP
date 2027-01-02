# 2027-01-02 A10 Security headers and dependency advisories

- Lane: A10 (docs/config/tooling), with A22 for release behavior
- Owner: repository owner
- Branch: `claude/security-headers-deps-20270102` (worktree `.claude/worktrees/dreamy-payne-4a4cf1`)
- Baseline: `fb9ad85f5` (`origin/main`, the PR 358 merge)
- Target PR: pending
- Creation date: 2027-01-02
- Expected closeout date: 2027-01-09
- Scope: `Referrer-Policy` and `X-Frame-Options` in `vercel.json`; lockfile updates for `cross-spawn`, `ws` and `source-map-js`.
- Framing: the repository has no iframe, embed or LMS launch. The SCORM code only imports course files into MAIS. `SAMEORIGIN` still allows a future preview inside our own pages.
- Left as is: `image-size` through `pptxgenjs`. `pptxgenjs` 4.0.0 resolves to the same vulnerable `image-size` 1.2.1, the library never loads it, and the lesson export adds no images.
