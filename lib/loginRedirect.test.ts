import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import { safeChangePasswordTarget, safeWorkspaceTarget, sameOriginPath, workspaceForRole } from "@/lib/loginRedirect";

const deploymentOrigin = "https://mais.example.com";
const roles = ["student", "teacher", "parent", "admin", undefined] as const;

function originOf(value: string) {
  return new URL(value, deploymentOrigin).origin;
}

const offOriginTargets = [
  "//evil.example",
  "///evil.example",
  "/\\evil.example",
  "/\\evil.example/teacher",
  "/\\evil.example/parent",
  "/\\\\evil.example",
  "/\\/evil.example",
  "/\t/evil.example",
  "/\n/evil.example",
  "/\r/evil.example",
  "https://evil.example",
  "\\\\evil.example"
];

// On-origin as written, but the normalized path is `//evil.example`.
const normalizedOffOriginTargets = [
  "/%2e//evil.example",
  "/%2E//evil.example",
  "/.//evil.example",
  "/foo/../..//evil.example",
  // The guard's own placeholder host must not be trusted either.
  "/%2e//mais.invalid/x",
  "//mais.invalid//mais.invalid/x"
];

test("off-origin targets fall back to the role workspace on both pages", () => {
  for (const value of offOriginTargets) {
    assert.equal(originOf(value), "https://evil.example", `${JSON.stringify(value)} should really leave the app`);
  }
  for (const value of [...offOriginTargets, ...normalizedOffOriginTargets, "javascript:alert(1)"]) {
    assert.equal(sameOriginPath(value), null, JSON.stringify(value));
    for (const role of roles) {
      assert.equal(safeWorkspaceTarget(value, role), workspaceForRole(role), `${role} <- ${JSON.stringify(value)}`);
      assert.equal(safeChangePasswordTarget(value, role), workspaceForRole(role), `${role} <- ${JSON.stringify(value)}`);
    }
  }
});

test("missing and relative targets fall back to the role workspace", () => {
  for (const value of [null, "", "dashboard", "./dashboard", "../admin"]) {
    for (const role of roles) {
      assert.equal(safeWorkspaceTarget(value, role), workspaceForRole(role));
      assert.equal(safeChangePasswordTarget(value, role), workspaceForRole(role));
    }
  }
});

test("each role has its own default workspace", () => {
  assert.equal(workspaceForRole("student"), "/dashboard");
  assert.equal(workspaceForRole("teacher"), "/teacher/dashboard");
  assert.equal(workspaceForRole("admin"), "/teacher/dashboard");
  assert.equal(workspaceForRole("parent"), "/parent");
  assert.equal(workspaceForRole(), "/dashboard");
});

test("in-app targets keep their query and fragment", () => {
  for (const value of ["/", "/progress", "/mistake-book", "/student/lessons/fractions?tab=lab#top", "/%5Cevil.example"]) {
    assert.equal(originOf(value), deploymentOrigin);
    assert.equal(safeWorkspaceTarget(value, "student"), value);
    assert.equal(safeChangePasswordTarget(value, "student"), value);
  }
  assert.equal(safeWorkspaceTarget("/teacher/gradebook?classId=c1#top", "teacher"), "/teacher/gradebook?classId=c1#top");
});

test("login targets are filtered by role, after dot segments are resolved", () => {
  assert.equal(safeWorkspaceTarget("/teacher/gradebook", "admin"), "/teacher/gradebook");
  assert.equal(safeWorkspaceTarget("/teacher/gradebook", "student"), "/dashboard");
  assert.equal(safeWorkspaceTarget("/parent/reports", "parent"), "/parent/reports");
  assert.equal(safeWorkspaceTarget("/parent/reports", "student"), "/dashboard");
  assert.equal(safeWorkspaceTarget("/progress", "teacher"), "/teacher/dashboard");
  assert.equal(safeWorkspaceTarget("/teacherly", "teacher"), "/teacher/dashboard");
  assert.equal(safeWorkspaceTarget("/teacher/../admin", "teacher"), "/teacher/dashboard");
  assert.equal(safeWorkspaceTarget("/progress/../teacher/gradebook", "student"), "/dashboard");
});

test("changing a password never returns to the login form", () => {
  assert.equal(safeChangePasswordTarget("/login?next=/dashboard", "teacher"), "/teacher/dashboard");
  assert.equal(safeChangePasswordTarget("/dashboard/../login", "parent"), "/parent");
});

test("login completes with a full document navigation and no prefetch", () => {
  // Client-side routing here would carry the previous account's cached state.
  const source = readFileSync(path.join(process.cwd(), "app/login/page.tsx"), "utf8");
  assert.match(source, /window\.location\.replace\(routeTarget\)/);
  assert.doesNotMatch(source, /router\.(?:replace|push|prefetch)\(/);
});
