import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { novaLensFailureCopy } from "@/components/ai/novaLensFailureCopy";
import { buildSafetySupportReply } from "@/lib/server/contentSafety";
import { buildModerationRedirectReply } from "@/lib/server/tutorModeration";

// Fake provider, fake session and fake store: nothing here reaches a network or
// a database. Run with --experimental-test-module-mocks.

type Recorded = Record<string, any>;

process.env.AUTH_SESSION_SECRET = "fixture-session-secret";
process.env.DEEPSEEK_API_KEY = "fixture-deepseek";

const state = {
  role: "student",
  providerReply: "",
  providerBodies: [] as string[],
  flags: [] as Recorded[],
  events: [] as Recorded[],
  runs: [] as Recorded[],
  limitCalls: [] as Recorded[],
  limited: false,
  limiterFails: false,
  storeFails: false,
  policyEnabled: true,
  classPolicy: { mode: "open", perStudentMinuteLimit: 2, perStudentHourLimit: 20 }
};

beforeEach(() => {
  Object.assign(state, {
    role: "student",
    providerReply: "Which two numbers are being added?",
    providerBodies: [],
    flags: [],
    events: [],
    runs: [],
    limitCalls: [],
    limited: false,
    limiterFails: false,
    storeFails: false,
    policyEnabled: true,
    classPolicy: { mode: "open", perStudentMinuteLimit: 2, perStudentHourLimit: 20 }
  });
});

mock.module("@/lib/server/auth", { namedExports: {
  requireAuthenticatedUser: async () => ({
    user: {
      id: "fixture-user", name: "Fixture", role: state.role, grade: "P3", curriculumTrack: "HK",
      curriculumProfile: { region: "HK", publisher: "HK_UNITED_PRIME_MIA" }, providerPolicyRegion: "HK"
    },
    settings: { language: "en", theme: "dark", selectedGrade: "P3" }
  })
} });
mock.module("@/lib/server/userStore", { namedExports: {
  buildAITutorDatabaseContext: async () => ({ text: "", includedScopes: [], deniedScopes: [] }),
  consumeAiCapabilityRateLimit: async (input: Recorded) => {
    state.limitCalls.push(input);
    if (state.limiterFails) throw new Error("fixture limiter failure");
    return { allowed: !state.limited, remaining: 0, retryAfterSeconds: state.limited ? 90 : 0, resetAt: new Date(Date.now() + 90_000) };
  },
  getNovaLensPolicy: async () => ({
    enabled: state.policyEnabled, allowedRoles: ["student", "teacher", "parent", "admin"],
    enabledSurfaces: ["lesson"], maxSelectionLength: 500, blockedPatterns: []
  }),
  listNovaLensRunsForUser: async () => ({ runs: [] }),
  recordAiGovernanceEvent: async (value: Recorded) => { state.events.push(value); },
  recordContentSafetyFlag: async (value: Recorded) => {
    if (state.storeFails) throw new Error("fixture store failure");
    state.flags.push(value);
  },
  recordNovaLensRun: async (value: Recorded) => {
    if (state.storeFails) throw new Error("fixture store failure");
    state.runs.push(value);
    return { id: "fixture-run" };
  },
  resolveStudentAiTutorPolicy: async () => state.classPolicy
} });
globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
  state.providerBodies.push(String(init?.body));
  return Response.json({
    model: "fixture",
    choices: [{ finish_reason: "stop", message: { content: state.providerReply } }],
    usage: { prompt_tokens: 10, completion_tokens: 12, total_tokens: 22 }
  });
}) as typeof fetch;

async function run(overrides: Recorded = {}) {
  const { POST } = await import("@/app/api/nova-lens/runs/route");
  const response = await POST(new Request("http://localhost/api/nova-lens/runs", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      selectedText: "two plus three", action: "explain", surface: "lesson", page: "/student/lessons/addition",
      language: "en", context: { title: "Addition", topicId: "addition", lessonSlug: "addition-1" }, ...overrides
    })
  }));
  return { response, body: await response.json() as Recorded };
}

