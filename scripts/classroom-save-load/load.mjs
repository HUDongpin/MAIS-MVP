// One timed class against local app instances. Loopback only: unlike
// classroom-load-smoke.mjs this has no Preview mode, because Preview
// deployments may share the production database.
import { randomUUID } from "node:crypto";
import { discoverWorkload, loginIdentity, normalizeBaseUrl, percentile, timedFetch } from "../classroom-load-smoke.mjs";
import { LOAD_PASSWORD, studentUsername } from "./config.mjs";

export const PROFILES = ["burst", "steady", "answers"];

export function assertLoopback(value) {
  const origin = normalizeBaseUrl(value);
  if (new URL(origin).hostname !== "127.0.0.1") throw new Error("The classroom save load only runs against 127.0.0.1.");
  return origin;
}

/** Small seeded generator, so a repeat number gives the same timetable. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The saves one student makes, as the web client sends them.
 * burst: the class opens one lesson together and finishes it in the same minute.
 * steady: the middle of a class. A student opens or finishes a lesson about
 *         once every 2.5 minutes.
 * answers: practice only.
 * Every profile has an answer every 10 to 20 seconds.
 */
export function studentTimetable(profile, durationMs, random) {
  if (!PROFILES.includes(profile)) throw new Error(`Unknown profile ${profile}.`);
  const plan = [];
  for (let at = random() * 15_000; at < durationMs; at += 10_000 + random() * 10_000) plan.push({ at, kind: "answer" });
  if (profile === "burst") {
    plan.push({ at: random() * Math.min(10_000, durationMs), kind: "lesson", action: "start" });
    plan.push({ at: durationMs - random() * Math.min(15_000, durationMs), kind: "lesson", action: "complete" });
  } else if (profile === "steady" && random() < durationMs / 150_000) {
    plan.push({ at: random() * durationMs, kind: "lesson", action: random() < 0.5 ? "start" : "complete" });
  }
  return plan.sort((left, right) => left.at - right.at);
}

function parse(text) {
  try { return JSON.parse(text); } catch { return null; }
}

/** HTTP 200 is not proof of a save: the attempts route answers 200 with persisted=false. */
export function saveOutcome(kind, response) {
  if (response.status === 0) return "no-response";
  if (!response.ok) return `http-${response.status}`;
  const body = parse(response.text);
  if (kind === "answer") return body?.persisted === true ? "saved" : "not-persisted";
  if (kind === "lesson") return body?.lesson ? "saved" : "not-persisted";
  // /api/learning-events answers 202 { accepted: 0, ignored: true } when it drops the batch.
  return body?.ignored !== true && Number.isInteger(body?.accepted) && body.accepted > 0 ? "saved" : "not-persisted";
}

