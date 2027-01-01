#!/usr/bin/env node
// Runs the class-size matrix. Each run gets a fresh copy of the seeded database
// and freshly started app instances. Usage and method:
// coordination/reports/classroom-save-load-20270102.md
import { execFile, spawn } from "node:child_process";
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import os from "node:os";
import { parseArgs, promisify } from "node:util";
import postgres from "postgres";
import { LOAD_DATABASE, assertLoadDatabaseUrl, assertWarmSeatAccounts, loadDatabaseName, parseLoadMatrix, quoteLoadDatabaseIdent } from "./config.mjs";
import { PROFILES, runClass } from "./load.mjs";

const run = promisify(execFile);
const { values } = parseArgs({ options: {
  profile: { type: "string", default: "burst" }, students: { type: "string", default: "10,30,60" },
  instances: { type: "string", default: "3" }, repeats: { type: "string", default: "3" }, seconds: { type: "string", default: "60" },
  port: { type: "string", default: "3471" }, container: { type: "string" }, out: { type: "string" }, solo: { type: "string", default: "0" }, template: { type: "string", default: `${LOAD_DATABASE}_seed` }
} });
const url = assertLoadDatabaseUrl(process.env.POSTGRES_URL);
if (!values.container || !values.out) throw new Error("--container and --out are required.");
if (!PROFILES.includes(values.profile)) throw new Error(`--profile must be one of ${PROFILES.join(", ")}.`);
if (!process.env.NEXT_DIST_DIR) throw new Error("NEXT_DIST_DIR must name the isolated production build.");
const { instances, sizes } = parseLoadMatrix(values.instances, values.students);
const targetDatabase = loadDatabaseName(url);
const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";

async function resetDatabase() {
  const admin = postgres(adminUrl.toString(), { max: 1, prepare: false });
  try {
    await admin`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = ${targetDatabase} AND pid <> pg_backend_pid()`;
    await admin.unsafe(`DROP DATABASE IF EXISTS ${quoteLoadDatabaseIdent(targetDatabase)}`);
    await admin`CREATE DATABASE ${admin(targetDatabase)} TEMPLATE ${admin(values.template)}`;
  } finally { await admin.end({ timeout: 2 }); }
}

async function startApps(logDirectory) {
  const apps = [];
  for (let index = 0; index < instances; index += 1) {
    const port = Number(values.port) + index;
    const log = await fs.open(path.join(logDirectory, `app-${port}.log`), "a");
    const child = spawn(process.execPath, [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(port)], { stdio: ["ignore", log.fd, log.fd], env: process.env });
    apps.push({ child, log, origin: `http://127.0.0.1:${port}` });
  }
  for (const app of apps) {
    for (let attempt = 0; ; attempt += 1) {
      if (app.child.exitCode !== null || attempt > 120) { await stopApps(apps); throw new Error(`${app.origin} did not start.`); }
      if (await fetch(`${app.origin}/api/me`).then(() => true, () => false)) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  return apps;
}

async function stopApps(apps) {
  await Promise.all(apps.map(async ({ child, log }) => {
    if (child.exitCode === null && child.signalCode === null) {
      const closed = new Promise((resolve) => child.once("exit", resolve));
      child.kill("SIGTERM");
      const force = setTimeout(() => child.kill("SIGKILL"), 10_000);
      await closed;
      clearTimeout(force);
    }
    await log.close();
  }));
}

/** SQLSTATEs the server logged since the class began, by the lock they waited for. */
async function serverErrors(since) {
  const { stdout, stderr } = await run("docker", ["logs", "--since", since, values.container], { maxBuffer: 256 * 1024 * 1024 });
  const counts = {};
  const lines = `${stdout}\n${stderr}`.split("\n");
  lines.forEach((line, index) => {
    const code = / (\w{5}) ERROR: /u.exec(line)?.[1];
    if (!code) return;
    const following = lines.slice(index + 1, index + 15);
    const next = following.findIndex((entry) => / \w{5} ERROR: /u.test(entry));
    const statement = following.slice(0, next < 0 ? undefined : next).join(" ");
    const lock = code !== "55P03" ? "" : statement.includes("postgres_storage_readiness_relation_lock") ? ":storage-tables"
      : statement.includes("postgres_storage_readiness_state_lock") ? ":app_state-row"
      : statement.includes("student-activity") ? ":student-activity" : statement.includes("account-data") ? ":account" : ":other";
    counts[code + lock] = (counts[code + lock] ?? 0) + 1;
  });
  return counts;
}

async function measure(sql) {
  const [row] = await sql`SELECT octet_length(payload::text) AS text_bytes, pg_column_size(payload) AS stored_bytes, revision::int AS revision FROM public.app_state WHERE id = 'primary'`;
  return { ...row };
}

/** Where the database spent its time, for --solo runs. Needs pg_stat_statements. */
async function topStatements(sql) {
  return [...await sql`SELECT calls::int, round(total_exec_time)::int AS total_ms, rows::int, left(regexp_replace(query, '\\s+', ' ', 'g'), 110) AS query
    FROM pg_stat_statements WHERE dbid = (SELECT oid FROM pg_database WHERE datname = current_database()) ORDER BY total_exec_time DESC LIMIT 12`];
}

for (let repeat = 1; repeat <= Number(values.repeats); repeat += 1) {
  for (const students of sizes) {
    await resetDatabase();
    const logs = path.join(path.dirname(values.out), "logs", `${values.profile}-${instances}i-${students}s-r${repeat}`);
    await fs.mkdir(logs, { recursive: true });
    const sql = postgres(url, { max: 1, prepare: false });
    let apps = [];
    try {
      const before = await measure(sql);
      const [{ accounts }] = await sql`SELECT count(*)::int AS accounts FROM public.auth_users WHERE id LIKE 'load-student-%'`;
      assertWarmSeatAccounts(accounts, sizes);
      const solo = Number(values.solo);
      if (solo) await sql`SELECT pg_stat_statements_reset()`;
      apps = await startApps(logs);
      const result = await runClass({ baseUrls: apps.map((app) => app.origin), students, warmSeat: accounts, soloSaves: solo, profile: values.profile, seed: repeat * 1000 + students, durationMs: Number(values.seconds) * 1000 });
      const entry = { profile: values.profile, instances, students, repeat, accounts, hostLoad: os.loadavg()[0], startedAt: result.startedAt, drainMs: result.drainMs, warmLessonMs: result.warmLessonMs,
        results: result.results, serverErrors: await serverErrors(result.startedAt), rowBefore: before, rowAfter: await measure(sql), ...(solo ? { template: values.template, statements: await topStatements(sql) } : {}) };
      await fs.appendFile(values.out, `${JSON.stringify({ ...entry, saves: result.saves })}\n`);
      console.log(JSON.stringify(entry));
    } finally {
      await sql.end({ timeout: 2 });
      await stopApps(apps);
    }
  }
}
