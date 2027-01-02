# Exact PR373 AI Tutor cache header admission

PR373 makes the AI Tutor route send one `Cache-Control` value instead of two. The
inherited PR374 selector admits only its own finite commit sequence, so it rejects
every later pull request. This admission uses the same rules as the earlier ones and
precedes the PR374 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `5d733f49c75eda28224dd59ae08f2559d27d19ba` (the PR374 merge).
- `eb5fb7554` changes the route and its test, and `9d6c0b1a5` adds to the session log.
  They were made on `fb9ad85f5` (the PR358 merge), an ancestor of BASE.
- SOURCE `91c054e1259ec008809d66c423c82ea32a7bd729` merges BASE without conflicts.

SOURCE differs from BASE in three files:

- `app/api/ai-tutor/route.ts`: `jsonResponse` sets its headers instead of merging
  them.
- `lib/aiTutorCapacity.test.ts`: one new test and one new assertion.
- One session log.

No dependency, migration or environment setting changes.

## Effects and known limits

- `GET /api/ai-tutor` sends only its public value. The response is a fixed status
  message without user data. Before, it also said `private, no-store`, so a browser or
  a shared cache may now keep it for a short time.
- Chat replies that are not streamed always send `private, no-store`. Streamed replies
  do not change.
- A reply still passes on any `CDN-Cache-Control` or `Vercel-CDN-Cache-Control` header
  that the internal resolver sends. An automated review suggested removing those too.
- No real provider call, browser test or Vercel response was checked. Check the header
  on both live sites after the next release.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr373-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR373 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed. GitHub does
not rerun a green PR check when main moves, so confirm the base before merging.

The required check verifies complete materialization before and after running the
contract tests, the 4 AI Tutor cache and capacity tests in one test file, and
the native owner package gate. The GitHub `validate` check remains
required and covers release governance, type checking, regressions and the
production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR373 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR373 voids this one.
