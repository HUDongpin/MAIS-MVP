# A23 review of PR342: California K-3 play labs (fourth review)

**Result: APPROVED for the exact PR342 required check.** I found no Critical or Important problem. Six Minor findings from my second review remain open.

Reviewer: `claude-code-subagent/a23_pr342`. I am an AI subagent, not a human reviewer, and I did not write this change. This approval grants no live, preview, deployment or content authority.

This replaces my three earlier reviews. The first rejected an older version. The second and third approved versions that can no longer be used, because PR340 and then PR343 merged first.

## Bindings I recomputed

| Item | Value |
|---|---|
| BASE | `f07fdf27cfc04a75c06553e60b7e289e52664cf2`; still `main` on GitHub when I finished checking |
| SOURCE | `00eb56ccc582510c728d63f7ccb39ec6a01e5d8a`, parents `51f6a533f735315056e09a13ebdeaf6787b2b4d1` and BASE |
| SOURCE tree | `e3959b50345c852dab85f7a62572d0f9a4df7083`; re-merging the two parents gives the same tree |
| TOOLING | `c7b0a48e5dce3ac0cd98807210fc049131fddd98`, only parent SOURCE, tree `1ee7a4d6bbdae7373b0c149b448a280c43114030` |
| Source inventory digest | `e8869aa1be40a621ea371828292a8722844be02ffefbac93995f42f647328387` (19 files; I hashed each blob separately) |
| Tooling inventory digest | `d0c0d947385d9be74ab58d5b19839d92f4fbd97098da62671e1159c2fff29ad1` (4 files) |
| source-checks.json SHA-256 | `d9ac3ca12e5396aed23639e5ead07d0e9684bba3588c68dd52def41edb8dbc69` |

These match the pins and the supplied files.

## What changed since my third review

- `51f6a533f` restores the exact tree of `79742087f`.
- The full source diff against the new BASE is byte-for-byte the diff I approved last time, so all 19 files are the same. The source inventory digest is therefore also unchanged.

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

- Compared with the last version, only the pins, the evidence folder, the workflow anchors and the comments changed.
- Compared with PR343's gate, the rules are the same. PR343 reads the inventory with a faster helper; this gate uses PR337's. I found no loosened rule.
- The workflow change is exactly the expected insertion, and earlier steps are unchanged.
- All permission flags are false.
- The gate document is accurate.

**Neither withdrawn approval can be reused.** I tried the real v1 and v2 approvals in a disposable clone. Both gave the same results:

| Attempt | Blocked with |
|---|---|
| Put back in its old folder | `PR342_BLOB`; PR343's selector also blocks it |
| Copied into the v3 folder | `PR342_SCOPE` |
| Same, with the admission re-pinned but the old reviews | `PR342_REVIEW` |
| Old head against the new `main` | `PR342_EVENT_PR` |

The tooling commit with no approval is also blocked. As a control, each old head was accepted against its own old `main`.

## PR343's effect on the games

- PR343 changed explanations and review records for lessons and practice questions. It changed no app code, types or dependencies.
- No file the games load at run time changed. The wider lab page reaches one changed question pack, which the play labs do not use.

## Results that are new in this review

- **Tests:** 27 of 27 contract tests and 52 of 52 play-lab tests passed. The type check passes on the full tree.
- **Maths:** my own script checked all 65 games and 195,000 rounds. It found no wrong marked answer, no second right card and no mismatch between picture, question and praise.
- **Browser:** I played one game per grade to five stars, none of them the games I replayed last time. Two were at phone width and two on desktop, with no page or console errors.
- **Lesson page:** a Kindergarten and a Grade 2 lesson each showed their play lab.
- **Session header:** a signed-in student's two loads and one save carried their own id and returned 200. Guests sent no session requests.

## Results carried over from my second review of the same product files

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
