import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

const dbDir = mkdtempSync(path.join(tmpdir(), "mais-google-sign-up-"));
process.env.HK_MATH_DB_DIR = dbDir;
process.env.HK_MATH_ENABLE_DEMO_USER = "false";
delete process.env.HK_MATH_DB_PATH;
delete process.env.HK_MATH_STORAGE_PROVIDER;
delete process.env.POSTGRES_URL;
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;
process.env.AUTH_SESSION_SECRET = crypto.randomUUID();
process.env.GOOGLE_OAUTH_ENABLED = "true";
process.env.GOOGLE_OAUTH_CLIENT_ID = "sign-up-client-id";
process.env.GOOGLE_OAUTH_CLIENT_SECRET = crypto.randomUUID();
process.env.GOOGLE_OAUTH_REDIRECT_URI = "https://mais.test/api/auth/google/callback";
after(() => rmSync(dbDir, { recursive: true, force: true }));

// Loaded after the environment above is set, because the store reads it on import.
const route = import("./route");
const callbackHandler = import("../callback/handler");
const oauth = import("@/lib/server/googleOAuth");
const userStore = import("@/lib/server/userStore");
const GOOGLE_OAUTH_STATE_COOKIE = "mais_google_oauth_state";

const consent = { acknowledged: true, guardianName: "陳大文 Guardian", guardianEmail: "guardian@example.test", relationship: "legal-guardian" };
const signUp = { grade: "S1", publisher: "US_FL_MATH", language: "en", theme: "light", next: "/classroom/join?code=ABC", parentalConsent: consent };

async function post(body: unknown) {
  return (await route).POST(new Request("https://mais.test/api/auth/google/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }));
}

async function callback(authorizationUrl: string, cookie: string, subject: string) {
  const { handleGoogleOAuthCallback } = await callbackHandler;
  const { getGoogleOAuthConfig, verifyGoogleOAuthState } = await oauth;
  const store = await userStore;
  const state = new URL(authorizationUrl).searchParams.get("state");
  return handleGoogleOAuthCallback(
    new Request(`https://mais.test/api/auth/google/callback?state=${state}&code=code`, {
      headers: { cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${encodeURIComponent(cookie)}` }
    }),
    {
      verifyGoogleOAuthState: (input) => verifyGoogleOAuthState(input),
      getGoogleOAuthConfig: () => getGoogleOAuthConfig(),
      exchangeGoogleAuthorizationCode: async () => ({ status: "ok", idToken: "token" }),
      fetchGoogleJwks: async () => ({ keys: [] }),
      verifyGoogleIdToken: async () => ({
        status: "valid",
        profile: { subject, email: `${subject}@example.test`, emailVerified: true, name: "New Learner" }
      }),
      authenticateGoogleIdentityForLogin: store.authenticateGoogleIdentityForLogin,
      setSessionCookie: async () => undefined
    }
  );
}

test("a guardian's consent creates the new student account with the chosen grade and course", async () => {
  const response = await post(signUp);
  assert.equal(response.status, 200);
  const { authorizationUrl } = await response.json() as { authorizationUrl: string };
  assert.equal(new URL(authorizationUrl).origin, "https://accounts.google.com");
  const decoded = decodeURIComponent(authorizationUrl);
  assert.ok(!decoded.includes("guardian@example.test") && !decoded.includes("陳大文"));
  assert.match(response.headers.get("set-cookie") ?? "", /HttpOnly/i);
  const cookie = response.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)!.value;

  const completed = await callback(authorizationUrl, cookie, "new-learner");
  const location = new URL(completed.headers.get("location")!);
  assert.equal(location.pathname + location.search, "/classroom/join?code=ABC");

  // Sign in again without consent: the account now exists, and shows what was stored.
  const stored = await (await userStore).authenticateGoogleIdentityForLogin({
    providerSubject: "new-learner", email: "new-learner@example.test", emailVerified: true
  });
  assert.equal(stored.status, "authenticated");
  if (stored.status !== "authenticated") return;
  assert.equal(stored.session.user.role, "student");
  assert.equal(stored.session.user.curriculumProfile.publisher, "US_FL_MATH");
  assert.equal(stored.session.settings.selectedGrade, "S1");

  const exported = await (await userStore).exportUserAccountData(stored.session.user.id);
  const [user] = exported!.tables.users as { parental_consent?: Record<string, unknown> }[];
  const { grantedAt, policyVersion, ...record } = user.parental_consent!;
  assert.deepEqual(record, {
    guardianName: consent.guardianName,
    guardianEmail: consent.guardianEmail,
    relationship: consent.relationship,
    method: "registration-form"
  });
  assert.ok(grantedAt && policyVersion);
});

test("a tampered state cookie cannot add or change consent", async () => {
  const response = await post(signUp);
  const { authorizationUrl } = await response.json() as { authorizationUrl: string };
  const [payload, signature] = response.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)!.value.split(".");
  const changed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  changed.parentalConsent.guardianName = "Someone Else";
  const forged = `${Buffer.from(JSON.stringify(changed)).toString("base64url")}.${signature}`;
  const rejected = await callback(authorizationUrl, forged, "tampered-learner");
  assert.equal(new URL(rejected.headers.get("location")!).searchParams.get("googleError"), "state_invalid");
});

test("Google sign-in without the form is still refused and keeps the destination", async () => {
  const response = await (await route).GET(new Request("https://mais.test/api/auth/google/start?role=student&grade=S1&curriculumTrack=HK&next=%2Fclassroom%2Fjoin"));
  const refused = await callback(response.headers.get("location")!, response.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)!.value, "no-consent");
  const location = new URL(refused.headers.get("location")!);
  assert.equal(location.pathname, "/login");
  assert.equal(location.searchParams.get("googleError"), "parental_consent_required");
  assert.equal(location.searchParams.get("next"), "/classroom/join");
});

test("incomplete sign-up details never start the redirect", async () => {
  for (const [body, code] of [
    [{ ...signUp, parentalConsent: undefined }, "parental-consent-required"],
    [{ ...signUp, parentalConsent: { ...consent, acknowledged: false } }, "parental-consent-required"],
    [{ ...signUp, parentalConsent: { ...consent, relationship: "school" } }, "parental-consent-required"],
    [{ ...signUp, grade: "" }, "grade-and-course-required"],
    [{ ...signUp, publisher: "UNKNOWN" }, "grade-and-course-required"]
  ] as const) {
    const response = await post(body);
    assert.equal(response.status, 400);
    assert.equal((await response.json() as { code: string }).code, code);
    assert.equal(response.cookies.get(GOOGLE_OAUTH_STATE_COOKIE), undefined);
  }
});

test("sign-up is blocked when accounts would not be kept or Google is not configured", async () => {
  process.env.VERCEL = "1";
  try {
    const response = await post(signUp);
    assert.equal(response.status, 503);
    assert.equal((await response.json() as { code: string }).code, "durable-storage-required");
  } finally {
    delete process.env.VERCEL;
  }
  process.env.GOOGLE_OAUTH_ENABLED = "false";
  try {
    assert.equal((await (await post(signUp)).json() as { code: string }).code, "google-setup-missing");
  } finally {
    process.env.GOOGLE_OAUTH_ENABLED = "true";
  }
});
