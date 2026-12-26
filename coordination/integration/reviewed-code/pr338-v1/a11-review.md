# A11 review of PR338: California lesson math corrections and their admission tooling

**Decision: approved-for-exact-lesson-math-required-check.** No blocking finding.

I am an AI subagent (Claude Code, `claude-code-subagent/a11_pr338`), not a human. I did not write the source or the tooling, and I did not read the other reviewer's output.

This is round 3 and it stands alone. Round 1 approved an older source, `5a90afd4b`. Round 2 approved `213fe3574` with tooling `363c8ba1c`, on the previous main. Both are superseded and must not be used.

## Bindings

| Item | Value |
|---|---|
| BASE (main after PR337) | `f8d7f691df870cf8a401c1694530ed3eb3d39d82` |
| SOURCE | `0c5425454cf330d91c3e21f05a6a96fc32c621ca` |
| SOURCE tree | `d4bc97979d10997659c9890bdfcaed2c90e126c8` |
| TOOLING (sole parent SOURCE) | `876bf1e1a1091580a9439b55a3ff7f9a9c678a86` |
| Source inventory digest (158 files) | `a727f43b5d30224de28df973aece52b48abf8b775c6df40b789540b692c2c866` |
| Tooling inventory digest (4 files) | `e3c5d5199e81301fe9363f438cf4fef72560c6055df82b6e7f22a9bc483624cb` |
| SHA-256 of `source-checks.json` | `94a21f769b5ba743308ec3d1674f0df5311ef330d0c9159ddc62bd6a85184046` |

I recalculated both inventory digests with a separate Python program that compares full `git ls-tree` listings and hashes every blob. They match. `source-inventory.json` is byte-identical to my result plus a newline.

## Source

**The PR's content has not changed since round 2.**
- `git diff f2d7c46a5 213fe3574` and `git diff BASE SOURCE` are byte-identical. All 158 files have the same blobs at `213fe3574` and at SOURCE. The source inventory digest is therefore the same as in round 2.
- The revert `e9c17e228` restores exactly the tree of `213fe3574`, so the withdrawn tooling leaves nothing behind.

**PR337 and this change do not interact in the code.**
- They have no changed file in common. PR337 changes the practice landing page, its shell, the guided tour, tests and its own admission. It does not change any shared lesson component.
- The practice page can show questions from the pack this PR edits. Only wording and answers of four questions change; ids and structure do not. PR337's own 74 practice tests pass on the combined code.

**Content review, from rounds 1 and 2, on the same bytes:**
- I read every lesson change. All paths fit the stated purpose; none is a route, dependency, lock file, workflow or authentication file.
- I server-rendered and hydrated all 305 lessons in headless Chrome, with up to 120 random interaction steps each. There was no crash, key warning, duplicate id or missing SVG definition. The only hydration warning, in `congruence-criteria`, was already on main.
- The two edited chapter tests were corrected, not weakened. The new regression test fails on the old code, apart from three control checks.

I did not repeat the browser run in round 3.

| Command (run in round 3 at TOOLING) | Result |
|---|---|
| `npm run type-check` | exit 0 |
| `npm run test:components` | exit 0, 914 of 914 |
| `npm run test:question-bank` | exit 0, 105 of 105 |
| `npm run audit:us-math-items` | exit 0, P0 0, P1 0, P2 8 |
| `npm run test:ccss-textbook` | exit 0, 8 of 8 |
| `node --test coordination/integration/ca-textbook-currentness-v1/currentness.test.mjs` | exit 0, 47 of 47 |
| `npm run test:release-governance` | exit 0, 164 passed, 0 failed, 11 skipped |
| The three PR337 practice test files | 74 of 74 |
| PR338 contract tests, in a separate clone | 29 of 29, 53 s |

**Why 914 and not 919:** PR337 removed eight tests from `practiceAdventureArenaShell.test.ts` and added three, because it removed the mode chooser. That file went from 22 tests to 17. No lesson test was lost.