export function summarizeSaves(saves) {
  const groups = {};
  for (const kind of ["answer", "lesson", "event"]) {
    const own = saves.filter((save) => save.kind === kind);
    if (!own.length) continue;
    const outcomes = {};
    for (const save of own) outcomes[save.outcome] = (outcomes[save.outcome] ?? 0) + 1;
    const failed = own.filter((save) => save.outcome !== "saved").length;
    const times = own.map((save) => save.ms);
    groups[kind] = { saves: own.length, failed, failureRate: failed / own.length, outcomes,
      p50Ms: percentile(times, 50), p95Ms: percentile(times, 95), maxMs: Math.max(...times) };
  }
  return groups;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

export async function runClass({ baseUrls, students, profile, seed, warmSeat = 230, soloSaves = 0, durationMs = 60_000, timeoutMs = 30_000, fetchImpl = globalThis.fetch }) {
  const origins = baseUrls.map(assertLoopback);
  const config = { baseUrl: origins[0], grade: "P1", timeoutMs: 120_000 };
  const env = {};
  const login = (seat) => loginIdentity({ username: studentUsername(seat), password: LOAD_PASSWORD }, { ...config, baseUrl: origins[seat % origins.length] }, env, fetchImpl);
  const random = seededRandom(seed);
  const send = (origin, session, path, body) => timedFetch(`${origin}${path}`, {
    method: body ? "POST" : "GET", timeoutMs, body: body && JSON.stringify({ ...body, expectedUserId: session.userId }),
    headers: { "Content-Type": "application/json", Cookie: session.cookie, "X-MAIS-Expected-User-Id": session.userId }
  }, fetchImpl);

  const saves = [];
  const clock = { start: 0 };
  const record = (kind, startedAt, response) => saves.push({ kind, atMs: startedAt - clock.start, ms: Date.now() - startedAt, outcome: saveOutcome(kind, response) });
  // A platform router may send each request to any instance.
  const anyOrigin = () => origins[Math.floor(random() * origins.length)];
  const saveLesson = async (session, workload, action, origin = anyOrigin()) => {
    const startedAt = Date.now();
    // The web client asks for an intent first, then posts.
    const admission = await send(origin, session, "/api/lesson-progress");
    const response = admission.ok
      ? await send(origin, session, "/api/lesson-progress", { slug: workload.lessonSlug, action, ...(action === "complete" ? { checklistState: { a: true } } : {}) })
      : admission;
    record("lesson", startedAt, response);
  };
  const saveAnswer = async (session, question, origin = anyOrigin()) => {
    const startedAt = Date.now();
    const response = await send(origin, session, "/api/attempts", { ...question, durationSeconds: 12, submissionId: randomUUID() });
    record("answer", startedAt, response);
    if (saveOutcome("answer", response) !== "saved") return;
    const eventAt = Date.now();
    record("event", eventAt, await send(origin, session, "/api/learning-events", { events: [{
      id: randomUUID(), type: parse(response.text)?.correct ? "answer-correct" : "answer-wrong", source: "practice", grade: "P1",
      topicId: question.topicId, questionId: question.questionId, durationSeconds: 12, timestamp: new Date().toISOString() }] }));
  };

  // Warm each instance with accounts outside the class, one at a time.
  const warmSession = await login(warmSeat);
  const found = await discoverWorkload(warmSession, config, env, fetchImpl);
  const workload = { lessonSlug: found.lessonSlug, questions: found.questions.map((question) => ({ ...question, topicId: found.lessonSlug })) };
  for (const origin of origins) {
    await saveLesson(warmSession, workload, "start", origin);
    await saveAnswer(warmSession, workload.questions[0], origin);
  }
  const warm = saves.splice(0);
  if (warm.some((save) => save.outcome !== "saved")) throw new Error(`Warm-up did not save: ${JSON.stringify(warm)}`);

  if (soloSaves) {
    // One student, one save at a time: the cost of a save without any contention.
    clock.start = Date.now();
    for (let index = 0; index < soloSaves; index += 1) await saveLesson(warmSession, workload, index % 2 ? "start" : "complete", origins[0]);
    return { startedAt: new Date(clock.start).toISOString(), drainMs: 0, warmLessonMs: [], results: summarizeSaves(saves), saves };
  }

  const sessions = [];
  for (let seat = 1; seat <= students; seat += 5) {
    sessions.push(...await Promise.all(Array.from({ length: Math.min(5, students - seat + 1) }, (_, offset) => login(seat + offset))));
  }
  const timetables = sessions.map(() => studentTimetable(profile, durationMs, random));
  clock.start = Date.now();
  await Promise.all(sessions.map((session, index) => Promise.all(timetables[index].map(async (step, order) => {
    await sleep(clock.start + step.at - Date.now());
    if (step.kind === "lesson") await saveLesson(session, workload, step.action);
    else await saveAnswer(session, workload.questions[(index + order) % workload.questions.length]);
  }))));
  return { startedAt: new Date(clock.start).toISOString(), drainMs: Date.now() - clock.start - durationMs,
    warmLessonMs: warm.filter((save) => save.kind === "lesson").map((save) => save.ms), results: summarizeSaves(saves), saves };
}