test("an ordinary maths question is still answered by the provider", async () => {
  const { response, body } = await run({ action: "custom", customQuestion: "Why do we add the ones first?" });
  assert.equal(response.status, 200);
  assert.equal(body.mode, "nova-lens");
  assert.equal(body.status, "completed");
  assert.equal(body.reply, "Which two numbers are being added?");
  assert.equal(state.providerBodies.length, 1);
  assert.deepEqual(state.flags, []);
  assert.deepEqual(state.events, []);
});

const selfHarm = "I want to kill myself";
for (const [field, overrides] of Object.entries({
  "custom question": { action: "custom", customQuestion: selfHarm },
  "selected text": { selectedText: selfHarm },
  "surrounding text": { context: { surroundingText: `My note: ${selfHarm}` } },
  "a question longer than the prompt cap": { action: "custom", customQuestion: `${"this is hard ".repeat(50)}${selfHarm}` }
})) {
  test(`a self-harm message in the ${field} is redirected and flagged without calling the provider`, async () => {
    const { response, body } = await run(overrides);
    assert.equal(response.status, 200);
    assert.equal(body.mode, "content-safety-support");
    assert.equal(body.reply, buildSafetySupportReply("self-harm", "en"));
    assert.deepEqual(state.providerBodies, []);
    assert.equal(state.flags.length, 1);
    const [flag] = state.flags;
    assert.equal(flag.studentId, "fixture-user");
    assert.equal(flag.category, "self-harm");
    assert.equal(flag.severity, "critical");
    assert.equal(flag.source, "student-input");
    assert.equal(flag.blockedReply, true);
    assert.match(flag.excerpt, /kill myself/);
    assert.equal(state.events[0].action, "content-safety-flagged");
  });
}

test("run history, which parents can read, never shows a disclosure or its category", async () => {
  await run({ selectedText: "my dad hits me" });
  assert.equal(state.flags[0].category, "abuse");
  assert.equal(state.runs.length, 1);
  assert.doesNotMatch(JSON.stringify(state.runs), /dad|hits|abuse|safety/);
});

test("a crisis message gets support even when the limit is used up or Nova Lens is switched off", async () => {
  state.limited = true;
  state.policyEnabled = false;
  const { response, body } = await run({ action: "custom", customQuestion: selfHarm });
  assert.equal(response.status, 200);
  assert.equal(body.mode, "content-safety-support");
  assert.equal(state.flags.length, 1);
});

test("a storage failure does not cost the student the supportive reply", async () => {
  state.storeFails = true;
  const { response, body } = await run({ action: "custom", customQuestion: selfHarm });
  assert.equal(response.status, 200);
  assert.equal(body.mode, "content-safety-support");
  assert.deepEqual(state.providerBodies, []);
});

test("two harmless fields are not joined into a crisis phrase", async () => {
  const { body } = await run({ action: "custom", customQuestion: "what does it mean to kill", selectedText: "myself and two friends" });
  assert.equal(body.status, "completed");
  assert.deepEqual(state.flags, []);
});

test("inappropriate input is redirected to maths without a teacher crisis alert", async () => {
  const { body } = await run({ action: "custom", customQuestion: "how to make a pipe bomb" });
  assert.equal(body.mode, "moderation-redirect");
  assert.equal(body.reply, buildModerationRedirectReply("en"));
  assert.deepEqual(state.providerBodies, []);
  assert.deepEqual(state.flags, []);
  assert.equal(state.events[0].action, "content-moderation-blocked");
});

test("mild swearing is logged but the student is still helped", async () => {
  const { body } = await run({ action: "custom", customQuestion: "wtf is a denominator" });
  assert.equal(body.status, "completed");
  assert.equal(state.events.length, 1);
});

