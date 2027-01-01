import { expect, test, type Page } from "@playwright/test";
import { uniqueSuffix } from "./helpers";

const apiPath = "/api/gamification/dolphin-leap";
// [parts, jumps] for each fish in each round.
const winningLeaps = [[[4, 3]], [[3, 2]], [[2, 1], [4, 2]], [[4, 5]], [[5, 2]], [[3, 4], [6, 8]]];

test.setTimeout(120_000);

async function setNumber(page: Page, field: "parts" | "jumps", wanted: number) {
  const value = page.getByTestId(`dolphin-leap-${field}`);
  const [fewer, more] = field === "parts" ? ["Fewer parts", "More parts"] : ["Fewer jumps", "More jumps"];
  for (let current = Number(await value.textContent()); current !== wanted; current += current < wanted ? 1 : -1) {
    await page.getByRole("button", { name: current < wanted ? more : fewer }).click();
  }
  await expect(value).toHaveText(String(wanted));
}

async function leap(page: Page, parts: number, jumps: number) {
  await setNumber(page, "parts", parts);
  await setNumber(page, "jumps", jumps);
  await page.getByTestId("dolphin-leap-go").click();
  await expect(page.getByTestId("dolphin-leap-message")).toContainText(/lands? on/, { timeout: 15_000 });
}

test("a student opens Dolphin Leap from Practice, eats every fish and keeps the progress", async ({ page }, testInfo) => {
  const registered = await page.request.post("/api/auth/register", {
    data: {
      name: "Dolphin Leap Student",
      username: `dolphin-${uniqueSuffix(testInfo)}@example.test`,
      password: "start12345",
      grade: "P4",
      curriculumTrack: "HK",
      parentalConsent: { acknowledged: true, guardianName: "E2E Guardian", relationship: "parent" },
      language: "en",
      theme: "light"
    }
  });
  expect(registered.ok(), await registered.text()).toBeTruthy();
  const userId = (await registered.json() as { user: { id: string } }).user.id;

  // No practice round has been answered, so nothing may be locked.
  await page.goto("/practice");
  await page.getByTestId("dolphin-leap-entry").click();
  const game = page.getByTestId("dolphin-leap");
  await expect(game).toHaveAttribute("data-round", "1");

  await leap(page, 3, 3);
  await expect(page.getByTestId("dolphin-leap-message")).toContainText("past the fish");
  await expect(page.getByTestId("dolphin-leap-scene")).toHaveAttribute("data-fish-left", "1");

  for (const [round, leaps] of structuredClone(winningLeaps).entries()) {
    await expect(game).toHaveAttribute("data-round", String(round + 1));
    if (round === 2) {
      // One way found, then the page closes: the first way must still count.
      const [parts, jumps] = leaps.shift()!;
      await leap(page, parts, jumps);
      await expect(page.getByTestId("dolphin-leap-save")).toHaveAttribute("data-save-state", "saved");
      await page.reload();
      await expect(game).toHaveAttribute("data-round", "3");
      await expect(page.getByTestId("dolphin-leap-scene")).toHaveAttribute("data-fish-left", "1");
    }
    if (round === 5) {
      // 5/4 is close to both 1 and the fish: its label must stay where the dolphin landed.
      await leap(page, 4, 5);
      const place = async (id: string) => Number((await page.getByTestId(id).getAttribute("transform"))?.match(/translate\(([\d.]+)/)?.[1]);
      expect(await place("dolphin-leap-landing")).toBeGreaterThan(0);
      expect(await place("dolphin-leap-landing")).toBeCloseTo(await place("dolphin-leap-dolphin"), 1);
    }
    for (const [index, [parts, jumps]] of leaps.entries()) {
      await leap(page, parts, jumps);
      await expect(page.getByTestId("dolphin-leap-scene")).toHaveAttribute("data-fish-left", String(leaps.length - index - 1));
    }
    await page.getByTestId("dolphin-leap-go").click();
  }
  await expect(game).toHaveAttribute("data-round", "finale");
  await expect(page.getByTestId("dolphin-leap-save")).toHaveAttribute("data-save-state", "saved");

  const saved = await page.request.get(apiPath, { headers: { "X-MAIS-Expected-User-Id": userId } });
  expect((await saved.json() as { completedRounds: number[] }).completedRounds).toEqual([0, 1, 2, 3, 4, 5]);
  const otherChild = await page.request.get(apiPath, { headers: { "X-MAIS-Expected-User-Id": "another-child" } });
  expect(otherChild.status()).toBe(409);

  await page.reload();
  await expect(game.locator('nav [data-eaten="true"]')).toHaveCount(6);
});
