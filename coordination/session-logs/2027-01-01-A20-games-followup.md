# 2027-01-01 A20 Practice games follow-up

- Lane: A20 (Game-based learning)
- Owner: repository owner
- Branch: `claude/games-followup-20270102` (worktree `.worktrees/games-followup`)
- Baseline: `eaf605ea6` (`origin/main`, the PR 359 merge)
- Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/361
- Creation date: 2027-01-01
- Expected closeout date: 2027-01-08
- Scope: two findings from the PR 359 reviews.
- Student text: the guided tour, the badge and the rewards panel no longer say that a score unlocks a game. The panel shows what the two open games really pay (28 and 35), in all three languages.
- Why the old rule text is still in the code: the PostgreSQL learner authority compares `automaticRewardAuthorityRules()` with the copy it last published, and reports an error on a difference. Students now read `studentRewardEarnRules()` instead, and a test holds the published rules still.
- Left as is: rewards already in a student's history keep the label "Cleared the grade-level Adventure Island". It is rewritten each time records load, so changing it would touch stored records.
- Waiting rewards: each win has its own place on the device, so two open tabs cannot overwrite each other. Wins still waiting in the first version's list are moved over. The game only says a reward is safe when the device stored it.
- Check: `practice-games.spec.ts` wins in two tabs while saving fails. It fails on the PR 359 code (1 of 2 rewards paid) and passes here.
