# Exact PR347 login redirect admission

PR347 stops a crafted `?next=` link from sending a user to another site after
signing in or changing a password. The inherited PR357 selector admits only its
own finite commit sequence, so it rejects every later pull request. This
admission uses the same rules as the earlier ones and precedes the PR357
selector. It is not a generic bypass.

## Exact source

- BASE is merged main `8bbf7de7692a96255f83bf328ea368c47f913fab` (the PR357 merge).
- `8c20ae1da6b75dcb6ed7d42119a257f60b741718` is the first version of the fix, made on
  `2d296367259ad1e28b4c80252cca38bba3a173fd` (the PR341 merge), an ancestor of BASE.
- `116c96c256422d13fb79cff7d230fa6a8eca60ba` corrects it. The first A23 review
  rejected the first version because the guard trusted its own placeholder host:
  `/%2e//mais.invalid/x` still left the app.
- `3d86e45a2` and `673ed21ee` are an earlier admission of the corrected fix, under
  `pr347-v1`, for main `3eee9e09f` (the PR344 merge). Main moved before PR347
  merged, which voided it, and `f7c2a4b2b` reverts it. Its reviews are not
  evidence here. This admission uses `pr347-v2`.
- `eeccaf208` merges main as of PR356. SOURCE
  `b656c743afed3b2570b15eaa2733d01cff3815fc` merges BASE, without conflicts.

SOURCE differs from BASE in six files: three runtime files (`app/login/page.tsx`,
`app/change-password/page.tsx` and the new `lib/loginRedirect.ts`), two test
files and one session log. The inventory of these files is the same as in the
voided admission. No API, dependency or lock file changes.

## Known limits of the source

- Google sign-in uses its own guard and is unchanged.
- No check used a production build or the live sites.
- `lib/loginRedirect.test.ts` is not run by the CI workflow. This admission runs
  it, and `reported-bug-source-regressions.test.ts` covers the main bypass
  strings in CI.
- The student role filter compares the path as written, so `/teacher?x=1` and
  `/%74eacher` are not sent to the student dashboard. The previous code did the
  same. It only affects the landing page.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records under `pr347-v2`: the source inventory, the recorded local checks,
the independent A11 and A23 decisions with their reports, and the admission. The
tooling author does not write the reviews. Each review binds the actual tooling
commit, both inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. Reviewer identities are plain text, not signatures: the gate proves that
the records agree with each other, not who wrote them. The workflow and the
checker run from the PR head, so the final head must be inspected before merging.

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
