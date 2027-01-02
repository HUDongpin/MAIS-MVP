# 2027-01-02 A20 Practice page game cards

- Lane: A20 (Game-based learning)
- Owner: repository owner
- Branch: `claude/practice-game-cards-20270102` (worktree `.claude/worktrees/practice-game-cards-20270102`)
- Baseline: `2f636eebe` (`origin/main`)
- Target PR: pending
- Creation date: 2027-01-02
- Expected closeout date: 2027-01-09
- Scope: the Practice page shows all six games in one "Math games" panel, in grade order. Math Match Quest, Virus Blaster and Mighty Tank Battle were not linked before. They keep their `/games/...` addresses, and are no longer titled "Draft Game".
- `DolphinLeapEntry.tsx` is folded into `PracticeGameEntries.tsx`.
- Overlap: PR 365 moves the game cards below the questions and edits both card files. Whichever lands second needs a small merge: keep this panel, in PR 365's position.
- Taco Truck Rush is not in this repository; it is a private prototype.
- Not checked: no teacher has read the new Chinese lines.