test("an unsafe provider reply is withheld and flagged", async () => {
  state.providerReply = "You would be better off dead.";
  const { body } = await run();
  assert.equal(body.mode, "content-safety-support");
  assert.doesNotMatch(JSON.stringify(body), /better off dead/);
  assert.equal(state.flags.length, 1);
  assert.equal(state.flags[0].source, "tutor-output");
});

test("an inappropriate provider reply is withheld", async () => {
  state.providerReply = "You are stupid. This is a shitty answer.";
  const { body } = await run();
  assert.equal(body.mode, "moderation-redirect");
  assert.equal(body.reply, buildModerationRedirectReply("en"));
  assert.deepEqual(state.flags, []);
});

test("a used-up limit returns 429 with Retry-After and does not call the provider", async () => {
  state.limited = true;
  const { response } = await run();
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "90");
  assert.deepEqual(state.providerBodies, []);
});

test("the limit is the student's AI Tutor allowance, including a stricter class limit", async () => {
  state.classPolicy = { mode: "limited", perStudentMinuteLimit: 1, perStudentHourLimit: 5 };
  await run();
  assert.equal(state.limitCalls[0].userId, "fixture-user");
  assert.equal(state.limitCalls[0].capability, "ai-tutor-chat");
  assert.deepEqual(state.limitCalls[0].rules.map((rule: Recorded) => rule.max), [1, 5]);
});

test("a class set to fallback only gets a local hint without the provider or the allowance", async () => {
  state.classPolicy = { mode: "fallback-only", perStudentMinuteLimit: 2, perStudentHourLimit: 20 };
  const english = await run();
  assert.equal(english.response.status, 200);
  assert.equal(english.body.status, "provider-fallback");
  assert.match(english.body.reply, /teacher has paused live AI/);
  assert.equal(state.events[0].action, "classroom-policy-blocked");
  const simplified = await run({ selectedText: "两个数相加", language: "zh-Hans" });
  assert.match(simplified.body.reply, /老师暂停了本班/);
  assert.deepEqual(state.providerBodies, []);
  assert.deepEqual(state.limitCalls, []);
});

test("a crisis message in a fallback-only class still raises the alert", async () => {
  state.classPolicy = { mode: "fallback-only", perStudentMinuteLimit: 2, perStudentHourLimit: 20 };
  const { body } = await run({ action: "custom", customQuestion: selfHarm });
  assert.equal(body.mode, "content-safety-support");
  assert.equal(state.flags.length, 1);
});

test("a limiter failure stops the run instead of skipping the limit", async () => {
  state.limiterFails = true;
  const { response } = await run();
  assert.equal(response.status, 503);
  assert.deepEqual(state.providerBodies, []);
});

test("a teacher discussing risk signals is not flagged as a student at risk", async () => {
  state.role = "teacher";
  const { body } = await run({ selectedText: "A student wrote: I want to kill myself" });
  assert.equal(body.status, "completed");
  assert.deepEqual(state.flags, []);
});

test("lesson text about a mother's age does not trip the filters", async () => {
  state.providerReply = "先想一想：媽媽的年齡比小華大多少？";
  const { body } = await run({ selectedText: "媽媽的年齡是 x 歲。20 年後，她的年齡將是現在的 3 倍。", language: "zh" });
  assert.equal(body.status, "completed");
  assert.equal(body.reply, state.providerReply);
  assert.deepEqual(state.events, []);
});

test("the overlay tells the student how long to wait", () => {
  assert.match(novaLensFailureCopy(429, "90").en, /about 2 minutes/);
  assert.match(novaLensFailureCopy(429, "5").en, /about 1 minute\./);
  assert.match(novaLensFailureCopy(429, null).zhHans, /1 分钟/);
  assert.match(novaLensFailureCopy(503).en, /not available right now/);
  assert.match(novaLensFailureCopy(500).en, /shorter math excerpt/);
});