## Tooling

- **Compared with the round 2 tooling:** only the pins, the workflow anchors, the lineage rule, one corrected test message and one added assertion changed in the checker and its test.
- **Compared with the PR337 checker:** the structure is the same. PR338 adds the area check and the batched inventory, and leaves out PR337's practice tests. One small difference is listed under findings.
- **Lineage:** all eight commits from SOURCE back to the fork point are pinned with their exact parents. I checked them against the repository. Both second parents and the fork point must also be ancestors of BASE.
- **Workflow:** after removing the inserted branch, mode name and two steps, the file is byte-identical to BASE.
- **Document:** the commits, file counts, withdrawn admission and acceptance rules agree with the repository. I cannot confirm its sentence about the other review's first verdict, because I did not read that review.

### Adversarial cases

I ran the real command line in a disposable clone with synthetic evidence, labelled as such. The valid pull request and the valid merge were accepted. Every case below was blocked with exit 2:

- **Withdrawn admission:** admission naming the old tooling, reviews bound to it, my real round 2 decision reused, the old recorded checks, evidence built on the old tooling.
- **Old main:** as pull request base, as the push's previous commit, as the merge's first parent, and named in the admission.
- **Event:** PR number 337 or 339, another moved base, fork head.
- **History:** later commit, later empty commit, squash, reversed parents, three-parent merge, different first parent, extra commit before the evidence.
- **Content:** merge altering a lesson, merge adding a file, extra evidence file, lesson changed in the evidence commit, extra tooling file, one changed workflow value.
- **Reviews:** swapped roles, swapped files with hashes recalculated, rejected verdict, unknown key, report bytes that differ.
- **Files:** executable evidence, symbolic-link evidence, executable checker, a change hidden with `assume-unchanged`.

The complete `check` passed for the valid pull request (75 s) and the valid merge (59 s). The limit is 300 s per command.

## Findings

**Blocking:** none.

**Low:**
1. `k5-independent` passes on main without this PR and fails with it, because `compose-2d-q02` and `shape-hierarchy-q03` have not been re-reviewed. I measured this in round 2 on the same question data. It is disclosed. The other two changed questions also still need that review.
2. Eleven chapter openers, `CcssLessonAdapter.tsx` and `build-ccss-practice-pack.mjs` differ from the CA004 records. This is disclosed, and the currentness tests pass.
3. The checker is part of the pull request it checks. It protects against drift and mistakes, not against someone who can replace the checker and both reviews. The PR336 and PR337 designs have the same limit.

**Note:**
4. If a command inside `check` fails, PR338 blocks but does not save that command's output. PR337 saves it first. This only makes a failure harder to diagnose.

## Limits

- On macOS the full `check` stops with `ENAMETOOLONG` in my clone, because one tracked path has 985 characters. I ran it with a small preload outside the repository that shortens only those paths and still looks for symbolic links. It does not change the checker. Linux allows longer paths.
- When I checked, main on GitHub was BASE, but the PR head there was still `f9a6b0053`. SOURCE, TOOLING and the evidence commit have not run on GitHub yet and need their own green run.
- The 11 skipped governance tests cover the Promotion workflow. They are switched off in the test file on main too. They give no assurance about the new workflow steps; my own checks above do.
- I did not run the Next.js app, the production build, `test:mvp` or the end-to-end suites.
- I did not check mobile layout, dark mode, screen readers or browsers other than Chrome.
- I did not re-audit lessons this PR leaves unchanged, or the areas it lists as not audited. I did not review PR337 itself beyond its interaction with this change.

## Not approved

This decision covers only the exact required check for the commits above. It does not approve a merge, deployment, preview, live content or the whole question pack. It is not a human sign-off, and it does not re-sign question review digests, the CA004 records or any earlier Promotion evidence. The owner decides whether to merge. If main moves again, this decision no longer applies.
