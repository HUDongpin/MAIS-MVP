# A11 review of PR348, Dolphin Leap

Reviewer: `claude-code-subagent/a11_pr348`. I am an AI subagent, not a human. This review covers QA, regressions, code and architecture. It grants no merge, deployment or live authority.

**Result: approved for the exact PR348 required check.** I found no Critical or Important problem and eight Minor ones.

## Versions and digests

- BASE `187b8b29fbe21664fd32f9f4638f5c315fb595aa`
- SOURCE `32483ef4a13ae624c4c2b598790d7f279dcc0146`, tree `78b75b404425ea9b25808b27d7a2c5a067cc80b8`, 23 files
- TOOLING `348931b7a83b4dfcda59fec9e43faad1aae0760b`, tree `52b3aa7d64e30f3ed994023f7ac80cbbb68f7f19`, 4 files, direct child of SOURCE
- Source inventory digest, computed by me: `3ff16b2df9246b009082cd6820cbfbba0608effdc31e9932a11e8b651fd82d7e`. The recorded inventory is the same.
- Tooling inventory digest, computed by me: `e3141506fbfcbe373ad327b61d5a39ea5db7869d55f8a612b2cc1431578727a8`
- SHA-256 of the raw recorded checks: `8fd355576ae547fb37682c75f018275d58cf718921e69df4e79809ec301ed9a0`

I computed the inventories with the checker's own inventory functions, in my own clone.

## Findings

Critical: none. Important: none.

Minor:

1. **Regular CI would miss two regressions.** No workflow runs `tests/e2e/dolphin-leap.spec.ts`. Removing the `dolphin_leap_progress` line at `lib/server/userStore.ts:7880` loses all progress, and moving the landing label at `components/games/DolphinLeapScene.tsx:283` shows a wrong place. Both edits passed the unit tests. The browser spec caught both.
2. **A leap can be lost if its save fails while the child leaves.** `lib/dolphinLeapQueue.ts:37`: if a save is already on its way, the child leaves inside the app, and that save then fails, it is not tried again. I reproduced this with the queue alone. It needs a server or connection failure at that moment.
3. **Slow or failed loading can hide an earlier way.** `components/games/DolphinLeapGame.tsx:42`: after 5 seconds, or at once on an error, play starts without earlier progress until a reload. The page says so, and saved data is kept. The author disclosed this.
4. **The loading message can be off screen on a phone.** At 390 by 844 the line is below the dimmed Leap button, so a child sees only a dim button for up to 5 seconds.
5. **Slightly low contrast.** White on `#d9431e` is 4.40:1. The small line in the Leap button (`DolphinLeapGame.module.css:38`) and "Play" on the card (`DolphinLeapEntry.tsx:27`) are below the 4.5:1 wanted for text of that size.
6. **The Nova Tutor button covers a corner of the large button on desktop.** I saw it over "Play again" at 1280 by 900. Most of the button stays free. The author disclosed this.
7. **All refusals give the same advice.** `DolphinLeapGame.tsx:115`: every response below 500 that is not a success tells the child to sign in again, even where that would not help.
8. **The browser spec is sensitive to a slow development server.** See below.

## What I ran

At TOOLING, on a clean copy:

- Contract tests: 27 of 27 passed.
- The six Dolphin Leap test files: 26 of 26 passed.
- Owner package gate: valid, no errors, 45 resolution checks.
- `npm run type-check`: passed. `npm run test:components`: 1010 of 1010 passed.
- Account deletion tests: 22 of 22 passed.
- Production build: passed.

Gate: the workflow equals the checker's expected additive edit exactly. Compared with PR346, the checker and tests differ only in names, pinned ids, paths, test lists and counts. I found no loosened rule. The gate document matches what I checked.

Trial edits: 11 small breakages, one at a time. The unit and deletion tests caught 9. The browser spec caught the other two (finding 1). All were restored.

Browser spec: on the development server the unmodified spec failed twice and passed once. In both failures the game page had not opened within 8 seconds. The second failure's trace shows all requests stalled for about 5.5 seconds, as the server recompiled after my trial edits. I did not trace the first one. On a production build it passed 8 of 8 (four desktop, four phone), and the card opened the game in about 0.1 seconds in four tries.

My own browser checks in Chrome:

- Full game, reload halfway through round 3, finale, play again, and reload after finishing: all correct.
- Landing labels: all 602 missed landings at each of 320, 360, 390 and 1280 px. Every label was at the landing spot, with none clipped or over a fish or number.
- Loading delayed 3 seconds: Leap waited, then worked. A round opened during loading kept its earlier way. Delayed 12 seconds: play began at about 5 seconds. Error 500: play began at once.
- Two failed saves, then success: the win was saved on the third try.
- Changing round during a leap cancelled it and sent nothing. Leaving sent the waiting miss once, both by page load and by the in-app link.
- Another child signing in while the page was open: the save was refused and the second child's record stayed empty. Requests naming another child, or no child, got 409. Four kinds of bad input got 422.
- Eight saves at once were all kept. XP stayed at 0 after all six rounds were completed.
- Keyboard play and resizing during a leap worked.

Storage: the SQLite file held the records. Deleting a student in a small in-memory example removed only that student's record, and the data export included it. By reading, Postgres stores the whole state through the same normalizer, as it does for the existing game collections.

The closing question is right: 3/4 and 5/4 are each 1/4 from 1, and 2/3 and 4/3 are each 1/3 from 1.

## Not checked

- Postgres was read, not run.
- Sound was read, not heard.
- Safari, Firefox, real phones and screen readers.
- Chinese wording by a teacher or native reader, and `npm run check:hk-zh`.
- Account deletion through the website.
- The complete gate with its evidence commit, which does not exist yet.
