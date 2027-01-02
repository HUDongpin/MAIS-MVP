import { expect, test } from "@playwright/test";

function googleStartUrl(href: string | null, pageUrl: string) {
  expect(href).toBeTruthy();
  return new URL(href ?? "", pageUrl);
}

test.describe("Google OAuth login entry", () => {
  test("login page prepares role-specific Google start URLs", async ({ page }) => {
    await page.goto("/login?next=%2Fdashboard");

    const action = page.getByRole("link", { name: /Continue with Google/i });
    await expect(action).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: /Google account type/i })).toHaveCount(0);

    const studentUrl = googleStartUrl(await action.getAttribute("href"), page.url());
    expect(studentUrl.pathname).toBe("/api/auth/google/start");
    expect(studentUrl.searchParams.get("role")).toBe("student");
    expect(studentUrl.searchParams.get("next")).toBe("/dashboard");
    expect(studentUrl.searchParams.get("grade")).toBeTruthy();
    expect(studentUrl.searchParams.get("curriculumTrack")).toBeTruthy();

    await page.getByRole("button", { name: /Change Google account type/i }).click();
    const roleGroup = page.getByRole("radiogroup", { name: /Google account type/i });
    await expect(roleGroup).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Student$/i })).toHaveAttribute("aria-checked", "true");

    await page.getByRole("radio", { name: /^Parent$/i }).click();
    await expect(page.getByRole("radio", { name: /^Parent$/i })).toHaveAttribute("aria-checked", "true");
    const parentUrl = googleStartUrl(await action.getAttribute("href"), page.url());
    expect(parentUrl.searchParams.get("role")).toBe("parent");
    expect(parentUrl.searchParams.get("next")).toBe("/dashboard");
    expect(parentUrl.searchParams.has("grade")).toBe(false);
    expect(parentUrl.searchParams.has("curriculumTrack")).toBe(false);

    await page.getByRole("radio", { name: /^Teacher$/i }).click();
    await expect(page.getByRole("radio", { name: /^Teacher$/i })).toHaveAttribute("aria-checked", "true");
    const teacherUrl = googleStartUrl(await action.getAttribute("href"), page.url());
    expect(teacherUrl.searchParams.get("role")).toBe("teacher");
    expect(teacherUrl.searchParams.get("next")).toBe("/dashboard");
    expect(teacherUrl.searchParams.has("grade")).toBe(false);
    expect(teacherUrl.searchParams.has("curriculumTrack")).toBe(false);
  });

  test("Google start route redirects to Google and sets pending state cookie", async ({ request }) => {
    const response = await request.get(
      "/api/auth/google/start?next=%2Fdashboard&role=student&grade=S4&curriculumTrack=HK&language=en&theme=dark",
      { maxRedirects: 0 }
    );

    expect(response.status()).toBe(307);
    const location = response.headers()["location"];
    expect(location).toBeTruthy();
    const redirectUrl = new URL(location ?? "");
    expect(redirectUrl.origin).toBe("https://accounts.google.com");
    expect(redirectUrl.pathname).toBe("/o/oauth2/v2/auth");
    expect(redirectUrl.searchParams.get("response_type")).toBe("code");
    expect(redirectUrl.searchParams.get("scope")).toBe("openid email profile");
    expect(redirectUrl.searchParams.get("state")).toBeTruthy();
    expect(redirectUrl.searchParams.get("nonce")).toBeTruthy();

    const cookie = response.headers()["set-cookie"] ?? "";
    expect(cookie).toContain("mais_google_oauth_state=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=lax");
    expect(cookie).toContain("Max-Age=600");
  });
});

test.describe("Google sign-up for a new student", () => {
  test("a refused new student gets the guardian form, which sends consent in the request body", async ({ page }) => {
    let sent: Record<string, unknown> | null = null;
    await page.route("**/api/auth/google/start", async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ json: { authorizationUrl: "/privacy?google-stub=1" } });
    });
    await page.goto("/login?googleError=parental_consent_required&next=%2Fclassroom%2Fjoin");

    const form = page.getByRole("form", { name: /sign up with Google/i });
    await expect(form).toBeVisible();
    await form.getByLabel("Name of consenting parent or guardian").fill("E2E Guardian");
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: /Agree and continue/i }).click();
    expect(sent).toBeNull(); // grade is still required

    await form.getByRole("combobox", { name: "Grade", exact: true }).selectOption("P2");
    await form.getByRole("button", { name: /Agree and continue/i }).click();
    await page.waitForURL("**/privacy?google-stub=1");
    expect(sent).toMatchObject({
      grade: "P2",
      publisher: "US_CA_MATH",
      next: "/classroom/join",
      parentalConsent: { acknowledged: true, guardianName: "E2E Guardian", relationship: "parent" }
    });
  });

  test("the form opens from the login page for students only", async ({ page }) => {
    await page.goto("/login");
    const toggle = page.getByRole("button", { name: /New student\? Sign up with Google/i });
    await expect(page.getByRole("form", { name: /sign up with Google/i })).toHaveCount(0);
    await toggle.click();
    await expect(page.getByRole("form", { name: /sign up with Google/i })).toBeVisible();
    await page.getByRole("button", { name: /Change Google account type/i }).click();
    await page.getByRole("radio", { name: /^Parent$/i }).click();
    await expect(toggle).toHaveCount(0);
    await expect(page.getByRole("form", { name: /sign up with Google/i })).toHaveCount(0);
  });
});
