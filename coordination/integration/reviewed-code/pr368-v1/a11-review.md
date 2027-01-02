# A11 QA and regression review of PR368

Reviewer: claude-code-subagent/a11_pr368. I am an AI subagent, not a human. I did not write this change and did not read the A23 review.

Decision: **approve** for the exact PR368 required check. This is not approval to deploy.

- BASE `fb9ad85f51292fc57228eed1b7a803eff95d025f`
- SOURCE `d161917367b3262b24601d9e1fb9c2f84da9c176`
- TOOLING `bf430078ad313b452c8a4704201f0b22703d1498`

## Blocking findings

None.

## Other findings

Medium: none.

Low:

1. `docs/pr368-reviewed-code-gate.md:33-42`. The limits name only the `image-size` and Next.js advisories. `npm audit` in this worktree also lists browserslist and fast-uri (high), ajv, baseline-browser-mapping, fflate, postcss-selector-parser and semver (moderate) and katex (low). PR368 changes none of those packages. It no longer lists cross-spawn, ws or source-map-js. Do not read this PR as clearing all advisories.
2. `vercel.json:18-21`. A school or LMS that shows MAIS in a frame on its own site will stop working. The repository has no sign of such use, but cannot rule it out. The gate document says this.
3. `scripts/vercel-region-config.test.mjs:54-77` checks the configuration, not a live response. Check the headers on `/login` after release.

Information: the session log still says "Target PR: pending" (line 7). Reviewer identities are plain text, and the checker runs from the PR head; the gate document states both limits.

## Headers

I read the full BASE..SOURCE diff and searched tracked text files at HEAD.

- Frames: no iframe, embed or object element found in app code. The only matches were TypeScript `WeakSet<object>` types and documents.
- Printing: the poster (`components/dashboard/MathUniversePoster.tsx:98`) writes into a blank pop-up window, and other views call `window.print()`. Neither uses a frame.
- Google sign-in redirects the whole page to accounts.google.com. I found no embedded Google sign-in script.
- Referrer: `app/practice/page.tsx:543-558` reads the lesson path only when the referrer is the same origin. This policy still sends the full address there. `lib/observability/browserReporter.ts:15` sets its own stricter policy.
- Media and course import: I found no frame or referrer dependency in the matches I read. This is a search result, not a test of playback or import.

## Lockfile

- Only the `cross-spawn`, `ws` and `source-map-js` entries change. Version, URL, integrity, dependencies and engines match the npm registry. I downloaded the three packages, and their computed SHA-512 values match the lockfile.
- Ranges fit: root `ws ^8.21.0`, cross-env `cross-spawn ^7.0.1`, postcss `source-map-js ^1.2.1`. There is one installed copy of each.
- Installed versions in node_modules match the lockfile; 55 entries are not installed and all are optional. The three installed packages are identical to the downloaded ones.

## Digests recomputed

Computed with my own script, not the checker. Every value with a recorded counterpart matches it.

- SOURCE tree: `7914c1ba69580c25351e19cc9129f047736defd0`
- Source inventory: `1eb61f85c5744aefea2ddab5ed1498ebba1c990386c042089a0df809d570a718`; the content of source-inventory.json also matches.
- Tooling inventory: `a711ccbb6c57ad7816d16aaeaf561080fac774f29484f1645f4bace79a0d2b32`
- TOOLING tree: `0fc812d5416ab38a0dc4fdafc146499823351107` (nothing recorded yet to compare with)
- SHA-256 of source-checks.json: `89a16d37babd9977427a9f7751f127d68ebf11da14d8d9c57a2366a27f821160`

## Checker compared with PR358

After normalising names and numbers, the differences are the pinned commits, paths and test list, labels, workflow anchors, and running the source tests without tsx, which these two `.mjs` files do not need. I found no weakened rule. The PR368 tests add two assertions that the PR358 checker and record are protected. Both versions have 27 tests.

The workflow edit adds one selector branch, one allowed mode and two steps. The old first `if` becomes `elif`, and the mode list line gains one entry. No earlier step is removed or changed.

## What I ran

- vercel-region-config and release-build-gate tests: 11 of 11 passed.
- PR368 contract tests: 27 of 27 passed.
- release-governance, five selected tests (workflow guard, owner mappings, SCORM lock guard, P0 package delta, security versions): 5 of 5 passed.
- Owner package gate: valid, 0 errors, 45 resolution checks.
- Header test on five deliberately broken copies of vercel.json (each header removed, unsafe referrer value, a `/login` override, a narrowed path): it failed each time, as it should.
- Small smoke checks: a 300,000-character `ws` echo with an authorization header, cross-env starting a command, and postcss producing a source map. All worked.
- At the time of review, remote main was BASE and the PR368 head was SOURCE.

## Not checked

- No full build, type check, browser test or complete release-governance run. The compiled voice route test needs a build, so I did not run it; GitHub CI does.
- No live or preview response, real Google sign-in, real voice session, media playback or course import.
- I did not review the upstream code changes inside the three packages.
- I did not test PR368 combined with PR370 or PR371. Any other merge to main first voids this admission.
