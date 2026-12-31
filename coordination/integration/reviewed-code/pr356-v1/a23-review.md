# A23 student safety and release review of PR356

Result: **approved-for-exact-pr356-required-check**. No Critical or Important findings; six Minor ones.

I am an AI subagent (`claude-code-subagent/a23_pr356`), not a human reviewer. I did not write this change. This decision covers only the exact versions below. It grants no merge, deployment, preview, content or live authority, and approves none of the suggestions in the notes.

## Versions and digests

| Item | Value |
|---|---|
| BASE | `74b05aa8228bb2b434107ad8f93b0f465904e5e4` |
| SOURCE | `cbc28a688e2fb19f98805d5bd7d88890727038b3`, tree `42d13e76b105ae3e7dd832f76fe1a35887386a04` |
| TOOLING | `de20bdea25696c2798c066198e54aa89fb6a9683`, tree `ac62f060b105299ec14b0aa3906c22eaff315e9f` |
| Source inventory digest (1 file) | `4849daa9ecafe8f8f617d527776f946f1fb796910edc0bef180a836caafdc08a` |
| Tooling inventory digest (4 files) | `f676800d4ede80f9602d52cf37bc167ae212c2e0db436de4636a428e385b46ae` |
| source-checks.json raw SHA-256 | `0746039a2d624ea5a7952c9fe0156af6ee61f6245a54ac6b2d9a4bc9ab00633a` |

I computed both inventory digests with my own script and got the same values from the checker's functions. Live `main` was BASE at the start and again shortly before I wrote this.

## Findings

Critical: none. Important: none.

Minor (N is the notes file, G is `docs/pr356-reviewed-code-gate.md`):

1. **Unverifiable remarks about children, in a public repository.** N lines 16, 80 and 169 say children enjoyed the prototypes, played Taco Truck Rush, and that one asked for better sound. No name, age, school or other identifying detail is given, and line 169 says this is not evidence of learning. Nothing else in the repository supports the remarks. The repository is public, and the text is already on the public pull request branch. The owner should be comfortable with that.
2. **Written to the owner, with sources others cannot see.** N lines 20 and 210 cite "your" session and earlier session notes. Lines 80 and 81 name prototypes described as private. I found no secret, account detail, local path or private link.
3. **Out of date on Dolphin Leap.** N line 79 says "Being added to MAIS", and line 210 calls it work in progress. It is in BASE. G and the pull request text both say so.
4. **The 98-pattern method is described loosely.** N line 208 says every number was replaced and sign differences count separately. Replacing only the digits gives 114 patterns; treating a minus sign as part of the number gives 98. The conclusion does not change.
5. **"Real questions" are partly reworded.** N line 58 introduces them as real. The prism (line 64) and marble (line 67) rows shorten the bank's wording. The numbers match real questions.
6. **G's known limits omit finding 1.** G line 23 onward discloses the unapproved status, the count commit, the stale Dolphin Leap text and the paper summaries, but not that the remarks about children are unverified.

## Can the notes reach students?

I found no route by which they can.

- The file sits at the repository root, not in `public/`, `app/`, `data/` or `lib/`. Only the gate document and the checker name it.
- I found no code in `app`, `lib` or `components` that reads root Markdown files. The Tailwind content list does not cover the root.
- `.vercelignore` does not exclude root Markdown, so a future deployment upload could include the file, like the other root notes already there. I found nothing that would serve it.
- It is not in a question pack, and it says it is suggestions only, with no code or content changed.

## Accuracy of the notes

The two question packs are identical at `3eee9e09f` and TOOLING, so these counts hold at both.

- Confirmed: 2,310 questions in 64 topics; every row of the grade table; 1,500 generated and 810 textbook questions; 29 car questions; 310 exact repeats; 269 of 612 textbook answers with no digit; 43 Grade 9 chapter 3 questions, all about quadratics and tagged F-LE; three Kindergarten topics with three questions each.
- The Dolphin Leap, Taco Truck Rush, Light Keeper, Fair Game, Treasure Scales and Cargo Crew totals match topic sets I chose from the topic titles. The Coaster Lab total matches the remainder.
- K-3 labs, run at both commits: 65 games in 19 topics. My script found 17 games beyond picking or counting. Including the one tap-to-count game gives the stated 18, and then the same three topics have no hands-on game.
- All 64 topics appear in the lab assignment file. Dolphin Leap has six rounds, its own collection, server-side results and an account-deletion rule. The older games' 80% rule and PR342's two redone records are also confirmed.
- The summary page for Wouters et al. supports d = 0.29, no significant motivation gain, and better results with other teaching.

## The admission

- Parents, trees and file lists are as stated. Redoing the merge gives the SOURCE tree exactly.
- Compared with PR354, the checker changes the pins, names and counts, and drops the CI workflow test run. No other rule is loosened. PR336 also ran only contract tests and the owner package gate. Dropping that run is reasonable, because SOURCE changes no workflow.
- The workflow edit equals the checker's expected text. It adds a selector branch, an allowed mode and two steps. Workflow permissions stay `contents: read`.
- All six permission flags are false and compared exactly, and each review must say `liveAllowed: false`. The checker has no deployment step.
- Apart from finding 6, I found G accurate.

## What I ran

- `node --test scripts/promotion-reviewed-code-pr356.test.mjs`: 28 tests, 28 passed, 0 failed, about 44 seconds.
- `node scripts/release-package-gate.mjs --json`: exit code 0.
- My own scripts for the inventories, question counts, K-3 games and lab assignments.
- On GitHub, the pull request's current head fails `promotion-shadow-gate`, as expected without an admission. Its `validate` check passed.

## Not checked

- The complete gate check with real evidence, which does not exist yet, and GitHub runs of SOURCE or TOOLING, which are not pushed.
- A production build or the running site. The finding that nothing serves the notes comes from reading configuration and searching code.
- Whether merging to `main` starts a deployment on the hosting side.
- The Habgood and Barzilai pages, which refused automated reading (HTTP 403), and the full text of any paper.
- What children did or said with the prototypes, and the prototypes themselves.
