import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { GET as getAITutorRoute, POST as postAITutorRoute } from "../app/api/ai-tutor/route";
import { GET as getAITutorStatusRoute } from "../app/api/ai-tutor/status/route";
import {
  AI_TUTOR_PUBLIC_CDN_CACHE_CONTROL,
  AI_TUTOR_PUBLIC_READ_CACHE_CONTROL,
  AI_TUTOR_UNKNOWN_PATH_CDN_CACHE_CONTROL
} from "./aiTutorReadCache";

async function readSource(relativePath: string) {
  return readFile(join(process.cwd(), relativePath), "utf8");
}

test("AI Tutor regional status is a private authenticated read while prewarm stays public", async () => {
  const statusSource = await readSource("app/api/ai-tutor/status/route.ts");
  const edgeSource = await readSource("app/api/ai-tutor/route.ts");
  const catchAllSource = await readSource("app/api/ai-tutor/[...path]/route.ts");
  const governanceSource = await readSource("lib/server/aiGovernance.ts");

  assert.match(statusSource, /export const runtime = "nodejs"/);
  assert.match(statusSource, /readRegionScopedAITutorProviderStatus/);
  assert.match(statusSource, /requireAuthenticatedUser/);
  assert.doesNotMatch(statusSource, /from "@\/lib\/server\/llmProvider"/);
  assert.match(edgeSource, /aiTutorPublicReadCacheHeaders/);
  assert.match(catchAllSource, /export const runtime = "edge"/);
  assert.match(governanceSource, /Status, prewarm, and classroom-policy reads are not chat admissions/);
});

test("regional status cannot enter a shared CDN cache; public prewarm and guessed subpaths retain caching", async () => {
  const status = await getAITutorStatusRoute(new Request("http://localhost/api/ai-tutor/status"));
  const prewarm = await getAITutorRoute();
  const unknownModule = await import(
    pathToFileURL(join(process.cwd(), "app/api/ai-tutor/[...path]/route.ts")).href
  ) as { GET: () => Response };
  const unknown = unknownModule.GET();

  assert.equal(status.headers.get("cache-control"), "private, no-store");
  assert.equal(status.headers.get("cdn-cache-control"), null);
  assert.equal(status.headers.get("vary"), "Cookie, Authorization");
  assert.equal(prewarm.headers.get("cache-control"), AI_TUTOR_PUBLIC_READ_CACHE_CONTROL);
  assert.equal(prewarm.headers.get("cdn-cache-control"), AI_TUTOR_PUBLIC_CDN_CACHE_CONTROL);
  assert.equal(unknown.status, 404);
  assert.equal(unknown.headers.get("cdn-cache-control"), AI_TUTOR_UNKNOWN_PATH_CDN_CACHE_CONTROL);
  assert.deepEqual(await unknown.json(), { error: "Not found." });
});

test("buffered chat replies stay private whatever cache header the resolver sends", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ reply: "Try x = 2." }), {
    headers: {
      "Cache-Control": "public, max-age=60",
      "Content-Type": "application/json",
      "X-MAIS-AI-Provider": "test-provider"
    }
  }));
  const reply = await postAITutorRoute(new Request("http://localhost/api/ai-tutor", { method: "POST", body: "{}" }));

  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get("cache-control"), "private, no-store");
  assert.equal(reply.headers.get("content-type"), "application/json; charset=utf-8");
  assert.equal(reply.headers.get("x-mais-ai-provider"), "test-provider");
});

test("Nova client retries HTTP 429 chat and does not treat status 429 as local-helper", async () => {
  const source = await readSource("components/ai/AITutorProvider.tsx");
  assert.match(source, /isAiTutorHttpRateLimited\(response\.status\)/);
  assert.match(source, /AI_TUTOR_CHAT_HTTP_429_RETRY_ATTEMPTS/);
  assert.match(source, /AI_TUTOR_STATUS_RETRY_ATTEMPTS/);
  assert.match(source, /shouldReuseClassroomPolicy/);
  assert.match(source, /if \(attempt >= AI_TUTOR_STATUS_RETRY_ATTEMPTS\) return;/);
  assert.match(source, /setSetupStatus\(\(current\) => current\.state === "checking" \? \{ state: "local-helper" \} : current\)/);
});
