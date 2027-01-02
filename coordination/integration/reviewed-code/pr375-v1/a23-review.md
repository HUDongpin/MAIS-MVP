# A23 review of PR 375: candidate-to-live promotion and integration

Reviewer: an AI subagent, not a human. Identity: `claude-code-subagent/a23_pr375`. I did not write this change and did not read the A11 review.

Decision: **approve for the exact PR375 required check only**. This gives no permission to deploy, preview or merge.

- BASE `2f636eebe533ae1021f8c781b3a24967f1bdea88`
- SOURCE `72ff45f47fb5bdf2fb152cc8086a83ca2d0f3eab`
- TOOLING `2ceb99ee073e8c367b4ec7eb9cdb9fe66b90f937`

## Blocking findings

None.

## Other findings

Medium (act on these before merging)

1. **Merge timing.** The production release workflow binds its candidate to the current protected main commit (`.github/workflows/production-deploy.yml:19`). Merging PR375 before the BASE release finishes would move main away from that candidate. When I checked, the last three runs of that workflow were for older commits and none was listed for BASE. CI on BASE was still running at my one check of it. Wait for the BASE release to finish, then confirm main is still BASE.
2. **The repository is public and the report describes an unfixed weakness.** `coordination/reports/classroom-save-load-20270102.md` says that one lesson save can make other students' answers fail, and names the locks. It contains no credentials, user data or production measurements, and the open PR already shows it. Merging adds little exposure, but the owner should know. The storage fix remains open.

Low (no change needed for this admission)

3. `scripts/classroom-save-load/seed.mts:3` says the script refuses every other port. It does not: `config.mjs` checks the protocol, host, database name and query string, but accepts any port. The gate document describes the limit correctly.
4. `scripts/classroom-save-load/run.mjs:16` accepts any `--template` database name. The script only copies from it, on the same local server; the database it drops is still name-checked.
5. `run.mjs:47` passes the whole shell environment to the local app copies. An operator with real provider keys in that shell would pass them on. Use a clean shell.
6. The session log says type checking passes. `tsconfig.json` and `tsconfig.next.json` include `*.ts` and `*.tsx`, not `*.mts`, so that check does not cover `seed.mts`.
7. Inherited limits, stated honestly in the gate document: reviewer names are plain text, the checker runs from the PR head, and GitHub does not rerun a green PR check when main moves. The repository allows squash merges. A squash would fail the post-merge check, but only after it had landed. Use a merge commit.

## What I checked

Gate integrity
- With PR numbers normalised, the PR375 checker differs from the PR370 checker only in its pinned commits, digests, paths, test list and count, workflow anchors, and names. No rule was removed or loosened. The test differences are the matching ones.
- The workflow change adds the PR375 selector branch, one allowed mode and two steps. The only two lines replaced are the first selector line (`if` becomes `elif`) and the mode list (one entry added). Earlier steps are unchanged.
- All six permission flags are false.
- In a throwaway clone I built a synthetic evidence commit, clearly marked as test data, and ran the checker's `preflight` on it:

| Case | Result |
|---|---|
| Exact PR head | accepted |
| Exact merge commit | accepted |
| Moved base, PR event | rejected |
| Moved base, merge | rejected |
| Different PR number | rejected |
| Squash | rejected |
| Reversed parents | rejected |
| Fast-forward | rejected |
| Later empty commit | rejected |
| Extra file in the PR | rejected |
| Merge that adds a file | rejected |

- The PR370 gate also rejects this commit, so a new admission is needed. I deleted the clone.

Scope
- BASE..SOURCE adds exactly the seven files listed in the gate document, all mode 100644. No product code, dependency, migration or setting changes. SOURCE..TOOLING changes the four expected files.
- Commit parents are exact. A fresh `git merge-tree` of SOURCE's parents gives the same tree as SOURCE.
- Remote main equals BASE, and the PR head is still `87414970e109f2db1b14b63c7194e98029ecc347`. I checked both at the start and end.

Release effect
- A staging dry run gives 3494 files and the same source manifest root for BASE and TOOLING: `cc4f0817b9ad5820cde1524d980cd362f6d933c5c8821813b92b65a59cd80ba0`. So this PR does not change the files selected for the production package.
- The staging script selects only three named files from `scripts/`, and `coordination/` is forbidden there. I found no reference to the new scripts in `package.json`, other scripts or other workflows. Only this admission runs the new test file.
- The app's storage code that I searched reads its database address only from `POSTGRES_URL`, the variable the load scripts validate.

Report and gate document
- I found the gate document accurate and its limits honest.
- The failure and timeout totals in the report's four summary tables match its "Every run" table.
- Between the measured commit and BASE, only two test files changed under `lib` and `app`, so the product code there is the same.
- The nine-table lock described in the report exists in `lib/server/userStore.ts` (around line 8205).

## Recomputed digests

| Item | Value | Match |
|---|---|---|
| SOURCE tree | `8a5a55cccb946915902a42a62eef19fcd4d826e6` | pinned value: yes |
| Source inventory | `fe820f9d4af50947e18e1e05c60445114bed61a1f2cff96a539762671aba3688` | pinned value: yes |
| Tooling inventory | `2554f33dc36c0a1ea96cf48952e2bde69112106ea6315b2b573af3285cf8c731` | recorded checks: yes |
| SHA-256 of `source-checks.json` | `c8076fa3b54270c1fbca918fd1921e1e724405449498282a5e2ac69f57ae8cb3` | no earlier value to compare |
| TOOLING tree | `5f77dd2525480970540d4363fbc920c04c235367` | no earlier value to compare |

`source-inventory.json` is byte-identical to my recomputed inventory. I used the checker's own digest functions for the two inventory digests.

## Commands run

- `scripts/promotion-reviewed-code-pr375.test.mjs`: 27 of 27 passed.
- Load script and release build tests: 13 of 13 passed.
- `scripts/release-package-gate.mjs --json`: valid, no errors. I did not view its count of 45 resolution checks.
- `npm run check:imports` and `npm run check:stray-types`: passed.

## Not checked

- I did not run the load, Docker, PostgreSQL, a full build, the type check or the full CI suite. The report's measurements are not reproduced.
- I did not run the checker's full `check` command or the workflow on GitHub. The real evidence commit does not exist yet, so its final head must be inspected before merging.
- I did not inspect production or its settings.
- I did not verify the report's statements about what students see, or its storage proposal. This approval does not endorse that proposal.
