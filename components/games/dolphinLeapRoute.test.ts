import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import { NextResponse } from "next/server";
import * as rules from "@/lib/dolphinLeap";
import * as auth from "@/lib/server/auth";

function harness(user: { id: string; role: string } | null = { id: "student-b", role: "student" }) {
  const calls: unknown[] = [];
  const progress = { completedRounds: [], recentLeaps: [] };
  const exports: Record<string, (request: Request) => Promise<Response>> = {};
  const source = readFileSync(path.join(process.cwd(), "app/api/gamification/dolphin-leap/route.ts"), "utf8");
  const modules: Record<string, unknown> = {
    "next/server": { NextResponse },
    "@/lib/dolphinLeap": rules,
    "@/lib/server/auth": { ...auth, requireAuthenticatedUser: async () => user && { user } },
    "@/lib/server/userStore": {
      getStudentDolphinLeapProgress: async (id: string) => { calls.push(id); return progress; },
      recordStudentDolphinLeaps: async (id: string, leaps: unknown) => { calls.push([id, leaps]); return progress; }
    }
  };
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    exports, Request, require: (name: string) => modules[name]
  });
  return { calls, route: exports };
}
const request = (body?: unknown, expected: string | null = "student-b") => new Request("http://localhost/api/gamification/dolphin-leap", {
  method: body === undefined ? "GET" : "POST",
  headers: expected ? { "X-MAIS-Expected-User-Id": expected } : {},
  ...(body === undefined ? {} : { body: JSON.stringify(body) })
});
const leaps = [{ round: 0, jumps: 3, parts: 4 }];

test("a student loads and saves their own leaps", async () => {
  const { calls, route } = harness();
  assert.equal((await route.GET(request())).status, 200);
  assert.equal((await route.POST(request({ leaps }))).status, 200);
  assert.deepEqual(calls, ["student-b", ["student-b", leaps]]);
});

test("a tab left open by another child touches nothing", async () => {
  const { calls, route } = harness();
  for (const expected of ["student-a", null]) {
    assert.equal((await route.GET(request(undefined, expected))).status, 409);
    assert.equal((await route.POST(request({ leaps }, expected))).status, 409);
  }
  assert.deepEqual(calls, []);
});

test("guests, teachers and impossible leaps are refused", async () => {
  assert.equal((await harness(null).route.POST(request({ leaps }))).status, 401);
  assert.equal((await harness({ id: "student-b", role: "teacher" }).route.POST(request({ leaps }))).status, 403);
  const { calls, route } = harness();
  for (const body of [null, {}, { leaps: [] }, { leaps: [{ round: 0, jumps: 9, parts: 4 }] }, { leaps: Array(41).fill(leaps[0]) }]) {
    assert.equal((await route.POST(request(body))).status, 422);
  }
  assert.deepEqual(calls, []);
});
