# A08 session log: send the app_state payload once per write

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/app-state-single-bind-20261231` / `.worktrees/app-state-single-bind`
- baseline: `main` at `187b8b29f`
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/351
- creation date: 2026-12-31
- expected closeout date: 2027-01-07
- problem: in production, `POST /api/lesson-progress` fails with Postgres `53200` (out of memory) in the `UPDATE public.app_state` of `writePostgresDatabaseWith`. The payload is about 27 MB.
- change: the payload is bound once, compared with the stored row inside Postgres, and no longer returned. The final check compares the row version (`ctid`) instead of the payload.
- PostgreSQL 16 tests (local `postgres:16-alpine`, synthetic data): Nova integration 14/14 including the three fault-injection modes, durable practice attempts 2/2, notice outbox 14/14.
- pre-existing failures: `scopedLessonPostgresIntegration` (12 of 13), `accountDataPostgresIntegration` (6 of 10) and `studentActivityPostgresIntegration` (26 of 29) fail. The per-test results are identical on unmodified `187b8b29f`. CI does not run these files.
- memory, 27.6 MB synthetic row, peak resident size of the database process, old then new: full save 999 MB, 444 MB; lesson-progress save 550 MB, about 445 MB; full save with the learner-authority tables installed 1011 MB, 453 MB.
- address-space limit sweep, old then new: full save fails at 876 MB, passes at 501 MB; lesson-progress save fails at 575 MB and passes at 625 MB, fails at 465 MB and passes at 490 MB. The old failures are `53200` in the same UPDATE as production.
- not solved: a save still holds the row lock for seconds, so a second save can still hit the 1000 ms `lock_timeout` (`55P03`). Memory still grows with the row.
- not run: the Resend webhook PostgreSQL suite (left to CI). Not measured: production's memory limit and the make-up of its row.
