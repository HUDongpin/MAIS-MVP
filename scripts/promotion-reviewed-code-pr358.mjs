#!/usr/bin/env node
// Exact non-live admission of the PR358 placeholder storage change. Historical Promotion
// checkers and evidence are preserved; this contract cannot admit another PR,
// a later descendant, or any other runtime change.
import { execFileSync, spawnSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { parsePromotionWorkflowJsonBytes as parse } from "./promotion-workflow-json-guard.mjs";
import { stable, hash, assertMaterializedTree, digest } from "./promotion-reviewed-code-pr295-e2.mjs";
// The same records as the pr295-e2 inventory(), read through one git process.
import { inventory } from "./promotion-reviewed-code-pr338.mjs";
export { stable, hash, inventory, assertMaterializedTree, digest };
export const BASE = "0ec159c36b13c7dd65969b643cd260f8df5d1925";
export const SOURCE = "36e1f38936527694f2ca8a28aa0d39f45daef685";
// Exact parents of every commit in SOURCE that is not in BASE. They include the voided
// pr358-v1 admission and its revert. Every other parent is an ancestor of BASE.
export const SOURCE_PARENTS = Object.freeze({
  [SOURCE]: Object.freeze(["323bb505f463f298136c7939c89faac5a7937517"]),
  "323bb505f463f298136c7939c89faac5a7937517": Object.freeze(["d5b6267f7ff6dedb3141f9d901eb3e0b1f47ec2d", BASE]),
  "d5b6267f7ff6dedb3141f9d901eb3e0b1f47ec2d": Object.freeze(["4cdb6d10c25ea4a489b4a951861222e165645464"]),
  "4cdb6d10c25ea4a489b4a951861222e165645464": Object.freeze(["d7bed5ec18ac8a053ab66407f3c9996fa6834e37"]),
  "d7bed5ec18ac8a053ab66407f3c9996fa6834e37": Object.freeze(["e9c18601901b23e6061f15f67f9da8c76f63af8e"]),
  "e9c18601901b23e6061f15f67f9da8c76f63af8e": Object.freeze(["64b0b11b831581ddbe884678e792ca74c892e071", "40aafadc328dbcb89e20a6a8e3966a8fdda24d28"]),
  "64b0b11b831581ddbe884678e792ca74c892e071": Object.freeze(["fc126069ae6526f2d4ad15728cd9b4e7f8ff024c"]),
  "fc126069ae6526f2d4ad15728cd9b4e7f8ff024c": Object.freeze(["4de9454a0518ab8fa40f6235603cade620b3aeed"]),
  "4de9454a0518ab8fa40f6235603cade620b3aeed": Object.freeze(["8bbf7de7692a96255f83bf328ea368c47f913fab"])
});
export const SOURCE_TREE = "1349cff3e005eb2b22c3f5a6332135dc8da9bef3";
export const SOURCE_INVENTORY = "7d011045897ebae6ca28f552b3f1b26d051060e8a0aa4ac23c879ac89d9de678";
export const SOURCE_PATHS = Object.freeze([
  "coordination/session-logs/2027-01-01-A08-progress-placeholders-drop.md",
  "lib/server/userStore.ts",
  "lib/server/userStore/scopedLessonPostgresIntegration.test.mjs",
  "lib/server/userStore/studentActivityPersistence.ts",
  "lib/server/userStoreStudentActivityPersistence.test.ts"
].sort());
export const DIRECTORY = "coordination/integration/reviewed-code/pr358-v2";
export const ADMISSION = DIRECTORY + "/admission.json";
export const CODE_PATHS = Object.freeze([
  ".github/workflows/promotion-shadow.yml", "docs/pr358-reviewed-code-gate.md",
  "scripts/promotion-reviewed-code-pr358.mjs", "scripts/promotion-reviewed-code-pr358.test.mjs"
].sort());
export const EVIDENCE_PATHS = Object.freeze([
  ADMISSION, DIRECTORY + "/source-inventory.json", DIRECTORY + "/source-checks.json",
  ...["a11", "a23"].flatMap(role => [DIRECTORY + "/" + role + "-review.json", DIRECTORY + "/" + role + "-review.md"])
].sort());
export const IDENTITIES = Object.freeze({ A11: "claude-code-subagent/a11_pr358", A23: "claude-code-subagent/a23_pr358" });
export const PERMISSIONS = Object.freeze({
  liveAllowed: false, contentApproval: false, previewAllowed: false,
  deployAllowed: false, wholePackAccepted: false, historicalAuthorityTransferred: false
});
export const TEST_COUNT = 27;
export const STORAGE_TESTS = Object.freeze([
  "components/games/practiceGameRewards.test.ts",
  "lib/server/observabilityHooks.test.ts",
  "lib/server/userStore/postgresLessonMutation.test.mjs",
  "lib/server/userStore/postgresStorageReadiness.test.ts",
  "lib/server/userStoreAuthAdminStoragePersistence.test.ts",
  "lib/server/userStoreSessionRevisionPostgres.test.ts",
  "lib/server/userStoreStudentActivityPersistence.test.ts",
  "scripts/postgres-schema-fast-path.test.mjs"
]);
export const STORAGE_TEST_COUNT = 189;
export const OWNER_RESOLUTION_CHECKS = 45;
const GIT_ENV = Object.freeze({ PATH: "/usr/bin:/bin", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", GIT_GRAFT_FILE: "/dev/null", LC_ALL: "C" });
const SHA = /^[a-f0-9]{40}$/u, HASH = /^[a-f0-9]{64}$/u, REPOSITORY = "HUDongpin/MAIS-MVP";
function fail(code) { const error = new Error(code); error.code = code; throw error; }
function need(ok, code) { if (!ok) fail(code); }
function same(a, b, code) { need(stable(a) === stable(b), code); }
function keys(value, names, code = "PR358_SCHEMA") {
  need(value && typeof value === "object" && !Array.isArray(value), code);
  same(Object.keys(value).sort(), [...names].sort(), code);
}
function gitDirectory(root) {
  const file = path.join(root, ".git"), stat = lstatSync(file);
  need(!stat.isSymbolicLink(), "PR358_GIT_DIRECTORY");
  if (stat.isDirectory()) return realpathSync(file);
  need(stat.isFile(), "PR358_GIT_DIRECTORY");
  const match = readFileSync(file, "utf8").match(/^gitdir: ([^\r\n\0]+)\n?$/u);
  need(match, "PR358_GIT_DIRECTORY"); return realpathSync(path.resolve(root, match[1]));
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
function regular(root, file) {
  const absolute = path.join(root, file), stat = lstatSync(absolute);
  need(stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1 && stat.size < 16 * 1024 * 1024 && realpathSync(absolute) === absolute, "PR358_FILE");
  return readFileSync(absolute);
}
function blob(root, ref, file) {
  const rows = git(root, "ls-tree", "-z", ref, "--", file).toString("utf8").split("\0").filter(Boolean);
  need(rows.length === 1 && rows[0].startsWith("100644 blob ") && rows[0].endsWith("\t" + file), "PR358_BLOB");
  return git(root, "show", ref + ":" + file);
}
function tracked(root, ref, file) {
  const bytes = blob(root, ref, file);
  need(regular(root, file).equals(bytes), "PR358_WORKTREE_DRIFT");
  return { bytes, value: parse(bytes) };
}
function history(root) {
  need(line(root, "rev-parse", "--is-shallow-repository") === "false", "PR358_SHALLOW");
  need(line(root, "for-each-ref", "--format=%(refname)", "refs/replace/") === "", "PR358_REPLACE");
  const common = line(root, "rev-parse", "--path-format=absolute", "--git-common-dir");
  for (const directory of new Set([gitDirectory(root), common])) {
    try { lstatSync(path.join(directory, "info/grafts")); fail("PR358_GRAFT"); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
  }
}

export function expectedWorkflow(before) {
  const anchor = "          if [[ -e coordination/integration/reviewed-code/pr361-v1/admission.json";
  const selector = [
    "          if [[ -e " + ADMISSION + " || -L " + ADMISSION + " ]]; then",
    "            mode=$(env -u NODE_OPTIONS -u NODE_PATH node scripts/promotion-reviewed-code-pr358.mjs select \\",
    '              --repo "$GITHUB_WORKSPACE" --event-name "$GITHUB_EVENT_NAME" --event-path "$GITHUB_EVENT_PATH")',
    "          elif [[ -e coordination/integration/reviewed-code/pr361-v1/admission.json"
  ].join("\n");
  const modeAnchor = '          if [[ "$mode" != "reviewed-code-pr361"';
  const stepAnchor = "      - name: Verify exact PR361 games follow-up admission\n";
  const steps = [
    "      - name: Verify exact PR358 placeholder storage admission",
    "        if: \u0024{{ steps.contract.outputs.mode == 'reviewed-code-pr358' }}",
    "        timeout-minutes: 15",
    "        run: |",
    "          set -euo pipefail",
    "          umask 077",
    '          artifacts="$RUNNER_TEMP/promotion-reviewed-code-pr358"',
    '          test ! -e "$artifacts" && test ! -L "$artifacts"',
    '          install -d -m 0700 "$artifacts"',
    "          env -u NODE_OPTIONS -u NODE_PATH node scripts/promotion-reviewed-code-pr358.mjs check \\",
    '            --repo "$GITHUB_WORKSPACE" --event-name "$GITHUB_EVENT_NAME" --event-path "$GITHUB_EVENT_PATH" \\',
    '            --artifact-root "$artifacts"',
    "",
    "      - name: Upload exact PR358 placeholder storage admission proof",
    "        if: \u0024{{ always() && steps.contract.outputs.mode == 'reviewed-code-pr358' }}",
    "        uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02",
    "        with:",
    "          name: promotion-reviewed-code-pr358",
    "          path: \u0024{{ runner.temp }}/promotion-reviewed-code-pr358",
    "          if-no-files-found: warn",
    "          retention-days: 14",
    ""
  ].join("\n") + "\n";
  for (const token of [anchor, modeAnchor, stepAnchor]) need(before.split(token).length === 2, "PR358_WORKFLOW");
  return before.replace(anchor, selector)
    .replace(modeAnchor, '          if [[ "$mode" != "reviewed-code-pr358" && "$mode" != "reviewed-code-pr361"')
    .replace(stepAnchor, steps + stepAnchor);
}

export function preflight({ repoRoot, eventName, eventPath }) {
  const root = realpathSync(repoRoot);
  need(root === repoRoot, "PR358_ROOT"); history(root);
  need(git(root, "status", "--porcelain=v1", "--untracked-files=all").length === 0, "PR358_DIRTY");
  const head = line(root, "rev-parse", "HEAD");
  const record = tracked(root, head, ADMISSION), a = record.value;
  keys(a, ["schemaVersion", "pullRequest", "baseCommit", "sourceCommit", "sourceTree", "sourceInventoryDigest",
    "toolingCommit", "toolingTree", "toolingInventoryDigest", "checksRawSha256", "reviews", "permissions"]);
  need(a.schemaVersion === "pr358-admission.v1" && a.pullRequest === 358 && a.baseCommit === BASE &&
    a.sourceCommit === SOURCE && a.sourceTree === SOURCE_TREE && a.sourceInventoryDigest === SOURCE_INVENTORY, "PR358_SCOPE");
  same(a.permissions, PERMISSIONS, "PR358_PERMISSION");
  for (const [commit, expected] of Object.entries(SOURCE_PARENTS)) {
    same(parents(root, commit), expected, "PR358_SOURCE_PARENTS");
  }
  need(tree(root, SOURCE) === SOURCE_TREE && digest(inventory(root, BASE, SOURCE)) === SOURCE_INVENTORY, "PR358_SOURCE_BYTES");
  same(changed(root, BASE, SOURCE), SOURCE_PATHS, "PR358_SOURCE_PATHS");
  need(SHA.test(a.toolingCommit) && HASH.test(a.toolingInventoryDigest) && HASH.test(a.checksRawSha256), "PR358_TOOLING");
  same(parents(root, a.toolingCommit), [SOURCE], "PR358_TOOLING_PARENT");
  same(changed(root, SOURCE, a.toolingCommit), CODE_PATHS, "PR358_TOOLING_PATHS");
  need(tree(root, a.toolingCommit) === a.toolingTree && digest(inventory(root, SOURCE, a.toolingCommit)) === a.toolingInventoryDigest, "PR358_TOOLING_BYTES");
  for (const file of CODE_PATHS) need(regular(root, file).equals(blob(root, a.toolingCommit, file)), "PR358_TOOLING_DRIFT");
  const workflow = ".github/workflows/promotion-shadow.yml";
  need(blob(root, a.toolingCommit, workflow).toString("utf8") === expectedWorkflow(blob(root, BASE, workflow).toString("utf8")), "PR358_WORKFLOW");
  const additions = line(root, "log", head, "--format=%H", "--diff-filter=A", "--", ADMISSION).split("\n");
  need(additions.length === 1 && SHA.test(additions[0]), "PR358_EVIDENCE_HISTORY");
  const evidenceCommit = additions[0];
  same(parents(root, evidenceCommit), [a.toolingCommit], "PR358_EVIDENCE_PARENT");
  same(changed(root, a.toolingCommit, evidenceCommit), EVIDENCE_PATHS, "PR358_EVIDENCE_PATHS");
  for (const file of EVIDENCE_PATHS) {
    need(git(root, "ls-tree", "-z", a.toolingCommit, "--", file).length === 0, "PR358_EVIDENCE_REUSE");
    need(regular(root, file).equals(blob(root, evidenceCommit, file)), "PR358_EVIDENCE_DRIFT");
  }
  need(tree(root, head) === tree(root, evidenceCommit), "PR358_EVIDENCE_TREE");
  const event = parse(readFileSync(eventPath));
  need(event.repository?.full_name === REPOSITORY, "PR358_EVENT_REPOSITORY");
  if (eventName === "pull_request") {
    const pr = event.pull_request;
    need(event.number === 358 && pr?.number === 358 && pr.base?.ref === "main" && pr.base.sha === BASE &&
      pr.base.repo?.full_name === REPOSITORY && pr.head?.repo?.full_name === REPOSITORY &&
      pr.head.sha === head && head === evidenceCommit, "PR358_EVENT_PR");
  } else {
    need(eventName === "push" && event.ref === "refs/heads/main" && event.before === BASE && event.after === head, "PR358_EVENT_PUSH");
    same(parents(root, head), [BASE, evidenceCommit], "PR358_EVENT_MERGE");
  }
  same(tracked(root, head, DIRECTORY + "/source-inventory.json").value, inventory(root, BASE, SOURCE), "PR358_SOURCE_INVENTORY");
  const checks = tracked(root, head, DIRECTORY + "/source-checks.json");
  need(hash(checks.bytes) === a.checksRawSha256, "PR358_CHECKS");
  keys(checks.value, ["schemaVersion", "sourceCommit", "toolingCommit", "toolingInventoryDigest", "result", "contractTests", "storageTests", "ownerPackageGate"], "PR358_CHECKS");
  need(checks.value.schemaVersion === "pr358-source-checks.v1" && checks.value.sourceCommit === SOURCE &&
    checks.value.toolingCommit === a.toolingCommit && checks.value.toolingInventoryDigest === a.toolingInventoryDigest &&
    checks.value.result === "pass", "PR358_CHECKS");
  same(checks.value.contractTests, { tests: TEST_COUNT, pass: TEST_COUNT, fail: 0 }, "PR358_CHECKS");
  same(checks.value.storageTests, { tests: STORAGE_TEST_COUNT, pass: STORAGE_TEST_COUNT, fail: 0 }, "PR358_CHECKS");
  same(checks.value.ownerPackageGate, { valid: true, resolutionChecks: OWNER_RESOLUTION_CHECKS }, "PR358_CHECKS");
  keys(a.reviews, ["A11", "A23"], "PR358_REVIEW");
  for (const role of ["A11", "A23"]) {
    const binding = a.reviews[role]; keys(binding, ["decisionRawSha256", "reportRawSha256"], "PR358_REVIEW");
    const prefix = DIRECTORY + "/" + role.toLowerCase(), review = tracked(root, head, prefix + "-review.json");
    const r = review.value, report = blob(root, head, prefix + "-review.md");
    keys(r, ["schemaVersion", "role", "reviewerIdentity", "reviewedAt", "reviewedSource", "reviewedTooling",
      "toolingInventoryDigest", "sourceInventoryDigest", "checksRawSha256", "result", "report", "liveAllowed"], "PR358_REVIEW");
    keys(r.report, ["path", "rawSha256"], "PR358_REVIEW");
    need(hash(review.bytes) === binding.decisionRawSha256 && hash(report) === binding.reportRawSha256 &&
      r.schemaVersion === "pr358-review.v1" && r.role === role && r.reviewerIdentity === IDENTITIES[role] &&
      r.reviewedSource === SOURCE && r.reviewedTooling === a.toolingCommit && r.toolingInventoryDigest === a.toolingInventoryDigest &&
      r.sourceInventoryDigest === SOURCE_INVENTORY && r.checksRawSha256 === a.checksRawSha256 &&
      r.result === "approved-for-exact-pr358-required-check" && r.liveAllowed === false &&
      r.report.path === prefix + "-review.md" && r.report.rawSha256 === hash(report), "PR358_REVIEW");
    const date = Date.parse(r.reviewedAt);
    need(Number.isFinite(date) && new Date(date).toISOString() === r.reviewedAt && date <= Date.now(), "PR358_REVIEW_TIME");
  }
  return { root, head, evidenceCommit, admission: a, event: {
    name: eventName, pullRequest: eventName === "pull_request" ? 358 : null,
    baseCommit: BASE, headCommit: head
  } };
}

export function verifyTestReport(bytes, count) {
  const lines = new TextDecoder("utf-8", { fatal: true }).decode(bytes).split("\n")
    .filter(line => !/^#(?! Subtest:| (?:TAP|ok|not ok|1\.\.|tests|suites|pass|fail|cancelled|skipped|todo|duration_ms)\b)/u.test(line));
  need(Number.isSafeInteger(count) && count > 0 && lines[0] === "TAP version 13", "PR358_TEST_REPORT");
  let cursor = 1;
  for (let number = 1; number <= count; number++) {
    const start = lines[cursor++]?.match(/^# Subtest: (.+)$/u);
    need(start && lines[cursor++] === "ok " + number + " - " + start[1] && !/#\s*(?:SKIP|TODO)/iu.test(start[1]), "PR358_TEST_REPORT");
    need(lines[cursor++] === "  ---", "PR358_TEST_REPORT");
    const diagnostic = [];
    while (cursor < lines.length && lines[cursor] !== "  ...") diagnostic.push(lines[cursor++]);
    need(diagnostic.length === 2 && diagnostic.filter(v => /^  duration_ms: [0-9]+(?:\.[0-9]+)?$/u.test(v)).length === 1 &&
      diagnostic.includes("  type: 'test'") && lines[cursor++] === "  ...", "PR358_TEST_REPORT");
  }
  need(lines[cursor++] === "1.." + count, "PR358_TEST_REPORT");
  const summary = lines.slice(cursor).filter(Boolean);
  need(summary.length === 8, "PR358_TEST_REPORT");
  for (const [key, value] of Object.entries({ tests: count, suites: 0, pass: count, fail: 0, cancelled: 0, skipped: 0, todo: 0 })) {
    need(summary.filter(v => v === "# " + key + " " + value).length === 1, "PR358_TEST_REPORT");
  }
  need(summary.filter(v => /^# duration_ms [0-9]+(?:\.[0-9]+)?$/u.test(v)).length === 1, "PR358_TEST_REPORT");
  return { tests: count, pass: count, fail: 0 };
}
export function commandEnvironment() {
  return { ...GIT_ENV, PATH: process.env.PATH ?? GIT_ENV.PATH, HOME: process.env.HOME ?? tmpdir(), TMPDIR: tmpdir() };
}
function artifactRoot(value) {
  const root = realpathSync(value), temporary = realpathSync(process.env.RUNNER_TEMP ?? tmpdir()), stat = lstatSync(value);
  need(root === value && root.startsWith(temporary + path.sep) && stat.isDirectory() && !stat.isSymbolicLink() && (stat.mode & 0o777) === 0o700, "PR358_ARTIFACT_ROOT");
  return root;
}
export function check(options) {
  const context = preflight(options), artifacts = artifactRoot(options.artifactRoot);
  assertMaterializedTree(context.root, context.head);
  const commands = [
    ["contract-tests", ["--test", "--test-reporter=tap", "scripts/promotion-reviewed-code-pr358.test.mjs"], TEST_COUNT],
    ["storage-tests", ["--import", "tsx", "--test", "--test-reporter=tap", ...STORAGE_TESTS], STORAGE_TEST_COUNT],
    ["owner-package", ["scripts/release-package-gate.mjs", "--json"], null]
  ];
  const records = [];
  for (const [name, args, count] of commands) {
    const result = spawnSync(process.execPath, args, { cwd: context.root, env: commandEnvironment(), timeout: 300000, maxBuffer: 16 * 1024 * 1024 });
    const stdout = Buffer.from(result.stdout ?? []), stderr = Buffer.from(result.stderr ?? []);
    // Keep the output of a failing command in the uploaded proof.
    writeFileSync(path.join(artifacts, name + ".stdout"), stdout, { flag: "wx", mode: 0o600 });
    writeFileSync(path.join(artifacts, name + ".stderr"), stderr, { flag: "wx", mode: 0o600 });
    need(result.status === 0 && !result.error && !result.signal, "PR358_COMMAND_FAILED");
    let resultSummary;
    if (count !== null) resultSummary = verifyTestReport(stdout, count);
    else {
      const pkg = parse(stdout);
      need(pkg.valid === true && Array.isArray(pkg.errors) && pkg.errors.length === 0 &&
        pkg.ownerPathspecs?.valid === true && pkg.ownerPathspecs.resolutionCheckCount === OWNER_RESOLUTION_CHECKS, "PR358_OWNER_GATE");
      resultSummary = { valid: true, resolutionChecks: OWNER_RESOLUTION_CHECKS };
    }
    records.push({ name, args, exitCode: 0, stdoutSha256: hash(stdout), stderrSha256: hash(stderr), result: resultSummary });
  }
  assertMaterializedTree(context.root, context.head);
  const after = preflight(options);
  need(after.head === context.head && after.evidenceCommit === context.evidenceCommit, "PR358_SOURCE_MOVED");
  const decision = {
    schemaVersion: "pr358-decision.v1", result: "pass",
    scope: "exact-pr358-placeholder-storage-only",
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
  need(["select", "check"].includes(operation), "PR358_USAGE");
  const names = { repo: "repoRoot", "event-name": "eventName", "event-path": "eventPath", "artifact-root": "artifactRoot" }, options = {};
  need(args.length % 2 === 0, "PR358_USAGE");
  for (let index = 0; index < args.length; index += 2) {
    const name = names[args[index].replace(/^--/u, "")];
    need(args[index].startsWith("--") && name && options[name] === undefined && args[index + 1], "PR358_USAGE");
    options[name] = args[index + 1];
  }
  for (const name of ["repoRoot", "eventName", "eventPath"]) need(options[name], "PR358_USAGE");
  if (operation === "select") { preflight(options); process.stdout.write("reviewed-code-pr358\n"); }
  else { need(options.artifactRoot, "PR358_USAGE"); process.stdout.write(stable(check(options)) + "\n"); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); }
  catch (error) { process.stderr.write(stable({ result: "blocked", code: error.code ?? "PR358_FAILED", liveAllowed: false }) + "\n"); process.exitCode = 2; }
}
