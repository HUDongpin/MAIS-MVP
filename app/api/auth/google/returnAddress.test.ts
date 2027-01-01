import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGoogleOAuthAuthorization, GOOGLE_OAUTH_STATE_COOKIE, verifyGoogleOAuthState } from "@/lib/server/googleOAuth";
import { handleGoogleOAuthCallback } from "./callback/handler";

const callbackPath = "/api/auth/google/callback";
const env = {
  AUTH_SESSION_SECRET: crypto.randomUUID(),
  GOOGLE_OAUTH_ENABLED: "true",
  GOOGLE_OAUTH_CLIENT_ID: "client",
  GOOGLE_OAUTH_CLIENT_SECRET: crypto.randomUUID()
};

async function signIn(startOrigin: string, configuredOrigin: string) {
  const redirectUri = configuredOrigin + callbackPath;
  const started = await buildGoogleOAuthAuthorization({
    env: { ...env, GOOGLE_OAUTH_REDIRECT_URI: redirectUri },
    requestUrl: `${startOrigin}/api/auth/google/start`,
    input: { role: "parent" }
  });
  assert.equal(started.status, "redirect");
  if (started.status !== "redirect") throw new Error("unreachable");
  const sent = new URL(started.authorizationUrl).searchParams;

  let exchanged = "";
  const response = await handleGoogleOAuthCallback(
    new Request(`${startOrigin}${callbackPath}?state=${sent.get("state")}&code=code`, {
      headers: { cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${started.cookie.value}` }
    }),
    {
      verifyGoogleOAuthState: (input) => verifyGoogleOAuthState({ ...input, env }),
      getGoogleOAuthConfig: () => ({ clientId: "client", clientSecret: "secret", redirectUri }),
      exchangeGoogleAuthorizationCode: async ({ config }) => {
        exchanged = config.redirectUri;
        return { status: "ok", idToken: "token" };
      },
      fetchGoogleJwks: async () => ({ keys: [] }),
      verifyGoogleIdToken: async () => ({
        status: "valid", profile: { subject: "subject", email: "parent@example.test", emailVerified: true }
      }),
      authenticateGoogleIdentityForLogin: async () => ({
        status: "authenticated", sessionRevision: 1, session: { user: { id: "user", role: "parent" } }
      }),
      setSessionCookie: async () => undefined
    }
  );
  return { sent: sent.get("redirect_uri"), exchanged, landed: new URL(response.headers.get("location")!).origin };
}

test("people return to the production address they started from", async () => {
  for (const origin of ["https://www.mais.ac", "https://mais.ac", "https://www.mais.hk", "https://mais.hk"]) {
    assert.deepEqual(await signIn(origin, "https://www.mais.ac"), {
      sent: origin + callbackPath, exchanged: origin + callbackPath, landed: origin
    });
  }
});

test("any other address keeps the configured callback", async () => {
  for (const [origin, configured] of [
    ["https://www.mais.ac.attacker.example", "https://www.mais.ac"],
    ["http://www.mais.hk", "https://www.mais.ac"],
    ["https://preview.example.vercel.app", "https://www.mais.ac"],
    ["https://www.mais.ac", "https://staging.example.test"]
  ]) {
    const result = await signIn(origin, configured);
    assert.equal(result.sent, configured + callbackPath);
    assert.equal(result.exchanged, configured + callbackPath);
  }
});
