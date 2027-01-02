# Exact PR368 security headers and packages admission

PR368 adds two response headers and patches three packages. The inherited PR358
selector admits only its own finite commit sequence, so it rejects every later
pull request. This admission uses the same rules as the earlier ones and precedes
the PR358 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `fb9ad85f51292fc57228eed1b7a803eff95d025f` (the PR358 merge).
- `2c369fb04` adds the headers and their test, `c69176849` updates the packages and
  SOURCE `d161917367b3262b24601d9e1fb9c2f84da9c176` adds the session log. They are
  direct descendants of BASE.

SOURCE differs from BASE in five files:

- `vercel.json`: sends `Referrer-Policy: strict-origin-when-cross-origin` and
  `X-Frame-Options: SAMEORIGIN` on every path.
- `scripts/vercel-region-config.test.mjs`: tests those headers.
- `package-lock.json`: `cross-spawn` 7.0.6 to 7.1.2, `ws` 8.21.1 to 8.23.4 and
  `source-map-js` 1.2.1 to 1.3.0.
- `scripts/release-governance.test.mjs`: the pinned `ws` version.
- One session log.

There is no migration, application code change or environment setting change.

## Effects and known limits

- Another website can no longer show MAIS pages in a frame. The author found no
  iframe, embed or LMS launch in the repository. Whether a school frames MAIS from
  its own site is not known from the repository.
- The headers take effect only on Vercel. They have not been seen on a live
  response, so check `/login` after the next release.
- `image-size`, through `pptxgenjs`, keeps its advisories. The session log gives
  the reason.
- The Next.js advisories are handled separately in PR371.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr368-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

## What is accepted

The selector accepts only PR368 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 11 header and release build tests in two test files, and the
native owner package gate. The GitHub `validate` check remains required and covers
release governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR368 merges, the next pull request needs its
own admission, as before. Any other merge to main before PR368 voids this one.
