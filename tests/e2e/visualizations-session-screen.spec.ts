import { expect, test, type Page } from "@playwright/test";
import { collectPageErrors, expectNoPageErrors, loginAsDemoStudentApi } from "./helpers";

const visualizationsPath = "/student/tools/visualizations";
const gate = '[data-session-verification-gate="true"]';

async function recordGates(page: Page) {
  const gates: string[] = [];
  await page.exposeFunction("recordSessionGate", (text: string) => { gates.push(text); });
  await page.addInitScript(() => {
    let last = "";
    new MutationObserver(() => {
      const element = document.querySelector<HTMLElement>('[data-session-verification-gate="true"]');
      const text = element ? `${element.dataset.sessionVerificationMode}: ${element.innerText}` : "";
      if (text && text !== last) {
        void (window as unknown as { recordSessionGate: (value: string) => void }).recordSessionGate(text);
      }
      last = text;
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  return gates;
}

function expectOnlyNeutralGates(gates: string[]) {
  expect(gates.length).toBeGreaterThan(0);
  for (const text of gates) {
    expect(text).toMatch(/^initial: /);
    expect(text).not.toMatch(/Refreshing your session|may have changed/i);
  }
}

test("returning to visualizations does not claim the account changed", async ({ page }) => {
  const pageErrors = collectPageErrors(page);
  await loginAsDemoStudentApi(page);
  const gates = await recordGates(page);
  await page.goto(visualizationsPath);
  await expect(page.locator('[data-mais-session-react-guard-ready="true"]')).toBeAttached();
  await expect(page.locator(gate)).toHaveCount(0, { timeout: 20_000 });
  const before = gates.length;

  // The account must still be hidden and checked; only the message changes.
  const check = page.waitForResponse((response) => response.url().includes("/api/auth/session-state"));
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  expect((await check).status()).toBe(200);
  await expect(page.locator(gate)).toHaveCount(0);
  await expect.poll(() => gates.length).toBeGreaterThan(before);
  expectOnlyNeutralGates(gates);
  expectNoPageErrors(pageErrors);
});

test("a rejected background request on visualizations recovers by itself", async ({ page }) => {
  await loginAsDemoStudentApi(page);
  const gates = await recordGates(page);
  let rejected = 0;
  await page.route("**/api/mistakes", async (route) => {
    rejected += 1;
    await route.fulfill({ status: 401, json: { code: "authority-actor-rejected" } });
  });
  await page.goto(visualizationsPath);
  // Rejected again after the recheck confirms the account, then left alone.
  await expect.poll(() => rejected, { timeout: 30_000 }).toBeGreaterThanOrEqual(2);
  await page.waitForTimeout(2_000);
  await expect(page.locator(gate)).toHaveCount(0);
  expect(rejected, "a persistent rejection must not loop").toBeLessThanOrEqual(4);
  expect(new URL(page.url()).pathname).toBe(visualizationsPath);
  expectOnlyNeutralGates(gates);
});
