# Exact PR340 California practice math and graphs admission

PR340 corrects mathematical errors in US California practice questions, corrects
how their text is displayed, and adds graphs to them. The inherited PR338
selector admits only its own finite commit sequence, so it rejects every later
pull request. This admission follows the PR337 checker and precedes the PR338
selector. It is not a generic bypass.

## Exact source

- BASE is merged main `7f561fec10ec5e540872a50f30dea3493f1b08e7` (the PR338 merge).
- `45f5b5bd9f1fc6ea97bdf4233fb4b0872cad7901` is the first practice math change,
  made on `f2d7c46a5ac30062ee60d0bfb8d03342988fa2b9`, an ancestor of BASE.
- `2512465dc76ba93de699ee5ad0a8b103e032419a` adds the PR number to the session log.
- `8a525674b9deb59bc6b5d57e0f6db7ad266734a6` adds the graphs and corrects five
  more textbook items. The owner decided that the graphs stay in PR340.
- `20c413392602922bb554f3cfe0ce17a84fb3317a` acts on an AI review of the questions
  and updates seven K-5 entries of a review ledger.
- `431a2ad86cb66484a7dce414ec011ce6e1c35949` extends eight solvers of the US item
  audit to read simplified expressions.
- `498a5db434df52eee428cbeee3488e5ee4ae589a` merges BASE into that branch without
  conflicts.
- SOURCE `b5e8d2494f47fb3404d24c7bf69f47c9cda6d5d0` fixes two minor review findings:
  two figure descriptions that stated the answer, and one-language figure labels.
- The SOURCE tree and its exact 25-file inventory against BASE are pinned in the
  checker. The change alters runtime code (math text, answer option
  capitalisation, counting dot cards, a new `scene` figure kind and its
  drawings), live question data (two question packs and the textbook source and
  distractor files), one review ledger and one CI audit script. No API route,
  dependency or lock file changes.

Two earlier versions of this admission were prepared locally and never pushed.
The first, for `2512465d`, was stopped before a review decision. The second, for
`20c41339` merged with the PR337 main, was rejected by both A11 and A23 because
its 30 simplified prompts broke the CI audit `audit:us-math-items`, which this
SOURCE fixes. Neither version is used as evidence here.

## Known limits of the source

- The K-5 answer ledger entries for seven changed items were refreshed after an
  AI review, not a human one. This admission does not add human content review.
  The ledger's digests also do not cover figures attached in code, which 184 of
  its 336 items now have.
- Several California content audits already failed on main and still fail. No CI
  job runs them. The K-5 explanations audit lists 24 unreviewed inputs instead
  of 20, and the Grade 6-12 one lists 26 instead of 21. The K-5 independent
  answer audit fails on main since PR338 and passes on SOURCE. Digests for the
  changed Grade 6-12 textbook items were not re-signed, including the S6 digest
  that was still valid on main.
- The audit solver change makes the audit accept more notations. Its provenance
  baseline is unchanged, and its report on SOURCE is identical to the one on
  main before this change.
- `scripts/build-ccss-practice-pack.mjs` must not be rerun as it stands: its
  source lacks nine reviewed data displays that the committed pack holds.
- One case in `lib/server/publicQuestionPrivacy.test.ts` fails on both main and
  SOURCE when run alone, because it finds no Mainland P1 questions. The required
  check does not run that file.
- Some graphs, such as a parabola in a vertex question, can be read for the
  answer. The audit record lists this and the other open notes.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. The checker reuses the faster
inventory reader from the PR338 checker, so its tests stay inside the time limit;
the pinned digests were computed with the original reader. A direct evidence child adds
seven records: the source inventory, the recorded local checks, the independent
A11 and A23 decisions with their reports, and the admission. The tooling author
does not write the reviews. Each review binds the actual tooling commit, both
inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge. The tooling author also wrote the first practice math change, the audit
solver change and the last fixes.

## What is accepted

The selector accepts only PR340 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed source file, an altered earlier workflow step, a mismatched
review, an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests, the 41 math text, answer option, dot card, figure and California
question bank tests, and the native owner package gate. The GitHub `validate`
check remains required and covers release governance, type checking, regressions
and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority, and it does not revalidate any
earlier Promotion evidence. After PR340 merges, the next pull request needs its
own admission, as before.
