#!/usr/bin/env node
// Exact non-live admission of the PR341 visualization lab math corrections. Historical Promotion
// checkers and evidence are preserved; this contract cannot admit another PR,
// a later descendant, or any change beyond the pinned source.
import { execFileSync, spawnSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { parsePromotionWorkflowJsonBytes as parse } from "./promotion-workflow-json-guard.mjs";
import { stable, hash, inventory as sharedInventory, assertMaterializedTree, digest } from "./promotion-reviewed-code-pr295-e2.mjs";
export { stable, hash, sharedInventory, assertMaterializedTree, digest };
export const BASE = "1058b72b8a05d4e18bbd86f38a4d121e410ecbde";
export const SOURCE = "b6c660aa25b081e94e4a06005afdd62bb714d9fb";
// The branch forked from this earlier main commit and later merged main in, ending with BASE.
export const FORK = "f2d7c46a5ac30062ee60d0bfb8d03342988fa2b9";
// Every commit on the branch from SOURCE back to FORK, newest first, with its exact parents.
export const SOURCE_LINEAGE = Object.freeze([
  Object.freeze([SOURCE, Object.freeze(["575f24182313b6783f27eddac985b5dd5cbba037"])]),
  Object.freeze(["575f24182313b6783f27eddac985b5dd5cbba037", Object.freeze(["f887338fe16843770e26a46e003e80373a89bf1c"])]),
  Object.freeze(["f887338fe16843770e26a46e003e80373a89bf1c", Object.freeze(["09a58a3095fc3b01ddb24cea8d158c4004b146c9"])]),
  Object.freeze(["09a58a3095fc3b01ddb24cea8d158c4004b146c9", Object.freeze(["e38507cf6158acce2f218418b7b31b651e89117f"])]),
  Object.freeze(["e38507cf6158acce2f218418b7b31b651e89117f", Object.freeze(["964426e42f3a6daa921fe77ead0d45bad00a89e4"])]),
  Object.freeze(["964426e42f3a6daa921fe77ead0d45bad00a89e4", Object.freeze(["c9f8c40c33f2172d12e4152ad1db90336734cf30", BASE])]),
  Object.freeze(["c9f8c40c33f2172d12e4152ad1db90336734cf30", Object.freeze(["adfce5f8b877e3d12e3a978301f672357d4e75f0"])]),
  Object.freeze(["adfce5f8b877e3d12e3a978301f672357d4e75f0", Object.freeze(["62307128549ab96d4a80007ea190f8b94cb3439a"])]),
  Object.freeze(["62307128549ab96d4a80007ea190f8b94cb3439a", Object.freeze(["f61f0e176f681e4bac773629623379e6dbd23d34"])]),
  Object.freeze(["f61f0e176f681e4bac773629623379e6dbd23d34", Object.freeze(["aa9bf33ec064dafb1c9814b67ae3719539bdcd64", "42255b3efa42a48a25066f3991ffc4cc71c0c7cc"])]),
  Object.freeze(["aa9bf33ec064dafb1c9814b67ae3719539bdcd64", Object.freeze(["8b5bb373a593bf23a708d024ba3b1499c691461c"])]),
  Object.freeze(["8b5bb373a593bf23a708d024ba3b1499c691461c", Object.freeze(["1e6be4b66f5ae9c6a46dd4338512c57873f261fc"])]),
  Object.freeze(["1e6be4b66f5ae9c6a46dd4338512c57873f261fc", Object.freeze(["df076654aa6b010ec23087e5583d2b8caa168967"])]),
  Object.freeze(["df076654aa6b010ec23087e5583d2b8caa168967", Object.freeze(["a4e255802e39ac5ade78fbc6bad3bc61794ad9a1"])]),
  Object.freeze(["a4e255802e39ac5ade78fbc6bad3bc61794ad9a1", Object.freeze(["b334dce4a5a66d230aea7311d6913e0e5ea5272c", "7f561fec10ec5e540872a50f30dea3493f1b08e7"])]),
  Object.freeze(["b334dce4a5a66d230aea7311d6913e0e5ea5272c", Object.freeze(["918d54e3650f5b16d9c543c15aa15c8484cf6e33"])]),
  Object.freeze(["918d54e3650f5b16d9c543c15aa15c8484cf6e33", Object.freeze([FORK])])
]);
export const SOURCE_TREE = "67237b463bd6be7630330015d0fd0b71efcf42d5";
export const SOURCE_INVENTORY = "3515c8c663c2a3dacd6f37159d047a2d52b68f8c81d31bf677d17b2d8902ad43";
export const SOURCE_PATH_COUNT = 143;
// The inventory digest pins every path and byte. These prefixes state the allowed area in words a reader can check.
export const SOURCE_AREAS = Object.freeze([
  "components/visualizations/",
  "coordination/content-qa/2026-12-26-visualization-lab-math-audit.md",
  "coordination/session-logs/2026-12-26-A06-viz-lab-math-fixes.md",
  "data/visualizationLabs.ts"
]);
export const DIRECTORY = "coordination/integration/reviewed-code/pr341-v1";
export const ADMISSION = DIRECTORY + "/admission.json";
export const CODE_PATHS = Object.freeze([
  ".github/workflows/promotion-shadow.yml", "docs/pr341-visualization-math-gate.md",
  "scripts/promotion-reviewed-code-pr341.mjs", "scripts/promotion-reviewed-code-pr341.test.mjs"
].sort());
export const EVIDENCE_PATHS = Object.freeze([
  ADMISSION, DIRECTORY + "/source-inventory.json", DIRECTORY + "/source-checks.json",
  ...["a11", "a23"].flatMap(role => [DIRECTORY + "/" + role + "-review.json", DIRECTORY + "/" + role + "-review.md"])
].sort());
export const IDENTITIES = Object.freeze({ A11: "claude-code-subagent/a11_pr341", A23: "claude-code-subagent/a23_pr341" });
export const PERMISSIONS = Object.freeze({
  liveAllowed: false, contentApproval: false, previewAllowed: false,
  deployAllowed: false, wholePackAccepted: false, historicalAuthorityTransferred: false
});
export const TEST_COUNT = 29;
export const OWNER_RESOLUTION_CHECKS = 45;
const GIT_ENV = Object.freeze({ PATH: "/usr/bin:/bin", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", GIT_GRAFT_FILE: "/dev/null", LC_ALL: "C" });
const SHA = /^[a-f0-9]{40}$/u, HASH = /^[a-f0-9]{64}$/u, REPOSITORY = "HUDongpin/MAIS-MVP";
function fail(code) { const error = new Error(code); error.code = code; throw error; }
function need(ok, code) { if (!ok) fail(code); }
function same(a, b, code) { need(stable(a) === stable(b), code); }
function keys(value, names, code = "PR341_SCHEMA") {
  need(value && typeof value === "object" && !Array.isArray(value), code);
  same(Object.keys(value).sort(), [...names].sort(), code);
}
function gitDirectory(root) {
  const file = path.join(root, ".git"), stat = lstatSync(file);
  need(!stat.isSymbolicLink(), "PR341_GIT_DIRECTORY");
  if (stat.isDirectory()) return realpathSync(file);
  need(stat.isFile(), "PR341_GIT_DIRECTORY");
  const match = readFileSync(file, "utf8").match(/^gitdir: ([^\r\n\0]+)\n?$/u);
  need(match, "PR341_GIT_DIRECTORY"); return realpathSync(path.resolve(root, match[1]));
}
function git(root, ...args) {
  return execFileSync("/usr/bin/git", ["--no-replace-objects", "--literal-pathspecs", "--no-optional-locks",
    "--git-dir=" + gitDirectory(root), "--work-tree=" + root, "-c", "core.worktree=" + root, "-c", "core.fsmonitor=false", ...args],
  { cwd: root, env: GIT_ENV, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 128 * 1024 * 1024, timeout: 30000 });
}
const line = (root, ...args) => git(root, ...args).toString("utf8").trim();
const changed = (root, a, b) => git(root, "diff", "--name-only", "--no-renames", "-z", a, b).toString("utf8").split("\0").filter(Boolean).sort();
const parents = (root, ref) => line(root, "show", "-s", "--format=%P", ref).split(" ");
const tree = (root, ref) => line(root, "rev-parse", ref + "^{tree}");
/**
 * The same records as the shared inventory(), read through one git process.
 * The shared version starts several processes per file, which for this many files
 * would not finish inside the contract test time limit. A test compares the two.
 */
export function inventory(root, a, b) {
  const fields = git(root, "diff", "--raw", "--no-renames", "--no-abbrev", "-z", a, b).toString("utf8").split("\0").slice(0, -1);
  need(fields.length % 2 === 0, "PR341_INVENTORY");
  const rows = [];
  for (let index = 0; index < fields.length; index += 2) {
    const match = fields[index].match(/^:(\d{6}) (\d{6}) ([a-f0-9]{40}) ([a-f0-9]{40}) [AMD]$/u);
    need(match && fields[index + 1], "PR341_INVENTORY");
    const side = (mode, objectId) => {
      if (mode === "000000") return null;
      need(mode === "100644" || mode === "100755", "PR341_INVENTORY");
      return { mode, objectId };
    };
    rows.push({ path: fields[index + 1], before: side(match[1], match[3]), after: side(match[2], match[4]) });
  }
  const sides = rows.flatMap(row => [row.before, row.after]).filter(Boolean);
  if (sides.length === 0) return [];
  const output = execFileSync("/usr/bin/git", ["--no-replace-objects", "--git-dir=" + gitDirectory(root), "cat-file", "--batch"],
    { cwd: root, env: GIT_ENV, input: sides.map(side => side.objectId + "\n").join(""), stdio: ["pipe", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024, timeout: 60000 });
  let cursor = 0;
  for (const side of sides) {
    const end = output.indexOf(10, cursor), header = output.subarray(cursor, end).toString("utf8").match(/^([a-f0-9]{40}) blob (\d+)$/u);
    need(end > cursor && header && header[1] === side.objectId, "PR341_INVENTORY");
    const size = Number(header[2]), bytes = output.subarray(end + 1, end + 1 + size);
    need(bytes.length === size && output[end + 1 + size] === 10, "PR341_INVENTORY");
    side.rawSha256 = hash(bytes);
    cursor = end + size + 2;
  }
  need(cursor === output.length, "PR341_INVENTORY");
  return rows.sort((x, y) => (x.path < y.path ? -1 : x.path > y.path ? 1 : 0));
}
function regular(root, file) {
  const absolute = path.join(root, file), stat = lstatSync(absolute);
  need(stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1 && stat.size < 16 * 1024 * 1024 && realpathSync(absolute) === absolute, "PR341_FILE");
  return readFileSync(absolute);
}
function blob(root, ref, file) {
  const rows = git(root, "ls-tree", "-z", ref, "--", file).toString("utf8").split("\0").filter(Boolean);
  need(rows.length === 1 && rows[0].startsWith("100644 blob ") && rows[0].endsWith("\t" + file), "PR341_BLOB");
  return git(root, "show", ref + ":" + file);
}
function tracked(root, ref, file) {
  const bytes = blob(root, ref, file);
  need(regular(root, file).equals(bytes), "PR341_WORKTREE_DRIFT");
  return { bytes, value: parse(bytes) };
}
function history(root) {
  need(line(root, "rev-parse", "--is-shallow-repository") === "false", "PR341_SHALLOW");
  need(line(root, "for-each-ref", "--format=%(refname)", "refs/replace/") === "", "PR341_REPLACE");
  const common = line(root, "rev-parse", "--path-format=absolute", "--git-common-dir");
  for (const directory of new Set([gitDirectory(root), common])) {
    try { lstatSync(path.join(directory, "info/grafts")); fail("PR341_GRAFT"); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
  }
}

export function expectedWorkflow(before) {
  const anchor = "          if [[ -e coordination/integration/reviewed-code/pr342-v3/admission.json";
  const selector = [
    "          if [[ -e " + ADMISSION + " || -L " + ADMISSION + " ]]; then",
    "            mode=$(env -u NODE_OPTIONS -u NODE_PATH node scripts/promotion-reviewed-code-pr341.mjs select \\",
    '              --repo "$GITHUB_WORKSPACE" --event-name "$GITHUB_EVENT_NAME" --event-path "$GITHUB_EVENT_PATH")',
    "          elif [[ -e coordination/integration/reviewed-code/pr342-v3/admission.json"
  ].join("\n");
  const modeAnchor = '          if [[ "$mode" != "reviewed-code-pr342"';
  const stepAnchor = "      - name: Verify exact PR342 California K-3 play labs admission\n";
  const steps = [
    "      - name: Verify exact PR341 visualization math admission",
    "        if: \u0024{{ steps.contract.outputs.mode == 'reviewed-code-pr341' }}",
    "        timeout-minutes: 15",
    "        run: |",
    "          set -euo pipefail",
    "          umask 077",
    '          artifacts="$RUNNER_TEMP/promotion-reviewed-code-pr341"',
    '          test ! -e "$artifacts" && test ! -L "$artifacts"',
    '          install -d -m 0700 "$artifacts"',
    "          env -u NODE_OPTIONS -u NODE_PATH node scripts/promotion-reviewed-code-pr341.mjs check \\",
    '            --repo "$GITHUB_WORKSPACE" --event-name "$GITHUB_EVENT_NAME" --event-path "$GITHUB_EVENT_PATH" \\',
    '            --artifact-root "$artifacts"',
    "",
    "      - name: Upload exact PR341 visualization math admission proof",
    "        if: \u0024{{ always() && steps.contract.outputs.mode == 'reviewed-code-pr341' }}",
    "        uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02",
    "        with:",
    "          name: promotion-reviewed-code-pr341",
    "          path: \u0024{{ runner.temp }}/promotion-reviewed-code-pr341",
    "          if-no-files-found: warn",
    "          retention-days: 14",
    ""
  ].join("\n") + "\n";
  for (const token of [anchor, modeAnchor, stepAnchor]) need(before.split(token).length === 2, "PR341_WORKFLOW");
  return before.replace(anchor, selector)
    .replace(modeAnchor, '          if [[ "$mode" != "reviewed-code-pr341" && "$mode" != "reviewed-code-pr342"')
    .replace(stepAnchor, steps + stepAnchor);
}

export function preflight({ repoRoot, eventName, eventPath }) {
  const root = realpathSync(repoRoot);
  need(root === repoRoot, "PR341_ROOT"); history(root);
  need(git(root, "status", "--porcelain=v1", "--untracked-files=all").length === 0, "PR341_DIRTY");
  const head = line(root, "rev-parse", "HEAD");
  const record = tracked(root, head, ADMISSION), a = record.value;
  keys(a, ["schemaVersion", "pullRequest", "baseCommit", "sourceCommit", "sourceTree", "sourceInventoryDigest",
    "toolingCommit", "toolingTree", "toolingInventoryDigest", "checksRawSha256", "reviews", "permissions"]);
  need(a.schemaVersion === "pr341-visualization-math-admission.v1" && a.pullRequest === 341 && a.baseCommit === BASE &&
    a.sourceCommit === SOURCE && a.sourceTree === SOURCE_TREE && a.sourceInventoryDigest === SOURCE_INVENTORY, "PR341_SCOPE");
  same(a.permissions, PERMISSIONS, "PR341_PERMISSION");
  for (const [commit, expected] of SOURCE_LINEAGE) same(parents(root, commit), [...expected], "PR341_SOURCE_PARENTS");
  // Every first parent stays on the branch; every second parent is an earlier or current main commit.
  for (const commit of [FORK, ...SOURCE_LINEAGE.flatMap(([, expected]) => expected.slice(1))]) {
    need(line(root, "merge-base", commit, BASE) === commit, "PR341_SOURCE_PARENTS");
  }
  need(tree(root, SOURCE) === SOURCE_TREE && digest(inventory(root, BASE, SOURCE)) === SOURCE_INVENTORY, "PR341_SOURCE_BYTES");
  const sourcePaths = changed(root, BASE, SOURCE);
  need(sourcePaths.length === SOURCE_PATH_COUNT && sourcePaths.every(file => SOURCE_AREAS.some(area => file.startsWith(area))), "PR341_SOURCE_PATHS");
  need(SHA.test(a.toolingCommit) && HASH.test(a.toolingInventoryDigest) && HASH.test(a.checksRawSha256), "PR341_TOOLING");
  same(parents(root, a.toolingCommit), [SOURCE], "PR341_TOOLING_PARENT");
  same(changed(root, SOURCE, a.toolingCommit), CODE_PATHS, "PR341_TOOLING_PATHS");
  need(tree(root, a.toolingCommit) === a.toolingTree && digest(inventory(root, SOURCE, a.toolingCommit)) === a.toolingInventoryDigest, "PR341_TOOLING_BYTES");
  for (const file of CODE_PATHS) need(regular(root, file).equals(blob(root, a.toolingCommit, file)), "PR341_TOOLING_DRIFT");
  const workflow = ".github/workflows/promotion-shadow.yml";
  need(blob(root, a.toolingCommit, workflow).toString("utf8") === expectedWorkflow(blob(root, BASE, workflow).toString("utf8")), "PR341_WORKFLOW");
  const additions = line(root, "log", head, "--format=%H", "--diff-filter=A", "--", ADMISSION).split("\n");
  need(additions.length === 1 && SHA.test(additions[0]), "PR341_EVIDENCE_HISTORY");
  const evidenceCommit = additions[0];
  same(parents(root, evidenceCommit), [a.toolingCommit], "PR341_EVIDENCE_PARENT");
  same(changed(root, a.toolingCommit, evidenceCommit), EVIDENCE_PATHS, "PR341_EVIDENCE_PATHS");
  for (const file of EVIDENCE_PATHS) {
    need(git(root, "ls-tree", "-z", a.toolingCommit, "--", file).length === 0, "PR341_EVIDENCE_REUSE");
    need(regular(root, file).equals(blob(root, evidenceCommit, file)), "PR341_EVIDENCE_DRIFT");
  }
  need(tree(root, head) === tree(root, evidenceCommit), "PR341_EVIDENCE_TREE");
  const event = parse(readFileSync(eventPath));
  need(event.repository?.full_name === REPOSITORY, "PR341_EVENT_REPOSITORY");
  if (eventName === "pull_request") {
    const pr = event.pull_request;
    need(event.number === 341 && pr?.number === 341 && pr.base?.ref === "main" && pr.base.sha === BASE &&
      pr.base.repo?.full_name === REPOSITORY && pr.head?.repo?.full_name === REPOSITORY &&
      pr.head.sha === head && head === evidenceCommit, "PR341_EVENT_PR");
  } else {
    need(eventName === "push" && event.ref === "refs/heads/main" && event.before === BASE && event.after === head, "PR341_EVENT_PUSH");
    same(parents(root, head), [BASE, evidenceCommit], "PR341_EVENT_MERGE");
  }
  same(tracked(root, head, DIRECTORY + "/source-inventory.json").value, inventory(root, BASE, SOURCE), "PR341_SOURCE_INVENTORY");
  const checks = tracked(root, head, DIRECTORY + "/source-checks.json");
  need(hash(checks.bytes) === a.checksRawSha256, "PR341_CHECKS");
  keys(checks.value, ["schemaVersion", "sourceCommit", "toolingCommit", "toolingInventoryDigest", "result", "contractTests", "ownerPackageGate"], "PR341_CHECKS");
  need(checks.value.schemaVersion === "pr341-source-checks.v1" && checks.value.sourceCommit === SOURCE &&
    checks.value.toolingCommit === a.toolingCommit && checks.value.toolingInventoryDigest === a.toolingInventoryDigest &&
    checks.value.result === "pass", "PR341_CHECKS");
  same(checks.value.contractTests, { tests: TEST_COUNT, pass: TEST_COUNT, fail: 0 }, "PR341_CHECKS");
  same(checks.value.ownerPackageGate, { valid: true, resolutionChecks: OWNER_RESOLUTION_CHECKS }, "PR341_CHECKS");
  keys(a.reviews, ["A11", "A23"], "PR341_REVIEW");
  for (const role of ["A11", "A23"]) {
    const binding = a.reviews[role]; keys(binding, ["decisionRawSha256", "reportRawSha256"], "PR341_REVIEW");
    const prefix = DIRECTORY + "/" + role.toLowerCase(), review = tracked(root, head, prefix + "-review.json");
    const r = review.value, report = blob(root, head, prefix + "-review.md");
    keys(r, ["schemaVersion", "role", "reviewerIdentity", "reviewedAt", "reviewedSource", "reviewedTooling",
      "toolingInventoryDigest", "sourceInventoryDigest", "checksRawSha256", "result", "report", "liveAllowed"], "PR341_REVIEW");
    keys(r.report, ["path", "rawSha256"], "PR341_REVIEW");
    need(hash(review.bytes) === binding.decisionRawSha256 && hash(report) === binding.reportRawSha256 &&
      r.schemaVersion === "pr341-review.v1" && r.role === role && r.reviewerIdentity === IDENTITIES[role] &&
      r.reviewedSource === SOURCE && r.reviewedTooling === a.toolingCommit && r.toolingInventoryDigest === a.toolingInventoryDigest &&
      r.sourceInventoryDigest === SOURCE_INVENTORY && r.checksRawSha256 === a.checksRawSha256 &&
      r.result === "approved-for-exact-visualization-math-required-check" && r.liveAllowed === false &&
      r.report.path === prefix + "-review.md" && r.report.rawSha256 === hash(report), "PR341_REVIEW");
    const date = Date.parse(r.reviewedAt);
    need(Number.isFinite(date) && new Date(date).toISOString() === r.reviewedAt && date <= Date.now(), "PR341_REVIEW_TIME");
  }
  return { root, head, evidenceCommit, admission: a, event: {
    name: eventName, pullRequest: eventName === "pull_request" ? 341 : null,
    baseCommit: BASE, headCommit: head
  } };
}

export function verifyTestReport(bytes, count) {
  const lines = new TextDecoder("utf-8", { fatal: true }).decode(bytes).split("\n")
    .filter(line => !/^#(?! Subtest:| (?:TAP|ok|not ok|1\.\.|tests|suites|pass|fail|cancelled|skipped|todo|duration_ms)\b)/u.test(line));
  need(Number.isSafeInteger(count) && count > 0 && lines[0] === "TAP version 13", "PR341_TEST_REPORT");
  let cursor = 1;
  for (let number = 1; number <= count; number++) {
    const start = lines[cursor++]?.match(/^# Subtest: (.+)$/u);
    need(start && lines[cursor++] === "ok " + number + " - " + start[1] && !/#\s*(?:SKIP|TODO)/iu.test(start[1]), "PR341_TEST_REPORT");
    need(lines[cursor++] === "  ---", "PR341_TEST_REPORT");
    const diagnostic = [];
    while (cursor < lines.length && lines[cursor] !== "  ...") diagnostic.push(lines[cursor++]);
    need(diagnostic.length === 2 && diagnostic.filter(v => /^  duration_ms: [0-9]+(?:\.[0-9]+)?$/u.test(v)).length === 1 &&
      diagnostic.includes("  type: 'test'") && lines[cursor++] === "  ...", "PR341_TEST_REPORT");
  }
  need(lines[cursor++] === "1.." + count, "PR341_TEST_REPORT");
  const summary = lines.slice(cursor).filter(Boolean);
  need(summary.length === 8, "PR341_TEST_REPORT");
  for (const [key, value] of Object.entries({ tests: count, suites: 0, pass: count, fail: 0, cancelled: 0, skipped: 0, todo: 0 })) {
    need(summary.filter(v => v === "# " + key + " " + value).length === 1, "PR341_TEST_REPORT");
  }
  need(summary.filter(v => /^# duration_ms [0-9]+(?:\.[0-9]+)?$/u.test(v)).length === 1, "PR341_TEST_REPORT");
  return { tests: count, pass: count, fail: 0 };
}
export function commandEnvironment() {
  return { ...GIT_ENV, PATH: process.env.PATH ?? GIT_ENV.PATH, HOME: process.env.HOME ?? tmpdir(), TMPDIR: tmpdir() };
}
function artifactRoot(value) {
  const root = realpathSync(value), temporary = realpathSync(process.env.RUNNER_TEMP ?? tmpdir()), stat = lstatSync(value);
  need(root === value && root.startsWith(temporary + path.sep) && stat.isDirectory() && !stat.isSymbolicLink() && (stat.mode & 0o777) === 0o700, "PR341_ARTIFACT_ROOT");
  return root;
}
export function check(options) {
  const context = preflight(options), artifacts = artifactRoot(options.artifactRoot);
  assertMaterializedTree(context.root, context.head);
  const commands = [
    ["contract-tests", ["--test", "--test-reporter=tap", "scripts/promotion-reviewed-code-pr341.test.mjs"], TEST_COUNT],
    ["owner-package", ["scripts/release-package-gate.mjs", "--json"], null]
  ];
  const records = [];
  for (const [name, args, count] of commands) {
    const result = spawnSync(process.execPath, args, { cwd: context.root, env: commandEnvironment(), timeout: 300000, maxBuffer: 16 * 1024 * 1024 });
    need(result.status === 0 && !result.error && !result.signal, "PR341_COMMAND_FAILED");
    const stdout = Buffer.from(result.stdout ?? []), stderr = Buffer.from(result.stderr ?? []);
    let resultSummary;
    if (count !== null) resultSummary = verifyTestReport(stdout, count);
    else {
      const pkg = parse(stdout);
      need(pkg.valid === true && Array.isArray(pkg.errors) && pkg.errors.length === 0 &&
        pkg.ownerPathspecs?.valid === true && pkg.ownerPathspecs.resolutionCheckCount === OWNER_RESOLUTION_CHECKS, "PR341_OWNER_GATE");
      resultSummary = { valid: true, resolutionChecks: OWNER_RESOLUTION_CHECKS };
    }
    writeFileSync(path.join(artifacts, name + ".stdout"), stdout, { flag: "wx", mode: 0o600 });
    writeFileSync(path.join(artifacts, name + ".stderr"), stderr, { flag: "wx", mode: 0o600 });
    records.push({ name, args, exitCode: 0, stdoutSha256: hash(stdout), stderrSha256: hash(stderr), result: resultSummary });
  }
  assertMaterializedTree(context.root, context.head);
  const after = preflight(options);
  need(after.head === context.head && after.evidenceCommit === context.evidenceCommit, "PR341_SOURCE_MOVED");
  const decision = {
    schemaVersion: "pr341-visualization-math-decision.v1", result: "pass",
    scope: "exact-pr341-visualization-lab-math-corrections-only",
    event: context.event, sourceCommit: SOURCE, sourceTree: SOURCE_TREE,
    sourceInventoryDigest: SOURCE_INVENTORY, toolingCommit: context.admission.toolingCommit,
    evidenceCommit: context.evidenceCommit, reviewBindings: context.admission.reviews,
    preservedBaseline: BASE, baselineRuntimeBytesChanged: true,
    historicalPromotionRevalidated: false, commands: records, permissions: PERMISSIONS
  };
  decision.decisionDigest = digest(decision);
  writeFileSync(path.join(artifacts, "decision.json"), stable(decision) + "\n", { flag: "wx", mode: 0o600 });
  return decision;
}
function main() {
  const [operation, ...args] = process.argv.slice(2);
  need(["select", "check"].includes(operation), "PR341_USAGE");
  const names = { repo: "repoRoot", "event-name": "eventName", "event-path": "eventPath", "artifact-root": "artifactRoot" }, options = {};
  need(args.length % 2 === 0, "PR341_USAGE");
  for (let index = 0; index < args.length; index += 2) {
    const name = names[args[index].replace(/^--/u, "")];
    need(args[index].startsWith("--") && name && options[name] === undefined && args[index + 1], "PR341_USAGE");
    options[name] = args[index + 1];
  }
  for (const name of ["repoRoot", "eventName", "eventPath"]) need(options[name], "PR341_USAGE");
  if (operation === "select") { preflight(options); process.stdout.write("reviewed-code-pr341\n"); }
  else { need(options.artifactRoot, "PR341_USAGE"); process.stdout.write(stable(check(options)) + "\n"); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); }
  catch (error) { process.stderr.write(stable({ result: "blocked", code: error.code ?? "PR341_FAILED", liveAllowed: false }) + "\n"); process.exitCode = 2; }
}
