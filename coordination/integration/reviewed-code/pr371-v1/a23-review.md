# A23 review of PR371 (Next.js 15.5.28 to 15.5.31)

Reviewer: an AI subagent, not a human. Identity `claude-code-subagent/a23_pr371`.
I did not write this change and did not contact or read the other reviewer.

**Decision: approved for the exact PR371 required check only.** This is not
approval to deploy. No blocking findings.

- BASE `1deea76db62bcec029152166ce3f3e41ed01fbd5`
- SOURCE `21fb7e6a9e7642787cc59d50a0f828d026c0978f`
- TOOLING `6cd3c52af1301eda98d499f811c1bbcbcb48422e`

## Findings that do not block

Medium
1. `docs/pr371-reviewed-code-gate.md`, "Effects and known limits", is incomplete.
   Next 15.5.31 drops `Content-Encoding` and `Transfer-Encoding` from route handler
   responses as well as `Content-Length` (`node_modules/next/dist/server/send-response.js`,
   `FORBIDDEN_HEADERS`). A route that set `Content-Encoding` itself would send
   unreadable data. I searched `app`, `lib`, `middleware.ts`, `next.config.ts` and
   the non-promotion scripts and found none that does, so I see no effect today.
2. `validate` failed on PR head `3fd19be7c`. Its log shows one failing test, with
   "database is locked", as the document says. It has not run on SOURCE or TOOLING,
   which are not pushed. It must pass on the evidence head before merging.

Low
3. The document says nothing in the repository reads `Content-Length`. Taken
   literally that is wrong: `scripts/prod-certification.mjs:290` and `:353`,
   `scripts/parent-production-acceptance.mjs:353` and
   `scripts/monitor-teacher-notice-health.mjs:204` read it from live responses.
   These are harmless. The size guards still count the bytes received, and the
   asset probe at `:353` covers `/_next` files and falls back to GET. I found no
   reader that needs the header from the avatar or stored media routes.
4. The document does not mention other framework changes: image optimizer input
   checks (TIFF, PNG size, EXIF), redirects followed after server actions,
   middleware matching of repeated query keys, and a ban on build output inside
   publicly served folders. The build folders I tried (`.next` and two under
   `.tmp`) are still accepted.
5. Branch protection has `strict: false`, so GitHub does not require the branch to
   be up to date. The document says to confirm the base by hand. If any other PR
   merges first, this admission is void.
6. The workflow and checker run from the PR head, and reviewer identities are plain
   text. The document states both limits. Inspect the final head before merging.

## What I checked

Gate integrity
- After replacing PR numbers, the checker and tests differ from the PR369 versions
  only in pins, paths, labels, source tests and counts, anchors, and
  `baselineRuntimeBytesChanged`, which is now true and correct. No rule is weaker.
- The workflow equals `expectedWorkflow(BASE workflow)` exactly: one selector, one
  mode name and two steps are added, and earlier steps are unchanged.
- All six permission flags are false.
- In a throwaway clone with placeholder reviews, `select` accepted the exact PR head
  and the exact merge. It rejected a squash, reversed parents, a moved base (PR and
  push), another PR number, a later empty commit, a later package change, a merge
  with a changed tree and an extra evidence file. I deleted the clone.

Scope
- BASE..SOURCE changes the four files listed in the document. The commit parents
  match the pins. A fresh `git merge-tree` gives the SOURCE tree.
- In the lock file only `next`, `@next/env`, eight `@next/swc-*` entries and the root
  dependency line changed. All ten integrity values match the npm registry.
- Remote main equalled BASE and the PR head was `3fd19be7c5e9991b420a15d53136dc84726bb919`
  when I last checked, just before writing this.

Release effect
- I found no Next version pin in the deploy, staging, build gate or certification
  scripts. The live pins are the four in `scripts/release-governance.test.mjs`. The
  `15.5.28` in `coordination/integration/ca-textbook-currentness-v1/currentness.test.mjs:102-105`
  is fixture data, and that test file passes.
- The production workflow uses Node 24 and Vercel CLI 54.9.0, both unchanged. Next's
  Node requirement allows Node 24.
- Rollback looks safe from the code: the deploy script promotes the previous Vercel
  deployment again, and this PR has no migration, stored data or setting change.
  Rolling back brings the fixed advisories back. I did not rehearse a rollback.

## Digests recomputed

- SOURCE tree: `d712e1b5f22b10c710098383b1ba1c1f654530f1` (matches)
- Source inventory: `dc38a107ad666a6ce8bfb68114c6208c28ae77de99750a62d34127c23e2b6d43` (matches; the JSON file is also byte-identical)
- Tooling inventory: `4504c4c37ad0b3492a4191e207a459dbaa0fe13816100ee5939a90009919f92f` (matches source-checks.json)
- SHA-256 of source-checks.json: `ac781f585150997eb2869f97c88651021c1f3e8c7b07423f614f51acc9ca2ddb`
  (nothing earlier to compare it with; the decision record binds it)

## Tests I ran on TOOLING

- PR371 contract tests: 27 of 27 passed
- `release-build-gate` and `vercel-region-config`: 11 of 11 passed
- `prod-certification` and `release-governance`: 110 passed, 0 failed, 11 skipped
- `deploy-vercel-production`, `prepare-vercel-staging` and `next-clean-build`: 69 of 69 passed
- `ca-textbook-currentness-v1/currentness.test.mjs`: 47 of 47 passed

## Not checked

- No full build, type check, browser test, running app or Vercel deployment.
- I did not run the owner package gate itself or the checker's full `check` command.
- I did not assess the advisories or whether they can be exploited here.
- I compared the installed 15.5.28 and 15.5.31 packages by reading the main changed
  server, client and build files, not every file (not the bundled `compiled` code or
  the native compiler).
- After the next release, check avatars, stored media, sign-in and both live sites.
