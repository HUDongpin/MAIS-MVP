# A11 (QA and regression) review of PR373

Reviewer: an AI subagent (Claude Code), not a human. Identity: `claude-code-subagent/a11_pr373`. I did not write this change, and I did not read or contact the A23 review.

**Decision: approve for the exact PR373 required check. No blocking findings.** This is not approval to deploy.

- BASE `5d733f49c75eda28224dd59ae08f2559d27d19ba`
- SOURCE `91c054e1259ec008809d66c423c82ea32a7bd729`
- TOOLING `f67151208b15108828f18c2a2c0aec654c7af09e`

## Headers before and after

I ran the BASE and SOURCE routes against a local fake resolver and compared the responses.

| Response | Before | After |
| --- | --- | --- |
| GET, `Cache-Control` | `private, no-store, public, max-age=15, s-maxage=30, stale-while-revalidate=60` | `public, max-age=15, s-maxage=30, stale-while-revalidate=60` |
| GET, both CDN headers | `public, max-age=30, stale-while-revalidate=60` | same |
| Buffered POST, `Cache-Control` | `private, no-store`, with any resolver value joined on | `private, no-store` only |
| Buffered POST, `Content-Type` | `application/json; charset=utf-8` with the resolver's value joined on | `application/json; charset=utf-8` only |
| POST, resolver unreachable (503) | `private, no-store` | same |
| Streamed POST | `no-cache, no-transform` | same; this code is unchanged |

On buffered POST, `Vary`, `Content-Length`, `Content-Encoding` and both CDN headers pass through from the resolver before and after. `Set-Cookie` also passes through, with one difference: two cookies used to collapse to the last one, and now both are kept. I found no cookie set by the resolver route.

The GET body is a fixed message with no user data and no cookie, so public caching is safe. No tutor reply or error becomes more cacheable through this change.

## Can a POST reply carry a public CDN header today?

I found no way in this repository, before or after the change. In `app/api/ai-tutor/resolve/route.ts` the JSON replies set only retry, rate-limit and provider/model headers. Provider response headers are not copied. The 409 identity reply sets `private, no-store`. Middleware does not cover `/api`, and `next.config.ts` and `vercel.json` add no cache headers.

If the resolver ever sent such a header, the route would pass it on, both before and after (confirmed with the fake resolver). The automated suggestion is therefore a sensible follow-up, not a blocker.

## Findings

Blocking: none.

Low, follow-up:

1. `app/api/ai-tutor/route.ts:49-58`: the two CDN headers are not removed or set to private on POST replies. Nothing sends them today.
2. `lib/aiTutorCapacity.test.ts:51`: the test name says "whatever cache header the resolver sends", but it covers only `Cache-Control`. The gate document states the limit correctly.
3. `app/api/ai-tutor/route.ts:54` (existed before): `Content-Length` and `Content-Encoding` from the resolver are kept although the body is rebuilt. With an HTML 500 from the fake resolver, the route returned length 3 for a 223-byte body; with a gzip reply it kept `gzip` on plain text. I did not check how the hosting platform handles this.
4. I found no regular package script or CI workflow that names `lib/aiTutorCapacity.test.ts`. Apart from this admission check, a later regression may go unnoticed.

## Who relies on the old header

I found nothing that does. The client's GET warm-up uses `cache: "no-store"` and ignores the response. The latency smoke script also ignores the GET result. The status and `[...path]` routes set their own headers and are unchanged, and the voice route does not use this function. No test I found expects the old joined value.

## Digests I recomputed

With my own script, not the checker's code, for the two inventories:

- SOURCE tree: `53c03ad1b0689203a548da3baa092f6978ffe4cf`; redoing the merge with `git merge-tree` gives the same tree
- Source inventory: `bb70f622a0aadc5bc61154f03dda4b92b636c580b7466ca07ebcbcf63f3684db`; the recorded inventory file matches
- Tooling inventory: `13f72e71b7d456d3ee7f08f781bf0c553a4ac652d8e5c63e1fddb15d4d887416`
- `source-checks.json` SHA-256: `b9cdf8d93e8fd646a323e2a595edd293f8e7802ccb45f224bd7f4706b75ae884`

## Checker and workflow

Compared with PR374, the checker changes only the PR-specific names, commits, paths, counts and workflow anchors, loads `tsx` for the TypeScript test (earlier checkers do too), and records that runtime bytes changed, which is true. No rule is weaker. The tests have the same 27 cases, with two extra assertions protecting the PR374 files.

The workflow gains one selector branch, one accepted mode and two steps. The earlier PR374 `if` becomes `elif`. Every other step is unchanged.

## What I ran

- `lib/aiTutorCapacity.test.ts`: 4 of 4 pass in the worktree and in a copy outside it
- The same test file with the BASE route, in a copy: 2 pass, 2 fail. The new GET assertion and the new POST test fail on the joined headers, as they should
- Two deliberate faults in a copy (GET made private; headers appended instead of set): each was caught by one test
- `scripts/promotion-reviewed-code-pr373.test.mjs`: 27 of 27 pass
- Seven related test files (API surface security, observability hooks, expected user, resolver admission contract, admission, client backoff, latency smoke script): 70 of 70 pass
- Type check limited to the route, its test and their imports: no errors
- Owner package gate: valid, 45 resolution checks

The worktree was clean afterwards.

## Not checked

- Any real AI provider, browser, deployed site or Vercel cache behaviour. Check the GET and POST headers on both live sites after release.
- A full build, full type check, browser tests or the full regression suite.
- GitHub's own checks and the final evidence commit, which does not exist yet.
