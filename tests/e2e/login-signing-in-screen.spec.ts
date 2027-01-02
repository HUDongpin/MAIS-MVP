import { expect, test, type Page } from "@playwright/test";
import { collectPageErrors, demoStudent, expectNoPageErrors } from "./helpers";

type Gate = { mode: string; text: string; retry: boolean };

const destination = "/dashboard?from=sign-in-test";

// Locators wait for a pending navigation to finish, so they cannot inspect the
// outgoing login page while its destination is held. Record from inside instead.
async function openLogin(page: Page, { clickRetry }: { clickRetry: boolean }) {
  const gates: Gate[] = [];
  const documents: string[] = [];
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
    // Never leave a held request behind if the test stops early.
    setTimeout(resolve, 45_000);
  });

  await page.exposeFunction("recordLoginGate", (gate: Gate) => { gates.push(gate); });
  await page.addInitScript((shouldClickRetry) => {
    let last = "";
    const inspect = () => {
      if (location.pathname !== "/login") return;
      const gate = document.querySelector<HTMLElement>('[data-session-verification-gate="true"]');
      if (!gate) return;
      const button = gate.querySelector("button");
      const entry = {
        mode: gate.dataset.sessionVerificationMode ?? "",
        text: gate.innerText,
        retry: Boolean(button)
      };
      if (JSON.stringify(entry) === last) return;
      last = JSON.stringify(entry);
      void (window as unknown as { recordLoginGate: (gate: unknown) => void }).recordLoginGate(entry);
      if (shouldClickRetry) {
        if (button) setTimeout(() => button.click(), 0);
      } else {
        setTimeout(() => {
          window.dispatchEvent(new Event("blur"));
          window.dispatchEvent(new Event("focus"));
        }, 0);
      }
    };
    new MutationObserver(inspect).observe(document, { childList: true, subtree: true, characterData: true });
  }, clickRetry);

  await page.goto(`/login?next=${encodeURIComponent(destination)}`);
  await expect(page.locator('[data-mais-session-react-guard-ready="true"]')).toBeAttached();

  // Hold only the first destination request. A retry goes straight through.
  await page.route("**/*", async (route) => {
    const request = route.request();
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      const url = new URL(request.url());
      documents.push(url.pathname + url.search);
      if (documents.length === 1) await held;
    }
    await route.continue().catch(() => undefined);
  });

  const form = page.locator("form").filter({ has: page.locator('[name="password"]') });
  await form.locator('[name="username"]').fill(demoStudent.username);
  await form.locator('[name="password"]').fill(demoStudent.password);
  await form.locator('button[type="submit"]').click({ noWaitAfter: true });
  try {
    await expect.poll(() => documents.length, { timeout: 20_000 }).toBe(1);
  } catch (error) {
    release();
    throw error;
  }
  return { documents, gates, release };
}

test("a normal login says it is signing in and survives a tab switch", async ({ page }) => {
  const pageErrors = collectPageErrors(page);
  const { documents, gates, release } = await openLogin(page, { clickRetry: false });
  try {
    await expect.poll(() => gates.length).toBeGreaterThan(0);
    // The recorder switches tabs once the gate shows. Allow a check to start.
    await page.waitForTimeout(1_500);
    expect(documents, "switching tabs must not reload /login").toEqual([destination]);
  } finally {
    release();
  }

  await page.waitForURL((url) => url.pathname === "/dashboard");
  await expect(page.locator('[data-session-verification-gate="true"]')).toHaveCount(0);
  expect(documents).toEqual([destination]);
  for (const gate of gates) {
    expect(gate.mode).toBe("signing-in");
    expect(gate.text).not.toMatch(/Refreshing your session|may have changed/i);
    expect(gate.retry).toBe(false);
  }
  expect(gates[0]?.text).toMatch(/Signing you in|正在登入|正在登录/);
  expectNoPageErrors(pageErrors);
});

test("retrying a stalled login continues to the chosen page", async ({ page }) => {
  const { documents, gates, release } = await openLogin(page, { clickRetry: true });
  try {
    await page.waitForURL((url) => url.pathname === "/dashboard", { timeout: 40_000 });
    await expect(page.locator('[data-session-verification-gate="true"]')).toHaveCount(0);
  } finally {
    release();
  }
  expect(gates[0]?.retry, "the retry must wait for a stall").toBe(false);
  expect(gates.some((gate) => gate.retry)).toBe(true);
  expect(documents, "retry must not go back to /login").toEqual([destination, destination]);
});
