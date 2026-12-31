# Exact PR350 page start-up fix admission

PR350 stops pages from drawing twice when a script arrives late (React error
#418). The inherited PR348 selector admits only its own finite commit sequence,
so it rejects every later pull request. This admission uses the same rules as
PR348 and precedes the PR348 selector. It is not a generic bypass.

## Exact source

- BASE is merged main `26a7472e90d7a4c1dd4c46ad2df21e8a2bf2e610` (the PR348 merge).
- `bcdfd3bc70e96dcbb3026769339579b9beaddc56` is the change, made on
  `187b8b29fbe21664fd32f9f4638f5c315fb595aa` (the PR346 merge), an ancestor of BASE.
- `a5831a644f90ce3470d09486b6de1d2e9b03baa4` records the pull request in the
  session log.
- SOURCE `37c46d7b633c48d570acd3ba4161aa81ce049d16` merges BASE into the branch
  without conflicts.

SOURCE differs from BASE in five files: three product files, one test file and
one session log. It changes no API, permission, dependency, stored data or
deployment file.

- `components/layout/PageContent.tsx` is a new client component that returns its
  children and draws nothing itself.
- `app/layout.tsx` and `components/parent/ParentShell.tsx` put it between an HTML
  tag and the page inside that tag.
- The author's finding is that the React inside Next 15.5.28 retries such a tag
  without going back to its start in the server's HTML, and that a component can
  be retried safely.
- The author's timing comparison used local production builds with the root layout
  change only, before BASE was merged in: 20 errors in 367 loads without it, 0 in
  367 with it. The `ParentShell` change was not measured that way.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr350-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR350 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, 13 tests for the page wrapper, the parent pages and the shared
page providers, and the native owner package gate. The GitHub `validate` check
remains responsible for release governance, type checking, regressions and the
production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR350 merges, the next pull request needs its
own admission, as before.
