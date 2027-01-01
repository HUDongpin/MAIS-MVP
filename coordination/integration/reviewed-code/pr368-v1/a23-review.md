# A23 review of PR368 (security headers and packages)

I am an AI subagent, not a human (identity `claude-code-subagent/a23_pr368`). I did not write this change and did not contact or read the A11 reviewer.

- BASE `fb9ad85f51292fc57228eed1b7a803eff95d025f`
- SOURCE `d161917367b3262b24601d9e1fb9c2f84da9c176`
- TOOLING `bf430078ad313b452c8a4704201f0b22703d1498`

## Decision

Approved for the exact PR368 required check only. This is not approval to deploy, preview or change live content.

## Blocking findings

None.

## Other findings

**Medium: a squash or a moved base is caught only after the merge.** GitHub's protection of `main` has `strict: false`, and the repository allows squash and rebase merges. An already green PR check can stay green if `main` moves, and GitHub would still offer a squash. The push check then fails, but `main` has already changed. `docs/pr368-reviewed-code-gate.md` ("What is accepted") says these cases fail closed without saying when. The PR358 gate has the same limit. Just before merging, confirm that `main` is still BASE and that the PR head is the evidence commit, then use a merge commit.

**Low: the gate document's list of remaining advisories is incomplete.** Its "Effects and known limits" names only `image-size` and Next.js. `npm audit` on this lockfile also lists `ajv`, `baseline-browser-mapping`, `browserslist`, `fast-uri`, `fflate`, `katex`, `postcss-selector-parser` and `semver` (11 entries in total: 4 high, 6 moderate, 1 low). PR368 did not introduce them: it changes only three lockfile entries. The PR description gives the totals. `cross-spawn`, `ws` and `source-map-js` are no longer listed.

**Low: no release check would notice the new headers missing.** `scripts/prod-certification.mjs:478` checks only HSTS and `X-Content-Type-Options`. After release, check `Referrer-Policy` and `X-Frame-Options` on `/login` by hand, as the gate document asks.

**Low: outside framing will stop.** A school or partner page that frames MAIS will stop working on release. I found no iframe in `app`, `components`, `lib` or `public`, but the repository cannot show what other sites do. The gate document says this.

**Inherited limits, stated honestly in the document.** The workflow and checker run from the PR head, and reviewer identities are plain text. The final head must be inspected before merging.

## What I checked

**Gate**
- Apart from names, pins and wording, the checker differs from PR358 in its source test list: two test files (11 tests), run without `tsx`, replace the storage tests. I found no removed or weakened rule.
- The workflow change adds the PR368 selector branch, one accepted mode and two steps. The earlier selectors and steps are unchanged. The shared helper modules are unchanged from BASE.
- All six permission flags are false.
- The contract tests reject a wrong PR, base, repository or head, a squash, reversed or altered merge, an extra file and a later commit.

**Scope**
- BASE to SOURCE is three single-parent commits in a direct line, changing the five files the document names. SOURCE to TOOLING is one commit changing the four named files.
- On GitHub at review time, `main` equalled BASE and the PR head equalled SOURCE.
- The three new lockfile versions and integrity values match the npm registry, and they satisfy the ranges that depend on them.

**Release effect**
- `scripts/prepare-vercel-staging.mjs` includes `vercel.json` and `package-lock.json` in the release. I found no release or smoke script that depends on the exact `vercel.json` content or that the new headers would break.
- `app/practice/page.tsx:545` reads the referrer only for pages of the same site. The new policy still sends the full address there.
- `next.config.ts` keeps `ws` external, so the live voice route will use 8.23.4.
- Rollback points the site back to the previous deployment, which carries its own headers and packages. There is no migration, so I see nothing in this change that makes rollback unsafe.

## Digests I recomputed

With my own script, which does not import the gate:

- SOURCE tree `7914c1ba69580c25351e19cc9129f047736defd0` (from git): matches
- Source inventory `1eb61f85c5744aefea2ddab5ed1498ebba1c990386c042089a0df809d570a718`: matches; the recorded inventory file has the same content
- Tooling inventory `a711ccbb6c57ad7816d16aaeaf561080fac774f29484f1645f4bace79a0d2b32`: matches
- `source-checks.json` SHA-256 `89a16d37babd9977427a9f7751f127d68ebf11da14d8d9c57a2366a27f821160`: computed from the file; the admission that will bind it does not exist yet

TOOLING tree, from git: `0fc812d5416ab38a0dc4fdafc146499823351107`.

## What I ran

- `scripts/promotion-reviewed-code-pr368.test.mjs`: 27 of 27 passed
- `scripts/release-build-gate.test.mjs` and `scripts/vercel-region-config.test.mjs`: 11 of 11 passed
- `scripts/release-package-gate.mjs --json`: valid, no errors. I did not read its resolution count separately.
- A small local check of the installed packages: a 200 KB `ws` echo, a `cross-spawn` process and a `source-map-js` map all worked
- `npm audit` on the lockfile, with the result above
- GitHub checks on SOURCE: `validate` and the other completed checks passed or were skipped. `promotion-shadow-gate` failed, which is expected before the admission exists.

## What I did not check

- A full build, type check or the release governance suite. I relied on GitHub's `validate` result for SOURCE.
- The live site, any preview, or the headers on a real Vercel response.
- The real AI voice service with the new `ws`.
- The package source code or changelogs.
- The final evidence commit, which does not exist yet, or GitHub's checks on TOOLING.
