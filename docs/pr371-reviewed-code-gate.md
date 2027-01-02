# Exact PR371 Next.js 15.5.31 update admission

PR371 updates Next.js from 15.5.28 to 15.5.31. The inherited PR369 selector admits
only its own finite commit sequence, so it rejects every later pull request. This
admission uses the same rules as the earlier ones and precedes the PR369 selector.
It is not a generic bypass.

## Exact source

- BASE is merged main `1deea76db62bcec029152166ce3f3e41ed01fbd5` (the PR369 merge).
- `01646af2f` updates the package and `3fd19be7c` adds to the session log. They were
  made on `fb9ad85f5` (the PR358 merge), an ancestor of BASE.
- SOURCE `21fb7e6a9e7642787cc59d50a0f828d026c0978f` merges BASE without conflicts. It
  keeps the package updates from PR368.

SOURCE differs from BASE in four files:

- `package.json` and `package-lock.json`: `next`, `@next/env` and the `@next/swc-*`
  packages, 15.5.28 to 15.5.31. No other package changes.
- `scripts/release-governance.test.mjs`: the four `next` version pins.
- One session log.

No application code, migration or environment setting changes.

## Effects and known limits

- This changes the framework that serves every page and API route.
- Next.js 15.5.31 drops `Content-Length` from route handler responses. The avatar and
  stored media routes set it. The author found nothing in the repository that reads it
  and no range request support in either route.
- The author found no way to exploit the fixed advisories in the app on Vercel.
- The `validate` check failed once on `3fd19be7c`: a question bank test got
  "database is locked" from its temporary SQLite database. The cause was not
  investigated further. `validate` must pass on the evidence head.
- It has not run on Vercel. Check both live sites after the next release.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr371-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR371 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed. GitHub does
not rerun a green PR check when main moves, so confirm the base before merging.

The required check verifies complete materialization before and after running the
contract tests, the 11 header and release build tests in two test files, and
the native owner package gate. The GitHub `validate` check remains
required and covers release governance, type checking, regressions and the
production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR371 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR371 voids this one.
