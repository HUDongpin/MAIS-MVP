# A11 review of PR 371: Next.js 15.5.28 to 15.5.31

Reviewer: `claude-code-subagent/a11_pr371`. I am an AI subagent, not a human. I did not write this change and did not read the A23 review.

**Decision: approve for the exact PR371 required check. No blocking findings.** This is not approval to deploy. GitHub's `validate`, including the production build, must pass on the evidence head before merging: it has never passed for this PR (finding 1).

- BASE `1deea76db62bcec029152166ce3f3e41ed01fbd5` (still GitHub `main` when I checked)
- SOURCE `21fb7e6a9e7642787cc59d50a0f828d026c0978f`
- TOOLING `6cd3c52af1301eda98d499f811c1bbcbcb48422e`

## Blocking findings

None.

## Other findings

1. **Medium, merge condition.** `validate` failed on `3fd19be7c` at the question bank step, which comes before the build in `.github/workflows/ci.yml:277-284`. So GitHub has not yet built this app with 15.5.31. I did not build it either.
2. **Medium, already in main.** The "database is locked" failure is a timing problem between tests, not caused by Next.
   - `test:question-bank` (`package.json:96`) runs eight test files in parallel with one shared `HK_MATH_DB_DIR`. Three of them use the same SQLite database. The busy timeout is 5 seconds (`lib/server/userStore.ts:3884`). In CI the lock error came from `withSqliteImmediateTransaction`.
   - The same test failed the same way on 2026-06-05 and passed on rerun (`coordination/session-logs/2026-06-05-S05.md:24,35`).
   - I held a write lock for 12 seconds while running that test file. It failed with the same error after 5.4 seconds. My failure came from opening the database; the CI one came from a later line in the same function.
   - It can fail again on any PR. A separate database folder per test file would fix it. That belongs in another PR.
3. **Low, behaviour change.** Route handlers no longer send `Content-Length`. It affects `app/api/me/avatar/route.ts:31` and `app/api/media-objects/[...objectKey]/route.ts:42`, which are the only routes that set it. Those two lines now have no effect under `next start`.
   - Both routes serve only PNG, JPEG and WebP images. Stored media cannot be audio or video (`lib/server/mediaObjectStore.ts:90`).
   - Neither route supported range requests before, so Safari range behaviour does not change.
   - Tutor voice and lesson audio are fetched and played from blob or MediaSource URLs, not streamed by URL from these routes. I found no client that reads the response length or shows download progress.
   - `scripts/prod-certification.mjs:353` reads `Content-Length`, but only for `_next` static files, and falls back to GET.
4. **Low, information.** 15.5.30 has a git tag but is not on npm and has no release page. I compared 15.5.28, 15.5.29 and 15.5.31, so any 15.5.30 change is included in the 15.5.31 comparison.

## What I checked

**Diff.** BASE to SOURCE changes four files. Ten lockfile packages change (`next`, `@next/env`, eight `@next/swc-*`), plus the root `next` entry. For all ten, the version, URL, integrity and dependency lists match the npm registry. I also hashed the downloaded `next` 15.5.31 file and it matches. `ws` 8.23.4, `cross-spawn` 7.1.2 and `source-map-js` 1.3.0 are kept.

**Next changes against this app**, from the package source:
- Middleware: the duplicate query fix applies only to matchers with `has` or `missing`. `middleware.ts` has neither.
- Cookies: an internal cookie header is now removed from edge responses. The app does not use it.
- Redirects in `next.config.ts`: no change that affects them.
- `distDir`: now refused inside `public` or `static`. The app's defaults are not there.
- Server Action redirects: I found no `"use server"` in app, components or lib.
- Images: stricter PNG, TIFF, AVIF and HEIC checks. I did not run every site image through them.
- HEAD requests now cancel the unused body. The AI Tutor stream handles cancel.
- `Content-Encoding` and `Transfer-Encoding` set by a route are also dropped. I found no route that sets them.

**Small test app.** I built one with each version (the 15.5.28 run used the 15.5.31 compiler package) and ran `next start`. Status, body size, cookies, middleware redirect, config redirect, image output and edge stream timing matched. The only difference was `Content-Length` replaced by chunked transfer. A range request returned the full 200 response in both.

**Checker and workflow.** Compared with pr369, the checker differs in PR numbers, pinned commits and digests, file list, test list and count (35 to 11), names, and `baselineRuntimeBytesChanged`, now correctly `true`. No rule is weaker. The 27 contract tests match, with PR-specific values changed and two added assertions that the pr369 step is kept. The workflow edit adds one selector branch, one allowed mode and two steps; earlier steps are unchanged.

## Digests I recomputed

With my own script, without importing the checker:
- SOURCE tree: `d712e1b5f22b10c710098383b1ba1c1f654530f1`
- TOOLING tree: `50880eb5379b0dd5cdc2694b19aaaa1ed812e24b`
- Source inventory: `dc38a107ad666a6ce8bfb68114c6208c28ae77de99750a62d34127c23e2b6d43` (the recorded file has the same content)
- Tooling inventory: `4504c4c37ad0b3492a4191e207a459dbaa0fe13816100ee5939a90009919f92f`
- `source-checks.json` SHA-256: `ac781f585150997eb2869f97c88651021c1f3e8c7b07423f614f51acc9ca2ddb`

They match the checker and the recorded checks where those state a value.

## Tests I ran

| Test | Result |
|---|---|
| `promotion-reviewed-code-pr371.test.mjs` | 27 of 27 passed |
| `release-build-gate` and `vercel-region-config` | 11 of 11 passed |
| The two version-pin tests in `release-governance.test.mjs` | 2 of 2 passed |
| Owner package gate | valid, 45 checks |
| TypeScript compile with `tsconfig.json`, output outside the worktree | no errors |
| The eight question bank files in parallel, as CI runs them | 105 of 105 passed, three times |
| The BNU junior file alone | 7 of 7 passed |
| Media store, user guard, audio stream, parent boundary, and any redirect or tutor route tests found | 26 of 26 passed |
| `currentness.test.mjs`, which names 15.5.28 as fixture data | 47 of 47 passed |

I also searched the failed logs of the nine failed CI runs among the latest 200 failed runs. Only this PR's run had the lock error.

## Not checked

- A build or browser run of the real app, including a real avatar on screen or in Safari.
- Behaviour on Vercel, in preview or production. Check avatars, work photos, tutor streaming and voice on both live sites after release.
- The rest of `release-governance.test.mjs`, the other CI suites, and the generated runtime bundles inside Next line by line.
- Whether each security advisory can be exploited in this app.
- The final evidence commit, which does not exist yet.
