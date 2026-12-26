# A23 content review of PR 338, round 3

Decision: approved for the exact lesson math required check only.

I am an AI subagent (Claude Code), not a human reviewer. I did not write the
lesson changes or the admission tooling, and I did not read the A11 review.

## Earlier rounds

- **Round 1: rejected**, on `5a90afd4be1e366e31f6ce85f44832461acc76e5`. Four
  lessons showed students something false or wrong: `exponential-vs-linear` ("the
  gap keeps growing", when it first shrinks or stays level), `metric-conversion`
  ("7 cm = 0.00006999999999999999 km"), `complex-conjugates` ("-3² + 4² = 25",
  without parentheses) and `rational-exponents` ("(3√8)²", which reads as 3 times √8).
- **Round 2: approved**, on `213fe35746ac7e3479a059fe5a510169e491681a` with tooling
  `363c8ba1ce1ab7b3986696abd2596c234180681b`. All four errors were fixed. PR 337
  then merged first, so that decision was never used and is superseded.

This decision was made afresh on the commits below.

## Bindings

| Item | Value |
|---|---|
| BASE (main after PR 337) | `f8d7f691df870cf8a401c1694530ed3eb3d39d82` |
| SOURCE | `0c5425454cf330d91c3e21f05a6a96fc32c621ca` |
| SOURCE tree | `d4bc97979d10997659c9890bdfcaed2c90e126c8` |
| TOOLING (sole parent SOURCE) | `876bf1e1a1091580a9439b55a3ff7f9a9c678a86` |
| Source inventory digest, 158 files | `a727f43b5d30224de28df973aece52b48abf8b775c6df40b789540b692c2c866` |
| Tooling inventory digest, 4 files | `e3c5d5199e81301fe9363f438cf4fef72560c6055df82b6e7f22a9bc483624cb` |
| `source-checks.json` SHA-256 | `94a21f769b5ba743308ec3d1674f0df5311ef330d0c9159ddc62bd6a85184046` |

I computed both inventory digests with my own Python script, not with the
checker. The recorded `source-inventory.json` equals my inventory.

## Round 3: the content is unchanged

- The full diff from the earlier main to `213fe3574` and the full diff from BASE to
  SOURCE are byte-identical: 158 files, and the same source inventory digest.
- No lesson, question, narration or content script differs between `213fe3574` and
  SOURCE. The only differences are the 21 files PR 337 brought in.
- The withdrawn tooling commit is fully reverted: `e9c17e228` has the same tree as
  `213fe3574`, and SOURCE contains no PR 338 tooling file.
- PR 337 changes the practice page, its shell, the guided tour, tests and its own
  admission files. It changes how the practice page picks questions, not any
  lesson, question or narration.
- In a scratch clone of TOOLING, the type check passes and `npm run
  test:components` passes: 119 files, 914 tests, including all 10 lesson
  regression tests and the opener tests.

## Content checks done on `213fe3574`, not repeated

They still apply because the content bytes are identical.

- Read the whole change: the full diff in round 1 and the corrections in round 2.
- Ran all 145 changed lessons through their real controls: 144,635 states, with
  every printed equation and inequality that my script could parse evaluated.
  104 lessons were covered completely; 41 were sampled at up to 2,500 states
  each. No error remained.
- Rechecked the four round 1 errors. `exponential-vs-linear`, `complex-conjugates`
  and `rational-exponents` were covered in every state. For `metric-conversion`,
  1,100,000 conversions matched exact decimal shifting; free typing allows other
  values, which I did not exhaust.
- Recalculated the changed geometry figures and the correlation values.
- On the old lessons, 65 of the 68 page checks fail and 3 pass, which matches the
  audit document.

## The four questions

Solved from the visible text only. Exactly these 4 of 810 questions differ from
main, and each has one correct answer. The en, zh and zhHans texts match.

| Question | My answer | Other options | Result |
|---|---|---|---|
| `compose-2d-q02` | hexagon | triangle, circle and oval are impossible | pass |
| `shape-hierarchy-q03` | parallelogram | rectangle and square are not always true; pentagon never is | pass |
| `circle-pi-q02` | 2 × 3.14 × 5 = 31.4 | fill-in | pass |
| `function-notation-q03` | the counting numbers | the other three are wrong | pass |

## Tooling

- **Changes since round 2.** Only the pins, the lineage, the workflow anchor, the
  document and small test edits changed.
- **Lineage.** The checker pins the exact parents of all eight branch commits. It
  also requires the fork point and both merged main commits to be ancestors of
  BASE. I confirmed the parents in git.
- **Workflow.** The selector is inserted before the PR 337 selector, and the file
  must equal BASE plus one computed insertion.
- **Compared with the PR 337 checker.** The differences are the pins and names, the
  batched `inventory()`, a path count with allowed areas in place of a path list,
  and no practice test command. The inventory digest still pins every path and byte.
- **Batched `inventory()`.** It matches the shared version in the contract test, and
  it matches my Python inventory.
- **Flags.** `baselineRuntimeBytesChanged: true` is correct because lesson files
  change. All six permissions are false and are enforced.
- **Tests.** The 29 contract tests and the owner package gate (45 resolution checks)
  pass at a synthetic evidence commit, in agreement with `source-checks.json`.
- **Rehearsal** in a scratch clone with clearly marked synthetic reviews:

| Case | Result |
|---|---|
| exact PR event | accepted |
| exact two-parent merge | accepted |
| another PR number | rejected, `PR338_EVENT_PR` |
| squash merge | rejected, `PR338_EVIDENCE_PARENT` |
| later lesson commit | rejected, `PR338_EVIDENCE_TREE` |

- **Document.** I found no false statement in `docs/pr338-lesson-math-gate.md`,
  including the paragraph on the withdrawn admission. I cannot confirm who wrote
  the tooling or how the A11 session was started.

## Findings

Blocking: none.

Correction: in round 2 I said CI does not run `lessonMathRegressions.test.tsx`. That
was wrong. I had searched only for the file name. `scripts/run-component-tests.mjs`
discovers compiled component tests, the CI `validate` job runs it, and I saw all 10
tests run and pass.

Non-blocking:

1. Correct but awkward signs remain, such as "x² − -1x − -1 = 0", "(x − -2)" and
   "2x + -1y".
2. If a checked command fails, this checker stops before saving its output. The
   PR 337 checker saves it first, which makes a CI failure easier to diagnose.

## Limits

- The full `check` command did not complete locally. The repository has paths of
  985 characters, and my scratch folder pushes them past the 1,024-character
  macOS limit (`ENAMETOOLONG`). I ran its contract tests and owner gate
  separately. The complete materialization check was not exercised; it must pass
  in Linux CI.
- I checked figure coordinates by calculation and did not look at rendered pages.
- I did not verify the audit document's browser run, its 487-question and 64-page
  counts, or its CA004 statement.
- In round 2 my type check rewrote the git-ignored `tsconfig.tsbuildinfo` in the
  review worktree. No tracked file changed.

## Not approved

This is not approval to merge, deploy, preview or publish live content, and it is
not a human sign-off. It does not re-sign the stored question digests or the
CA004 records, and it does not cover the evidence commit, the A11 review or any
later change.
