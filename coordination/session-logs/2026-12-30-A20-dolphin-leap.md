# 2026-12-30 A20 Dolphin Leap

- Lane: A20 (Game-based learning)
- Owner: repository owner
- Branch: `claude/dolphin-leap-20261230`
- Baseline: `3eee9e09f` (`origin/main`)
- Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/348
- Creation date: 2026-12-30
- Expected closeout date: 2027-01-06
- Scope: the owner-approved Dolphin Leap prototype becomes a practice game at `/student/practice/games/dolphin-leap`, with a card on `/practice`. It is open to every student: no score unlocks it.
- Why a card: `/practice` opens in unit mode, where the island map and its game markers are hidden.
- Saving: leaps go to `/api/gamification/dolphin-leap`, and the server works out finished rounds from them. The record (`dolphin_leap_progress`) is removed with the account. It awards no XP, points or badges, so the A17 reward economy is unchanged.
- Shared surface: `lib/server/userStore.ts` gains one stored collection (A12).
- Review fixes: the first automated reviews of the pull request found two real saving bugs. A two-fish round now keeps its first way after a reload, and a win during another save is sent right away without sending any leap twice (`lib/dolphinLeapQueue.ts`).
- Left as is: on desktop the floating Nova Tutor button covers a corner of the Leap button. Leap still works.
