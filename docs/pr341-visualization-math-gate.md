# Exact PR341 visualization math admission

PR341 corrects mathematical errors in the visualization labs. The inherited
PR342 selector admits only its own finite commit sequence, so it rejects every
later pull request. This admission follows the PR338 checker and precedes
the PR342 selector. It is not a generic visualization or content bypass.

## Exact source

- BASE is merged main `1058b72b8a05d4e18bbd86f38a4d121e410ecbde` (the PR342 merge).
- The branch forked from `f2d7c46a5ac30062ee60d0bfb8d03342988fa2b9`. Its commits, newest first:

  `b6c660aa25b081e94e4a06005afdd62bb714d9fb` (SOURCE)
  `575f24182313b6783f27eddac985b5dd5cbba037`
  `f887338fe16843770e26a46e003e80373a89bf1c`
  `09a58a3095fc3b01ddb24cea8d158c4004b146c9`
  `e38507cf6158acce2f218418b7b31b651e89117f`
  `964426e42f3a6daa921fe77ead0d45bad00a89e4` (merges BASE in)
  `c9f8c40c33f2172d12e4152ad1db90336734cf30`
  `adfce5f8b877e3d12e3a978301f672357d4e75f0`
  `62307128549ab96d4a80007ea190f8b94cb3439a`
  `f61f0e176f681e4bac773629623379e6dbd23d34` (merges an earlier main in)
  `aa9bf33ec064dafb1c9814b67ae3719539bdcd64`
  `8b5bb373a593bf23a708d024ba3b1499c691461c`
  `1e6be4b66f5ae9c6a46dd4338512c57873f261fc`
  `df076654aa6b010ec23087e5583d2b8caa168967`
  `a4e255802e39ac5ade78fbc6bad3bc61794ad9a1` (merges an earlier main in)
  `b334dce4a5a66d230aea7311d6913e0e5ea5272c`
  `918d54e3650f5b16d9c543c15aa15c8484cf6e33`

- The SOURCE tree, its 143-file inventory and the exact parents of every
  commit are pinned in the checker. The changed files are visualization code and
  tests under `components/visualizations/`, one badge in
  `data/visualizationLabs.ts` and two records.
- No route, dependency, lock file, workflow or authentication file is part of
  SOURCE. SOURCE does change what students see.
- Ten earlier versions were reviewed and not admitted:
  `a4e255802e39ac5ade78fbc6bad3bc61794ad9a1` (rejected by both reviewers),
  `df076654aa6b010ec23087e5583d2b8caa168967` (rejected by A23),
  `1e6be4b66f5ae9c6a46dd4338512c57873f261fc` (rejected by A11),
  `8b5bb373a593bf23a708d024ba3b1499c691461c` (approved by A11; withdrawn before
  A23 finished, because PR340 merged first),
  `62307128549ab96d4a80007ea190f8b94cb3439a` (approved by A11, rejected by A23),
  `adfce5f8b877e3d12e3a978301f672357d4e75f0` (content findings only, because
  PR343 and then PR342 merged first),
  `e38507cf6158acce2f218418b7b31b651e89117f` (rejected by A23),
  `09a58a3095fc3b01ddb24cea8d158c4004b146c9` (approved by A11, rejected by A23),
  `f887338fe16843770e26a46e003e80373a89bf1c` (approved by A11, rejected by A23) and
  `575f24182313b6783f27eddac985b5dd5cbba037` (rejected by both reviewers).
  The findings were rounded values printed after "=", equations that were false away from the opening state, and lesson
  statements that contradicted their pictures. SOURCE contains the corrections.
  Every review of those versions, approvals included, is superseded and is not
  used as evidence.

## Tooling and evidence

A direct tooling child of SOURCE contains only this document, the checker, its
tests and an exact additive workflow insertion. A direct evidence child adds
seven records: the source inventory, the recorded local checks, the independent
A11 and A23 decisions with their reports, and the admission. The tooling author
does not write the reviews. Each review binds the actual tooling commit, both
inventories, the recorded checks and its own report bytes.

The A11 and A23 reviewers are separate Claude Code subagent sessions started for
this review. They are not human reviewers, and the owner decides whether to
merge.

## What is accepted

The selector accepts only PR341 from this repository, with the fixed main base
and the exact evidence head. The post-merge check accepts only a merge commit
with ordered parents `[BASE, evidence]` and the identical evidence tree. A
squash merge, a rebase merge, a moved base, a later commit, another PR, an extra
file, a changed visualization file, an altered earlier workflow step, a mismatched review,
an unsafe file mode or a hidden worktree change fails closed.

The required check verifies complete materialization before and after running the
contract tests and the native owner package gate. The GitHub `validate` check
remains required and covers type checking, regressions and the production build.

All permission flags remain false. This admission grants no deployment, preview,
live content, whole-pack or historical authority. It does not revalidate any earlier
Promotion evidence. After PR341 merges, the next pull request needs its
own admission, as before.
