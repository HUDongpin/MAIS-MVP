# A23 review of PR342: California K-3 play labs (third review)

**Result: APPROVED for the exact PR342 required check.** I found no Critical or Important problem. Six Minor findings from my second review remain open.

Reviewer: `claude-code-subagent/a23_pr342`. I am an AI subagent, not a human reviewer, and I did not write this change. This approval grants no live, preview, deployment or content authority.

My first review rejected an earlier version. My second approved SOURCE `e01b3696a`, but PR340 merged first, so that approval can no longer be used. This review replaces both.

## Bindings I recomputed

| Item | Value |
|---|---|
| BASE | `42255b3efa42a48a25066f3991ffc4cc71c0c7cc`; still `main` on GitHub when I finished checking |
| SOURCE | `79742087f255cc544789b1ed6a897db261fcb074`, parents `85953f89e76550e3aff639a8fac95be751983205` and BASE |
| SOURCE tree | `9e1d00db2f5f332cf3078e1853f2d85283a5e15c`; re-merging the two parents gives the same tree |
| TOOLING | `1a389d2976b736bc6638ad08166e2bcc0564afd4`, only parent SOURCE, tree `ff257a526a2630bb69b566aa4f0236ea72c19ee1` |
| Source inventory digest | `e8869aa1be40a621ea371828292a8722844be02ffefbac93995f42f647328387` (19 files; I hashed each blob separately) |
| Tooling inventory digest | `09a35f54118b7a4765d7dca89dce24fbfdfc08b09c7e1b5c123de0c4efe0f892` (4 files) |
| source-checks.json SHA-256 | `444ea4a3761c884068db6c528e86351b3416a84ce1afc984b2abe35de5a77a5a` |

These match the pins and the supplied files.

## What changed since my second review

- `45c82b5e2` restores the exact tree of `e01b3696a`.
- 18 of the 19 source files are byte-for-byte the files I approved. Only the session log differs, by one sentence.
- That sentence corrects the repeat claim and is accurate about the number of games. One small point: in "Longest" and "Flat or solid" the repeats differ by color, not by wrong cards.

## Findings

### Critical

None.

### Important

None.

### Minor (all six still open; none is new)

Files are in `components/visualizations/kidplay/`.

1. `KidPlayStages.tsx:295`: in the last round of Kindergarten "Sort", three basket labels spill over and get cut below about 640 px. The round can still be finished. Fix this next.
2. `kidPlayModel.ts:1253`: a question can repeat in one play of "Longest" (16.7% of plays), "Flat or solid" (13.2%), "Quick facts" (10.5%), "Add blocks" (1.7%) and "Add big" (1.2%). I measured the same rates again.
3. `kidPlayModel.ts:699,324`: Grade 1 "Which is more?" always runs `<`, `>`, `=`, `>`, `<`. The third answer in "Who has more?" is always "Same".
4. `KidPlayStages.tsx:166,404`: some "not yet" messages stay after the child has moved on.
5. `kidPlayDescribe.ts:58,93`: screen-reader text still states the water level and some totals.
6. Pictures in "Find it" and "Which makes it?" are small on phones.

## The gate

- Compared with PR337 and PR340, only names, pins, file lists, workflow anchors, the evidence folder and the test list and count differ. PR340 also reads the inventory with a faster helper; this gate uses PR337's. I found no loosened rule.
- The workflow change is exactly the expected insertion, and earlier steps are unchanged.
- All permission flags are false.
- The gate document is accurate. GitHub shows the required check passed on the withdrawn version, as it says.

**Withdrawing and re-adding opens no bypass.** I tried these in a disposable clone, using the real withdrawn approval. All were blocked:

| Attempt | Blocked with |
|---|---|
| Tooling with no approval | `PR342_BLOB` |
| Old approval put back in its old folder | `PR342_BLOB`, and PR340's selector also blocks it |
| Old approval copied into the new folder | `PR342_SCOPE` |
| Same, with the admission re-pinned but the old reviews | `PR342_REVIEW` |
| Old head against the new `main` | `PR342_EVENT_PR` |

As a control, the old head against the old `main` was accepted.

## PR340's effect on the games

- No code the games load at run time was changed by PR340. I traced their imports.
- PR340's change to `types/index.ts` only adds a new figure type.
- The wider lab page reaches some files PR340 changed: math text formatting and two question packs. The play labs do not use them.
- The type check passes on the full tree.

## Results that are new in this review

- **Tests:** 27 of 27 contract tests and 52 of 52 play-lab tests passed.
- **Maths:** my own script checked all 65 games and 195,000 rounds. It found no wrong marked answer, no second right card and no mismatch between picture, question and praise.
- **Browser:** I played one game per grade to five stars, two at phone width and two on desktop, with no page or console errors.
- **Lesson page:** Kindergarten, Grade 1 and Grade 3 lessons each showed their play lab. My first try found none because the test server was still compiling the page.
- **Session header:** a signed-in student's two loads and one save carried their own id and returned 200. Guests sent no session requests.

## Results carried over from my second review of the same files

I did not repeat these:

- all 65 games played on a phone in dark mode, plus nine topics on desktop
- the Traditional and Simplified Chinese screens, and reading all the wording
- the block, clock-description and undo checks
- the 409 answer for a missing or wrong id
- no play labs on the Hong Kong, Mainland and US Grade 4 pages

## What I did not check

- No children have tried the games, and I did not listen to real speech.
- I did not test real phones, tablets or browsers other than Chromium.
- I did not run the owner package gate, production build, full regression suite or layout audit. I did not verify the author's reported failures there or the "Take off" timeout.
