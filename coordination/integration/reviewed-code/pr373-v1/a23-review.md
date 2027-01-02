# A23 review of PR373: AI Tutor cache header

Reviewer: `claude-code-subagent/a23_pr373`. I am an AI subagent, not a human. I did not write this change and did not read the A11 review.

**Decision: approved for the exact PR373 required check only.** This is not permission to merge, deploy or change live content.

- BASE `5d733f49c75eda28224dd59ae08f2559d27d19ba`
- SOURCE `91c054e1259ec008809d66c423c82ea32a7bd729`
- TOOLING `f67151208b15108828f18c2a2c0aec654c7af09e`

## Blocking findings

None.

## Other findings

1. **Low: the gate document describes the old shared-cache behaviour incompletely** (`docs/pr373-reviewed-code-gate.md:26-28`). It says a browser or shared cache "may now keep" the GET reply. Vercel's shared cache already keeps it. Two GET requests to the live www.mais.hk, which still sends the joined header, returned `x-vercel-cache: MISS`, then `HIT` with `age: 6`. The cause is the existing `Vercel-CDN-Cache-Control` header, which has priority. The change therefore mainly affects browsers and other caches that follow `Cache-Control`. The document overstates the effect, so this is not a safety problem.
2. **Low, already present: CDN headers from the resolver are passed on** (`app/api/ai-tutor/route.ts`, `jsonResponse`). If the resolver ever sent a public `CDN-Cache-Control` or `Vercel-CDN-Cache-Control`, the chat reply would carry it. I found no code in the resolver route that sets either header. Vercel documents that it caches only GET and HEAD, and chat uses POST. This change does not make it worse, and the document discloses it. Removing both headers would be a sensible follow-up.
3. **Information: repeated `Set-Cookie` headers from the resolver are now all kept.** The old code kept only the last one. A search of the tutor route folder found no cookie being set, so I expect no effect today. The document does not mention this.
4. **Information: the app's own prewarm request will not use the browser cache.** `components/ai/AITutorProvider.tsx:3262` fetches with `cache: "no-store"`.

## 1. Gate integrity

- Compared with the PR374 checker, the differences are the names, commits, digests, paths, test list and count, `baselineRuntimeBytesChanged: true` (correct, because a route changes), and `--import tsx` for the source tests. No rule is weaker.
- The tests differ only in matching names, paths and counts, plus two added assertions that the PR374 files are preserved.
- The workflow at TOOLING equals `expectedWorkflow(BASE)` exactly. It adds one selector branch, one accepted mode and two steps. Earlier branches and steps are unchanged.
- All six permission flags are false.
- By reading the code and running its tests: a squash, moved base, extra file, later commit, other PR or changed source file is rejected.
- Using tsx is sound here. The test file is TypeScript, many earlier checkers also use tsx, the workflow runs `npm ci --ignore-scripts` first, and `NODE_OPTIONS` is not passed on. The full file tree is checked before and after the tests. tsx does not check types; the separate `validate` check has to do that.
- As the document says, the checker runs from the PR head and reviewer identities are plain text. Someone must inspect the final head before merging.

## 2. Scope

- BASE..SOURCE changes only the three files listed in the document. SOURCE..TOOLING changes only the four listed tooling files.
- The parents of SOURCE are `9d6c0b1a561827801d22bc665ee5662f827d7764` and BASE, in that order. A fresh `git merge-tree` of them gives the same tree as SOURCE.
- On GitHub, main equals BASE (checked twice), and PR373 is open with head `9d6c0b1a5`.

## 3. Release effect

| | Before | After |
| --- | --- | --- |
| Vercel cache, GET | 30 s, then up to 60 s stale | The same |
| Browser, GET | Joined header containing `no-store` | May keep it for 15 s, then up to 60 s stale |
| Buffered chat POST | `private, no-store` joined with any resolver value | Exactly `private, no-store` |
| Streamed chat POST | `no-cache, no-transform` | The same |

- **Rollout and rollback:** old and new versions return the same fixed body without user data, so a cached copy from either is harmless. I did not establish whether Vercel clears this entry on deployment.
- **Personal replies:** I found no way for this change to make one cacheable.
- **Tools:** the deployment smoke test does not request this route. The latency smoke test reports `x-vercel-cache`, which this change does not affect. My search of `scripts`, `tests`, `.github` and `lib` found no tool that depends on the old joined value.
- **Both sites:** www.mais.hk and www.mais.ac currently send the joined header, so the fault is real on both.

## 4. Gate document

Accurate apart from finding 1. Its known limits are honest. It correctly says that the new header must be checked on both live sites after release.

## 5. Recomputed values

- SOURCE tree: `53c03ad1b0689203a548da3baa092f6978ffe4cf` (matches)
- Source inventory: `bb70f622a0aadc5bc61154f03dda4b92b636c580b7466ca07ebcbcf63f3684db` (matches, and the recorded file has the same content)
- Tooling inventory: `13f72e71b7d456d3ee7f08f781bf0c553a4ac652d8e5c63e1fddb15d4d887416` (matches)
- SHA-256 of `source-checks.json`: `b9cdf8d93e8fd646a323e2a595edd293f8e7802ccb45f224bd7f4706b75ae884`

## What I ran

- PR373 contract tests: 27 of 27 passed.
- `lib/aiTutorCapacity.test.ts` with tsx: 4 of 4 passed.
- `observabilityHooks` and `apiSurfaceSecurity` tests: 45 of 45 passed.
- Owner package gate: valid, no errors, 45 resolution checks.
- A small script comparing the old and new ways of copying headers.
- Three read-only GET requests to the live prewarm address: two to www.mais.hk and one to www.mais.ac. They contact no AI provider.
- I read Vercel's current cache documentation.

## What I did not check

- No build, type check, browser test, chat request or AI provider call.
- The new code on Vercel, in a preview or live.
- The final evidence commit and GitHub checks, which do not exist yet. SOURCE and TOOLING were not pushed when I reviewed them.
