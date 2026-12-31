# 2026-12-31 A04 California Kindergarten practice questions

- Lane: A04 (Practice), borrowing A21 for writing the questions. A18 review is the owner's.
- Owner: repository owner
- Branch / worktree: `claude/suspicious-jemison-09cb94` / `.claude/worktrees/suspicious-jemison-09cb94`
- Baseline: `187b8b29f` (`origin/main`, the PR346 merge)
- Target PR: pending
- Creation date: 2026-12-31
- Expected closeout date: 2027-01-07
- State: uncommitted, waiting for the owner's curriculum review
- Scope: 21 questions, so the count sequence, compose and decompose, and teen numbers topics fill a five-question round from their own questions.
- Review sheet: `coordination/content-qa/2026-12-31-us-ca-kindergarten-practice-additions.md`
- `build-ccss-practice-pack.mjs` is safe to run again. It used to drop nine reviewed data displays that existed only in the generated pack; they are now in `source.json`. This replaces the "do not re-run" note in `2026-12-26-us-ca-practice-math-audit.md`.
- Each topic needs at least five Low and five Medium questions. If all were Low, every skill stage would pick the same five.
- Overlap: `claude/k3-practice-play-20261231` changes none of these files. Its test "a Kindergarten topic with only three questions still opens its own games" will need a new title once this lands.
