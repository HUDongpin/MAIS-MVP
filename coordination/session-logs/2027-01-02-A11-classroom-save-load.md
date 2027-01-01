# A11 session log: classroom save load measurement

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/classroom-save-load-20270102` / `.claude/worktrees/sharp-rubin-024712`
- baseline: `main` at `fb9ad85f5` (the PR 358 merge)
- target PR: pending
- creation date: 2027-01-02
- expected closeout date: 2027-01-09
- task: measure how many students can save at once before saves fail, and rank what to move out of the shared `app_state` row. Storage code is not changed.
- result: failures begin with 2 students once a lesson save overlaps other work. See `coordination/reports/classroom-save-load-20270102.md`.
- added: `scripts/classroom-save-load/` (seed, load, runner and a unit test). `scripts/classroom-load-smoke.mjs` is unchanged because earlier release approvals pin it.
- data: synthetic accounts in a disposable local PostgreSQL 16 container. Nothing was sent to a preview, production or any provider.
- checks: type check passes, new unit test 5/5, existing classroom smoke test 71/71.
