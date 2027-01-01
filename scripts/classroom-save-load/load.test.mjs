import assert from "node:assert/strict";
import test from "node:test";
import { assertLoadDatabaseUrl, studentUsername } from "./config.mjs";
import { assertLoopback, runClass, saveOutcome, seededRandom, studentTimetable, summarizeSaves } from "./load.mjs";

test("only the disposable loopback database is accepted", () => {
  assert.ok(assertLoadDatabaseUrl("postgres://mais_load@127.0.0.1:55471/mais_classroom_load"));
  assert.ok(assertLoadDatabaseUrl("postgres://mais_load@127.0.0.1:55471/mais_classroom_load_a0"));
  for (const url of [undefined, "", "postgres://u@db.example/mais_classroom_load", "postgres://u@127.0.0.1:5432/postgres",
    "postgres://u@127.0.0.1:5432/mais_classroom_load?host=db.example", "postgres://u@localhost.example/mais_classroom_load"]) {
    assert.throws(() => assertLoadDatabaseUrl(url), /classroom save load/u);
  }
});

test("only loopback app instances are accepted, and nothing is sent otherwise", async () => {
  assert.equal(assertLoopback("http://localhost:3471"), "http://127.0.0.1:3471");
  for (const url of ["https://www.mais.ac", "https://www.mais.hk", "https://example.vercel.app", "http://10.0.0.2:3000"]) {
    assert.throws(() => assertLoopback(url));
    let calls = 0;
    await assert.rejects(runClass({ baseUrls: ["http://127.0.0.1:1", url], students: 1, profile: "burst", seed: 1, fetchImpl: async () => { calls += 1; } }));
    assert.equal(calls, 0);
  }
});

test("an answer that was graded but not stored counts as a failed save", () => {
  const response = (status, body) => ({ ok: status === 200, status, text: JSON.stringify(body) });
  assert.equal(saveOutcome("answer", response(200, { correct: true, persisted: true })), "saved");
  assert.equal(saveOutcome("answer", response(200, { correct: true, persisted: false })), "not-persisted");
  assert.equal(saveOutcome("lesson", response(200, { lesson: { slug: "a" } })), "saved");
  assert.equal(saveOutcome("lesson", response(500, {})), "http-500");
  assert.equal(saveOutcome("event", response(200, { accepted: 0 })), "saved");
  assert.equal(saveOutcome("event", { ok: false, status: 0, text: "" }), "no-response");
});

test("timetables repeat for a seed and match their profile", () => {
  const build = (profile, seed) => {
    const random = seededRandom(seed);
    return Array.from({ length: 200 }, () => studentTimetable(profile, 60_000, random));
  };
  assert.deepEqual(build("steady", 7), build("steady", 7));
  assert.notDeepEqual(build("steady", 7), build("steady", 8));
  const lessons = (profile) => build(profile, 7).flat().filter((step) => step.kind === "lesson").length;
  assert.equal(lessons("burst"), 400);
  assert.equal(lessons("answers"), 0);
  assert.ok(lessons("steady") > 50 && lessons("steady") < 110, "about 0.4 lesson saves per student a minute");
  for (const step of build("burst", 7).flat()) assert.ok(step.at >= 0 && step.at <= 60_000);
  assert.throws(() => studentTimetable("other", 60_000, Math.random), /Unknown profile/u);
});

test("the summary reports failures, outcomes and percentiles for each kind", () => {
  const saves = Array.from({ length: 20 }, (_, index) => ({ kind: "answer", ms: (index + 1) * 10, outcome: index < 5 ? "not-persisted" : "saved" }));
  const { answer, lesson } = summarizeSaves(saves);
  assert.deepEqual({ ...answer }, { saves: 20, failed: 5, failureRate: 0.25, outcomes: { "not-persisted": 5, saved: 15 }, p50Ms: 100, p95Ms: 190, maxMs: 200 });
  assert.equal(lesson, undefined);
  assert.equal(studentUsername(7), "load.student.007");
});
