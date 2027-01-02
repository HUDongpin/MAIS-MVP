# 2027-01-02 A04 Mainland question bank wording

- Lane: A04 (question localization), coordinating with A18, A09 and A05
- Owner: repository owner
- Branch: `claude/mainland-bank-wording-20270102` (worktree `.claude/worktrees/kind-bose-67f0de`)
- Baseline: `c6ec635d4` (`origin/main`)
- Target PR: pending
- Creation date: 2027-01-02
- Expected closeout date: 2027-01-09
- Scope: Traditional Chinese conversion and English fallback for the served HJB junior and BNU junior/high banks, including their topic titles.
- Cause: the converter inverted the many-to-one Traditional-to-Simplified table, so the last entry won (面 to 麪, 系 to 係).
- Not changed: maths, answers, option order, QA status.
- Grading: accepted answers only grew. The old gloss and old characters stay accepted, so saved answers keep their result.
- Proposal: `docs/mainland-question-bank-english-translation-proposal.md`. No translation was run.
