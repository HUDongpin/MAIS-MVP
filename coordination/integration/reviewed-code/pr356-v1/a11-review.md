# A11 review of the exact PR356 California practice notes admission

I am an AI subagent (`claude-code-subagent/a11_pr356`), not a human. This review
grants no merge, deployment or live authority.

**Result: approved-for-exact-pr356-required-check.** I found no Critical or
Important problem. There are three Minor findings.

## Versions and digests

- BASE `74b05aa8228bb2b434107ad8f93b0f465904e5e4`. Live `main` still pointed to it
  at my early check and at my last check before writing this report.
- NOTES `2255f7b8dd37c32fc675c4ab06ecefc96322fd25`, the pull request's GitHub head.
- SOURCE `cbc28a688e2fb19f98805d5bd7d88890727038b3`, tree
  `42d13e76b105ae3e7dd832f76fe1a35887386a04`, parents NOTES then BASE.
- TOOLING `de20bdea25696c2798c066198e54aa89fb6a9683`, tree
  `ac62f060b105299ec14b0aa3906c22eaff315e9f`, only parent SOURCE.
- Source inventory digest
  `4849daa9ecafe8f8f617d527776f946f1fb796910edc0bef180a836caafdc08a`.
- Tooling inventory digest
  `f676800d4ede80f9602d52cf37bc167ae212c2e0db436de4636a428e385b46ae`.
- SHA-256 of the raw `source-checks.json`
  `0746039a2d624ea5a7952c9fe0156af6ee61f6245a54ac6b2d9a4bc9ab00633a`.

I computed both inventories with my own script, which does not import the checker.
They match the pinned and recorded values.

## Findings

Critical: none. Important: none.

Minor:

1. `scripts/promotion-reviewed-code-pr356.test.mjs`: no contract test covers an
   empty later commit (same tree) on the pull request. When I removed
   `head === evidenceCommit` from the checker (the last condition of
   `PR356_EVENT_PR`), all 28 tests still passed. The checker itself is correct: my
   own trial of such a commit was rejected with `PR356_EVENT_PR`. PR354's tests
   have the same gap.
2. `20261231_Claude Suggestions_California Practice as Games.md`, section 5: it says
   Dolphin Leap is "Being added to MAIS", but PR348 has merged. The gate document
   and the pull request description both disclose this.
3. The same notes file, section 3: "about 98 sentence patterns" depends on the
   counting rule. I get 98 when a minus sign counts as part of the number, 114 when
   it does not, and 82 when sign differences are merged. The notes say the real
   number is "a little lower", so this does not mislead.

## What I checked

**Commit graph.** Parents, trees and file lists are as pinned. BASE to SOURCE adds
one file, mode 100644. The merge has no manual changes, and the notes are identical
in NOTES and SOURCE. `5137434f4` is the head PR348 merged and is an ancestor of BASE.
SOURCE to TOOLING changes exactly the four listed files.

**Comparison with PR354.** After normalizing names and numbers, the checker differs
only in pinned values, comments, the test count and the removed CI workflow test
run. The other rules are the same. The workflow edit adds one selector
branch, one allowed mode and two steps. It parses as YAML.

**The dropped CI workflow test run.** PR354 needed it because it changed `ci.yml`;
PR356 does not. I ran the same three files at TOOLING: 35 of 35 passed. CI also runs
`github-candidate-checks.test.mjs` itself. I see no lost protection for this change.

**Attempts to break it.** I used synthetic repositories built by the test fixture.
The valid pull request and the valid two-parent merge were accepted. These were all
rejected:

- another pull request number, mismatched numbers, or a number given as text
- notes edited, deleted or made executable, in a merge or a later commit
- notes edited in the evidence commit
- an extra file, including names with spaces, in tooling, evidence, a merge or a
  later commit
- a squash merge, a three-parent merge, a direct push of the evidence commit, a
  wrong previous main, and evidence moved onto another parent

I also removed four checker rules one at a time. The tests caught three; the fourth
is Minor finding 1.

**File name with spaces.** The checker reads paths separated by NUL characters and
passes them as separate arguments. The real notes file passed the materialization
check in a small repository, and both a visible and a hidden edit were rejected.
The repository already tracks 18 paths containing spaces.

**Workflow selection.** I ran the workflow's own selection script against a
synthetic admission. It chose `reviewed-code-pr356`.

**Recorded checks.** They match my runs at TOOLING: 28 of 28 contract tests passed,
and the package gate was valid with no errors and 45 resolution checks.

**GitHub runs on NOTES.** Run 52962111566 is the `CI` workflow. It succeeded and
does not contain `promotion-shadow-gate`. That check failed in a separate run,
52962111595, with `PR348_EVIDENCE_TREE`. The branch then held PR348's admission but
no PR356 one, so the PR348 checker ran and refused the added file. This confirms
that no PR356 entry was present, but the review request named the wrong run.

**Gate document.** `docs/pr356-reviewed-code-gate.md` is accurate where I checked it.

**Notes file.** I read all of it. My recount matched these figures: 64 topics, 2,310
questions, all four grade bands, 310 repeats, 269 of 612 answers without a digit, 43
Grade 9 chapter 3 questions tagged F-LE, and three Kindergarten topics with three
questions each. The section 5 totals add up. I found the sample questions I searched
for in the bank. The 80% unlock rule and PR342's two redone admissions are also real.
I found no credentials, personal contact details or hidden characters.

## Not checked

- The full `check` command on a complete checkout. An old 985-character path is too
  long for my folder on this Mac. GitHub must prove this step.
- GitHub runs of SOURCE or TOOLING, which are not pushed.
- The final evidence commit and admission record, which do not exist yet.
- The research papers, the private prototypes, the count of 65 play-lab games with
  18 hands-on, the claim that every topic has a lab, and the topic-to-game matching.
- Type checking, the production build and the full regression suite.

Any merge to `main` before PR356 voids this approval.
