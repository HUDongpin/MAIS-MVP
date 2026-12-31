# A23 review of PR348, Dolphin Leap

I am an AI subagent, `claude-code-subagent/a23_pr348`, not a human reviewer. This
review grants no merge, deployment or live authority. The owner decides.

## Result

Approved for the exact PR348 required check. I found no Critical or Important
problem. Four Minor points are listed below.

## Versions and digests

- BASE `187b8b29fbe21664fd32f9f4638f5c315fb595aa`
- SOURCE `32483ef4a13ae624c4c2b598790d7f279dcc0146`, tree `78b75b404425ea9b25808b27d7a2c5a067cc80b8`, 23 files
- TOOLING `348931b7a83b4dfcda59fec9e43faad1aae0760b`, tree `52b3aa7d64e30f3ed994023f7ac80cbbb68f7f19`, 4 files, direct child of SOURCE
- Source inventory digest `3ff16b2df9246b009082cd6820cbfbba0608effdc31e9932a11e8b651fd82d7e`
- Tooling inventory digest `e3141506fbfcbe373ad327b61d5a39ea5db7869d55f8a612b2cc1431578727a8`
- `source-checks.json` raw SHA-256 `8fd355576ae547fb37682c75f018275d58cf718921e69df4e79809ec301ed9a0`

I computed both inventories with my own script. They match the checker, the
recorded inventory and the recorded checks.

## Findings

Critical: none. Important: none.

Minor:

1. `components/games/DolphinLeapGame.tsx:42` and `:140-144`. If earlier progress
   takes over five seconds or fails to load, a way saved before is not shown
   until a reload. The page says the earlier fish could not be loaded, and what is
   saved stays saved. The author states this limit.
2. `components/games/DolphinLeapGame.tsx:76` and `:221`. A hint disappears as soon
   as the child changes a number, and the round's opening line returns. A child
   told to count the jumps to a mark must remember that while tapping.
3. `components/games/DolphinLeapGame.tsx:66-72`. At 320 px a full stop after a
   fraction can wrap to the start of the next line, for example after 15/12.
   The sentence is still readable.
4. The site's floating Nova Tutor button lies over part of the game. In my
   desktop screenshots it covered the right end of "For grown-ups". The author
   says it can cover a corner of Leap. Leap worked in every run.

## What I checked

### The two earlier rejections

- Closing question: the pairs the same distance from 1 are 3/4 with 5/4 and 2/3
  with 4/3. 2/5 and 1/2 have no partner. "Two pairs" is true in all three
  languages.
- Landing label: I made all 602 possible missed leaps at 320, 390, 768 and
  1280 px with reduced motion. Every label showed the right fraction, was within
  1 px of the true spot, covered no fish or number, and stayed inside the scene.
  I also looked at labels beside the fish, beside 1, and at both ends.

### Play in Chrome

- All six rounds with normal motion from the `/practice` card, with misses, all
  three hints, the same way twice, a reload and a departure mid-round, the
  closing screen, and play again. The first way and the finished rounds were kept.
- All six rounds with reduced motion: English at 320 (dark), 390 and 768 px,
  Traditional Chinese at 390 and 1280 px (dark), Simplified Chinese at 320 px. No
  page scrolled sideways. I looked at a selection of the screenshots.
- Keyboard only: one round won and the next opened, with visible focus.
- Changing round or window size during a leap, and five rapid taps, caused no
  wrong or repeated leap.
- A slow load, a server failure and a retry gave true status messages.

### Math, teaching and language

- Messages and hints agreed with the leap in every case I played. The rule tests
  cover every setting for the outcome and for the hint about marks.
- 3.NF.A.2, 3.NF.A.3 and "part of 4.NF.A.1" fit the tasks. The note that fifths
  often come in grade 4 is right, because grade 3 uses halves, thirds, fourths,
  sixths and eighths.
- I read all the Chinese. The meaning, fraction wording and script are correct.
  I am not a teacher or a native reader.

### Safety and data

- Guest: can play, no progress request is sent, and the API answers 401.
- Shared computer: a stale tab of one child got 409 after another child signed
  in, and the second child saw and stored nothing of the first. A request that
  names no student also got 409.
- Stored: the student id, the ways found, the last 40 leaps and a time. Sound
  choices stay in the browser. Five kinds of bad input got 422.
- After account deletion the student's record was gone from the test database.
- XP, level, streak and badges were unchanged by two winning leaps. Nothing is
  locked. I saw no request to another host; sounds are made in the browser.
- Fishing Master and Adventure Island still open, and an unknown game address
  shows the not-found page.

### Gate

- Parents, trees, file lists and file modes are as stated. The branch merge of
  BASE recomputes to the same tree.
- After replacing the PR numbers and names, the checker and its tests differ from
  PR346's only in pinned values, paths, test lists and labels. No rule is looser.
  The workflow edit only adds the PR348 branch, mode and two steps.
- `docs/pr348-reviewed-code-gate.md` is accurate.

### Commands at TOOLING

| Check | Result |
| --- | --- |
| `node --test scripts/promotion-reviewed-code-pr348.test.mjs` | 27 of 27 passed |
| Six Dolphin Leap and game rule test files | 26 of 26 passed |
| `node scripts/release-package-gate.mjs --json` | valid |
| `npm run audit:zh-hans:strict` | passed |
| `npx tsc --noEmit` | passed |
| `npm run check:hk-zh` | failed with 2 regressions |

The `check:hk-zh` failure is not from this PR: its report step fails on BASE with
the same two regressions, 麪/麵 and 甚麼/什麼, at the same minority counts.

## What I did not check

- Sound by ear, a screen reader, a real phone or tablet, or a browser other than
  Chrome.
- A production build, the full regression suite, the repository's own Playwright
  test, or the GitHub checks.
- Real students, or a review of the Chinese by a teacher.
- The final evidence commit, which did not exist when I reviewed.
