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
- A11 and A23 reviews of `881f1eecf`: A23 rejected it because the closing question asked for one pair of spots the same distance from 1, and there are two. Fixed, along with their smaller points: a phone label that could read as "1 15/12", crowded numbers at 320px, a hint that could repeat a used way, "Progress saved" showing before later misses were sent, a retry message shown after a refusal, and Chinese wording for jumping. Leaping now waits up to five seconds for earlier progress, so a way found before is not hidden.
- The landing label no longer prints over the fish on phones. A sweep of all 602 missed landings found no overlap at 320, 360, 390 and 1280px.
- The tests sit in `components/games/` because the component test gate runs everything under `components/` in regular CI.
