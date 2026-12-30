# Exact PR347 login redirect admission

PR347 stops a crafted `?next=` link from sending a user to another site after
signing in or changing a password. The inherited PR344 selector admits only its
own finite commit sequence, so it rejects every later pull request. This
admission follows the PR344 checker and precedes the PR344 selector. It is
not a generic bypass.

## Exact source

- BASE is merged main `3eee9e09f5e5edcd8ea8d71be6972b4052946f8f` (the PR344 merge).
- `8c20ae1da6b75dcb6ed7d42119a257f60b741718` is the first version of the fix, made on
  `2d296367259ad1e28b4c80252cca38bba3a173fd` (the PR341 merge), an ancestor of BASE.
- `116c96c256422d13fb79cff7d230fa6a8eca60ba` corrects it. The first A23 review
  rejected the first version because the guard trusted its own placeholder host:
  `/%2e//mais.invalid/x` still left the app. No review of the first version is
  evidence here.
- SOURCE `e0e6198756c72d7b907a26d06323cf1a8be1d0f8` merges BASE into the branch
  without conflicts.
- The SOURCE tree and its exact 6-file inventory against BASE are pinned in the
  checker. The change alters three runtime files (`app/login/page.tsx`,
  `app/change-password/page.tsx` and the new `lib/loginRedirect.ts`), two test
  files and one session log. No API, dependency or lock file changes.

## Known limits of the source

- Google sign-in uses its own guard and is unchanged.
- The author checked the first version of the login and change-password pages in
  headless Chrome on a local development server, and the corrected guard with
  unit tests and random inputs only. Neither was checked on a production build or
  the live sites.
- `lib/loginRedirect.test.ts` is not run by the CI workflow. This admission runs
  it once, and `reported-bug-source-regressions.test.ts` covers the main bypass
  strings in CI.

- The student role filter compares the path as written, so `/teacher?x=1` is not
  sent to the student dashboard. The previous code did the same. It only affects
  the landing page.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr347-v1`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. The tooling author also wrote the PR347 change. Reviewer identities are
plain text, not signatures: the gate proves that the records agree with each
other, not who wrote them. The workflow and the checker run from the PR head, so
the final head must be inspected before merging.

## What is accepted

The selector accepts only PR347 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 34 login redirect and source regression tests, and the native
owner package gate. The GitHub `validate` check remains required and covers
release governance, type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR347 merges, the next pull request needs its
own admission, as before.
