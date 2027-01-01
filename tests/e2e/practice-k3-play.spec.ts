import { expect, test, type Page } from "@playwright/test";
import { openPracticeQuestions, uniqueSuffix } from "./helpers";

test.setTimeout(120_000);

async function registerCaliforniaStudent(page: Page, suffix: string, grade: "K" | "P1" | "P4") {
  const registered = await page.request.post("/api/auth/register", {
    data: {
      name: "Play First Student",
      username: `play-first-${grade.toLowerCase()}-${suffix}@example.test`,
      password: "start12345",
      grade,
      curriculumTrack: "US_CA_MATH",
      curriculumProfile: { region: "US", publisher: "US_CA_MATH" },
      parentalConsent: { acknowledged: true, guardianName: "E2E Guardian", relationship: "parent" },
      language: "en",
      theme: "light"
    }
  });
  expect(registered.ok(), await registered.text()).toBeTruthy();
}

/** Hops the frog to "7 + 3" or "9 − 4", whichever the round asks. */
async function hopToTheAnswer(page: Page, { stopShortFirst = false } = {}) {
  const question = (await page.locator("[data-kidplay-prompt]").innerText()).replace("−", "-");
  const [, start, sign, amount] = question.match(/(\d+)\s*([+-])\s*(\d+)/) ?? [];
  expect(amount, question).toBeTruthy();
  const button = page.getByRole("button", { name: sign === "+" ? "Hop forward one" : "Hop back one" });
  let hopsLeft = Number(amount);
  if (stopShortFirst) {
    expect(hopsLeft, "a miss needs room to stop short").toBeGreaterThan(1);
    await button.click();
    hopsLeft -= 1;
    await page.locator("[data-kidplay-done]").click();
    // A miss costs nothing: a hint appears and the same round stays open.
    await expect(page.locator("[data-kidplay-note]")).toBeVisible();
    await expect(page.locator("[data-kidplay-prompt]")).toHaveText(question);
  }
  for (let hop = 0; hop < hopsLeft; hop += 1) await button.click();
  await expect(page.locator("[data-kidplay-frog]")).toHaveAttribute("data-kidplay-frog", String(Number(start) + (sign === "+" ? 1 : -1) * Number(amount)));
  await page.locator("[data-kidplay-done]").click();
  await page.locator("[data-kidplay-next]").click();
}

test("a Grade 1 child plays a hands-on game, then answers questions", async ({ page }, testInfo) => {
  await registerCaliforniaStudent(page, uniqueSuffix(testInfo), "P1");
  await page.goto("/practice?topicId=us-ca-math-p1-1-oa-add-subtract");

  const play = page.locator("[data-practice-play-step]");
  await expect(play).toHaveAttribute("data-practice-play-step", "us-ca-math-p1-1-oa-add-subtract", { timeout: 30_000 });
  await expect(page.getByRole("region", { name: "Practice questions" })).toHaveCount(0);
  await expect(page.locator("[data-kidplay-game]")).toHaveAttribute("data-kidplay-game", "frog-hops");

  for (let round = 0; round < 5; round += 1) await hopToTheAnswer(page, { stopShortFirst: round === 0 });
  await expect(page.locator("[data-kidplay-party]")).toBeVisible();
  await page.locator("[data-kidplay-finish]").click();

  const questions = page.getByRole("region", { name: "Practice questions" });
  await expect(questions).toContainText("Question 1 of 5");
  await expect(page.locator("#unit-exercise-mission-title")).toBeFocused();
  await expect(play).toHaveCount(0);

  await page.locator("[data-practice-back-to-games]").click();
  await expect(page.locator("#practice-play-title")).toBeFocused();
  await expect(questions).toHaveCount(0);
});

test("a Kindergarten topic with only three questions still opens its own games", async ({ page }, testInfo) => {
  await registerCaliforniaStudent(page, uniqueSuffix(testInfo), "K");
  await page.goto("/practice?topicId=us-ca-math-k-k-cc-count-sequence");
  await expect(page.locator("[data-kidplay-game]")).toHaveAttribute("data-kidplay-game", "pop-in-order", { timeout: 30_000 });
  await openPracticeQuestions(page);
  await expect(page.getByRole("region", { name: "Practice questions" })).toContainText("Question 1 of 5");
});

test("Grade 4 still opens on its questions", async ({ page }, testInfo) => {
  await registerCaliforniaStudent(page, uniqueSuffix(testInfo), "P4");
  await page.goto("/practice");
  await expect(page.getByRole("region", { name: "Practice questions" })).toContainText("Question 1 of 5", { timeout: 30_000 });
  await expect(page.locator("[data-practice-play-step], [data-practice-back-to-games]")).toHaveCount(0);
});

test("a slow plan refresh does not send a child who chose the questions back to the games", async ({ page }, testInfo) => {
  await registerCaliforniaStudent(page, uniqueSuffix(testInfo), "P1");
  const otherPlan = await (await page.request.get("/api/adaptive-learning/next?grade=P1&topicId=us-ca-math-p1-1-nbt-place-value")).json();
  expect(otherPlan.decision.topic.id).toBe("us-ca-math-p1-1-nbt-place-value");

  await page.route("**/api/adaptive-learning/next?*", async (route) => {
    const response = await route.fetch();
    const plan = await response.json();
    plan.decision.engine.llmStatus = "pending";
    await route.fulfill({ response, json: plan });
  });
  let sendRefresh = () => {};
  const refreshReleased = new Promise<void>((resolve) => { sendRefresh = resolve; });
  await page.route("**/api/adaptive-learning/refresh", async (route) => {
    await refreshReleased;
    await route.fulfill({ json: otherPlan });
  });

  await page.goto("/practice?topicId=us-ca-math-p1-1-oa-add-subtract");
  await openPracticeQuestions(page);
  const questions = page.getByRole("region", { name: "Practice questions" });
  await expect(questions).toContainText("Question 1 of 5");

  const refreshed = page.waitForResponse("**/api/adaptive-learning/refresh");
  sendRefresh();
  await (await refreshed).finished();
  await page.waitForTimeout(1_000);
  await expect(page.locator("[data-practice-play-step]")).toHaveCount(0);
  await expect(questions).toContainText("Question 1 of 5");
});
