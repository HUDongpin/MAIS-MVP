# 2026-12-31 A04 California K–3 games on Practice

- Lane: A04 (Practice), borrowing A06 for the play lab options and A20 for the game step
- Owner: repository owner
- Branch: `claude/k3-practice-play-20261231`
- Baseline: `187b8b29f` (`origin/main`, the PR346 merge)
- Target PR: https://github.com/HUDongpin/MAIS-MVP/pull/349
- Creation date: 2026-12-31
- Expected closeout date: 2027-01-07
- Scope: on `/practice`, the 19 California K–3 topics open on their existing play lab games, then the same five questions. "Just the questions" skips the games at any time. Other grades and curricula are unchanged.
- Hands-on games come first on Practice only. The lab page and lessons keep each topic's own order.
- The games are not scored and do not change mastery, stars or game unlocks. They send learning events with the source `practice`.
- A background plan refresh no longer changes the topic after a child has started playing.
- Three Kindergarten topics (count sequence, compose and decompose, teen numbers) have three questions each, so a round cannot be filled. They open on their own games, and the five questions still come from another Kindergarten topic, as before.
- Three topics have no hands-on game yet: `2.OA` facts and arrays, `3.OA` multiplication and division, `3.NBT` arithmetic.
- Overlap: PR348 (`claude/dolphin-leap-20261230`) also edits `app/practice/page.tsx`. A trial merge of that file has no conflicts.
- Not updated: `tests/e2e/california-student-assignment-flow.spec.ts` opens Practice as a Grade 1 student, but it already waits for a "California Math Practice Beta status" panel that was removed earlier.
- 2027-01-01: merged `main` at `0ec159c36`. Choosing "Just the questions" now also holds the topic, so a slow plan refresh cannot send the child back to the games. The reported "Start Mission" scroll problem cannot occur: that button and the island regions render only in Explore mode, and the games only in Unit mode.
