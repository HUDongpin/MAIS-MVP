import { expect, test, type Page } from "@playwright/test";
import { uniqueSuffix } from "./helpers";

test.setTimeout(120_000);
test.describe.configure({ mode: "parallel" });

const message = (page: Page) => page.getByTestId("game-message");
const go = (page: Page) => page.getByTestId("game-go");

async function setNumber(page: Page, name: string, wanted: number, step: number, [less, more]: [string, string]) {
  const value = page.getByTestId(`game-${name}`);
  const box = page.getByRole("group").filter({ has: value }).last();
  for (let now = Number(await value.getAttribute("data-value")); now !== wanted; now += now < wanted ? step : -step) {
    await box.getByRole("button", { name: now < wanted ? more : less }).click();
  }
  await expect(value).toHaveAttribute("data-value", String(wanted));
}

/** Presses the big button, and waits until the game has answered. */
async function move(page: Page) {
  const before = await page.getByTestId("game-log").locator("li").count();
  await go(page).click();
  await expect(page.getByTestId("game-log").locator("li")).toHaveCount(Math.min(40, before + 1), { timeout: 15_000 });
  await expect(go(page)).not.toHaveAttribute("aria-disabled", "true");
}

async function finish(page: Page, id: string) {
  const game = page.getByTestId(`game-${id}`);
  await expect(game).toHaveAttribute("data-round", "finale");
  await expect(page.getByTestId("game-save")).toHaveAttribute("data-save-state", "saved");
  await page.reload();
  await expect(game.locator('nav [data-done="true"]')).toHaveCount(6);
}

/** Round 1 is played with every animation. Later rounds use reduced motion, to keep the test short. */
async function atRound(page: Page, id: string, round: number) {
  await page.emulateMedia({ reducedMotion: round > 1 ? "reduce" : "no-preference" });
  await expect(page.getByTestId(`game-${id}`)).toHaveAttribute("data-round", String(round));
}

test("a new student opens Fishing Master and Adventure Island from Practice, with nothing to unlock", async ({ page }, testInfo) => {
  const registered = await page.request.post("/api/auth/register", {
    data: {
      name: "Practice Games Student",
      username: `games-${uniqueSuffix(testInfo)}@example.test`,
      password: "start12345",
      grade: "P4",
      curriculumTrack: "HK",
      parentalConsent: { acknowledged: true, guardianName: "E2E Guardian", relationship: "parent" },
      language: "en",
      theme: "light"
    }
  });
  expect(registered.ok(), await registered.text()).toBeTruthy();

  await page.goto("/practice");
  await page.getByTestId("fishing-master-entry").click();
  await atRound(page, "fishing-master", 1);
  await page.goto("/practice");
  await page.getByTestId("adventure-island-entry").click();
  await atRound(page, "adventure-island", 1);
});

test("Fishing Master: a miss shows the fish left over, and every round can be won", async ({ page }) => {
  const cast = async (rows: number, columns: number) => {
    if (await page.getByRole("button", { name: "More rows" }).isEnabled()) await setNumber(page, "rows", rows, 1, ["Fewer rows", "More rows"]);
    await setNumber(page, "columns", columns, 1, ["Fewer holes", "More holes"]);
    await move(page);
  };
  await page.goto("/student/practice/games/fishing-master");
  await atRound(page, "fishing-master", 1);
  const net = page.getByTestId("fishing-net");
  const middle = async () => {
    const box = (await net.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  await expect(net).toHaveAttribute("data-at", "boat");
  await expect(page.getByTestId("fishing-school").locator("rect")).toHaveCount(12);
  const atBoat = await middle();
  await cast(2, 5);
  await expect(net).toHaveAttribute("data-at", "fish");
  const atFish = await middle();
  expect(Math.hypot(atFish.x - atBoat.x, atFish.y - atBoat.y), "the net is thrown from the boat to the fish").toBeGreaterThan(60);
  await expect(message(page)).toContainText("2 fish are still swimming");
  await expect(page.getByTestId("fishing-scene").locator('[data-caught="true"]')).toHaveCount(10);
  await cast(2, 7);
  await expect(page.getByTestId("fishing-empty-hole")).toHaveCount(2);

  const nets = [[[3, 4]], [[3, 6], [6, 3], [2, 9]], [[4, 7]], [[1, 11]], [[6, 6]], [[3, 8], [4, 6]]];
  for (const [round, casts] of nets.entries()) {
    await atRound(page, "fishing-master", round + 1);
    for (const [index, [rows, columns]] of casts.entries()) {
      await cast(rows, columns);
      if (round === 1 && index === 0) {
        // One way found, then the page closes: it must still count.
        await expect(message(page)).toContainText("The shape changed, but it is still 18 fish.");
        await expect(page.getByTestId("fishing-school-before").locator("rect")).toHaveCount(18);
        await page.reload();
        await atRound(page, "fishing-master", 2);
        await expect(page.getByTestId("game-way")).toHaveText("3 × 6");
      }
      if (round === 1 && index === 1) await expect(message(page)).toContainText("a net you already made");
      if (round === 5 && index === 0) await expect(message(page)).toContainText("22 meters of rope");
    }
    await go(page).click();
  }
  await finish(page, "fishing-master");
});

test("Adventure Island: swapped numbers are explained, and every treasure can be found", async ({ page }) => {
  const dig = async (x: number, y: number) => {
    await setNumber(page, "across", x, 1, ["One step left", "One step right"]);
    await setNumber(page, "up", y, 1, ["One step down", "One step up"]);
    await move(page);
    await expect(page.getByTestId("island-explorer")).toHaveAttribute("data-spot", `${x},${y}`);
  };
  await page.goto("/student/practice/games/adventure-island");
  const spots = [[[1, 1], [4, 3]], [[5, 2], [2, 5]], [[5, 3]], [[4, 2], [-4, 2]], [[-2, -2], [-3, -2]], [[3, 2], [3, 2], [-5, 2]]];
  const replies: Record<string, string> = {
    "0,0": "farther right", "1,0": "Across comes first", "3,0": "wrong side of camp", "4,0": "This hole is 2 steps", "5,1": "already emptied"
  };
  for (const [round, digs] of spots.entries()) {
    await atRound(page, "adventure-island", round + 1);
    for (const [index, [x, y]] of digs.entries()) {
      await dig(x, y);
      if (replies[`${round},${index}`]) await expect(message(page)).toContainText(replies[`${round},${index}`]);
    }
    await go(page).click();
  }
  await expect(page.getByTestId("island-chest")).toHaveCount(7);
  await finish(page, "adventure-island");
});

test("Mighty Tank Battle: the turret goes where it is turned, and every robot can be painted", async ({ page }) => {
  const fire = async (degrees: number, direction?: "Left" | "Right") => {
    if (direction) await page.getByRole("button", { name: direction === "Left" ? "↺ Left" : "Right ↻" }).click();
    await page.getByRole("slider").fill(String(degrees));
    // The turret is aimed while the turn is being chosen, before anything is fired.
    const start = await page.getByTestId("game-mighty-tank-battle").getAttribute("data-round") === "3" ? 40 : 0;
    await expect(page.getByTestId("tank-scene")).toHaveAttribute("data-turret", String(start + (direction === "Right" ? -degrees : degrees)));
    await move(page);
  };
  await page.goto("/games/mighty-tank-battle");
  const turns: Array<Array<[number, ("Left" | "Right")?]>> = [[[50], [60]], [[135]], [[130], [90]], [[145]], [[120, "Left"], [240, "Right"]], [[90], [45], [315], [135]]];
  const replies: Record<string, string> = {
    "0,0": "points at 50°. It stopped before", "2,0": "points at 170°. It went past", "5,0": "hit 4 of the 8", "5,2": "already found it"
  };
  for (const [round, shots] of turns.entries()) {
    await atRound(page, "mighty-tank-battle", round + 1);
    for (const [index, [degrees, direction]] of shots.entries()) {
      await fire(degrees, direction);
      if (replies[`${round},${index}`]) await expect(message(page)).toContainText(replies[`${round},${index}`]);
    }
    await go(page).click();
  }
  await finish(page, "mighty-tank-battle");
});

test("Virus Blaster: wrong order bounces off, luck is called luck, and every virus can be caught", async ({ page }) => {
  const blast = async (...beams: Array<[string, number]>) => {
    for (const [index, [name, amount]] of beams.entries()) {
      const box = page.getByRole("group").filter({ has: page.getByTestId(`game-amount-${index + 1}`) }).last();
      await box.getByRole("button", { name, exact: true }).click();
      await setNumber(page, `amount-${index + 1}`, amount, 1, ["Smaller number", "Bigger number"]);
    }
    await move(page);
  };
  await page.goto("/games/math-virus-blaster");
  const plans: Array<Array<Array<[string, number]>>> = [
    [[["take away", 4]], [["take away", 5]]],
    [[["divide by", 4]]],
    [[["divide by", 3], ["take away", 2]], [["take away", 9], ["take away", 1]], [["take away", 2], ["divide by", 3]]],
    [[["divide by", 3], ["take away", 2]], [["take away", 6], ["divide by", 3]]],
    [[["add", 1], ["divide by", 2]], [["take away", 3], ["multiply by", 2]]],
    [[["add", 3], ["divide by", 5]]]
  ];
  const replies: Record<string, string> = {
    "0,0": "8 + 5 = 13. But this virus has 12", "2,0": "can’t be split into 3 equal groups", "2,1": "by luck", "4,0": "5 cells can’t be cut into 2 equal parts", "2,2": "4 × 3 = 12, 12 + 2 = 14"
  };
  for (const [round, tries] of plans.entries()) {
    await atRound(page, "virus-blaster", round + 1);
    for (const [index, beams] of tries.entries()) {
      await blast(...beams);
      if (replies[`${round},${index}`]) await expect(message(page)).toContainText(replies[`${round},${index}`]);
    }
    await go(page).click();
  }
  await finish(page, "virus-blaster");
});

/** Plays like a child would: looks for touching tiles that make the target. */
async function findLink(page: Page, target: number, sign: "+" | "x", used: string[]) {
  const board = (await page.getByTestId("match-tile").evaluateAll((tiles) => tiles.map((tile) => Number((tile as HTMLElement).dataset.value))));
  const near = (cell: number) => [cell % 5 ? cell - 1 : -1, cell % 5 < 4 ? cell + 1 : -1, cell - 5, cell + 5].filter((next) => next >= 0 && next < 20);
  const queue = board.map((_, cell) => [cell]);
  const seen = new Set<string>();
  for (const link of queue) {
    const key = [...link].sort().join();
    if (seen.has(key)) continue;
    seen.add(key);
    const values = link.map((cell) => board[cell]);
    const result = values.reduce((total, value) => (sign === "+" ? total + value : total * value));
    if (link.length > 1 && result === target && !used.includes([...values].sort().join())) {
      used.push([...values].sort().join());
      return link;
    }
    if (result < target && link.length < 5) for (const next of new Set(link.flatMap(near))) if (!link.includes(next)) queue.push([...link, next]);
  }
  return null;
}

test("Math Match Quest: the tiles on screen are the tiles in play, and every target can be made", async ({ page }) => {
  await page.goto("/games/math-match-quest");
  await atRound(page, "math-match-quest", 1);
  const tiles = page.getByTestId("match-tile");
  await expect(tiles).toHaveCount(20);
  await expect(page.getByTestId("game-go")).toHaveAttribute("aria-disabled", "true");
  await tiles.nth(0).click();
  await tiles.nth(2).click();
  await expect(message(page)).toContainText("doesn’t touch");
  await tiles.nth(0).click();
  await expect(tiles.nth(0)).toHaveAttribute("aria-pressed", "false");

  const rounds: Array<[number, Array<"+" | "x">]> = [[10, ["+", "+", "+"]], [50, ["+", "+", "+"]], [24, ["x", "x", "x"]], [36, ["x", "x", "x"]], [8, ["+", "+", "+"]], [12, ["+", "x"]]];
  for (const [round, [target, signs]] of rounds.entries()) {
    await atRound(page, "math-match-quest", round + 1);
    const used: string[] = [];
    while (signs.length) {
      // In the last round either sign may come first, and the board always allows at least one.
      let sign = signs.shift()!;
      let link = await findLink(page, target, sign, used);
      if (!link && signs.length) {
        signs.push(sign);
        link = await findLink(page, target, sign = signs.shift()!, used);
      }
      for (const cell of link!) await tiles.nth(cell).click();
      if (round === 5) await page.getByRole("button", { name: sign === "+" ? "Add" : "Multiply", exact: true }).click();
      await go(page).click();
      await expect(message(page)).toContainText("Gulp!");
      await expect(page.locator('[data-testid="match-tile"][aria-pressed="true"]')).toHaveCount(0);
    }
    await go(page).click();
  }
  await finish(page, "math-match-quest");
});

test("students earn rewards once, for real moves only", async ({ page, playwright, baseURL }, testInfo) => {
  const register = async (name: string) => {
    const response = await page.request.post("/api/auth/register", {
      data: {
        name, username: `${name.toLowerCase()}-${uniqueSuffix(testInfo)}@example.test`, password: "start12345", grade: "P4", curriculumTrack: "HK",
        parentalConsent: { acknowledged: true, guardianName: "E2E Guardian", relationship: "parent" }, language: "en", theme: "light"
      }
    });
    expect(response.ok(), await response.text()).toBeTruthy();
    return (await response.json() as { user: { id: string } }).user.id;
  };
  const url = "/api/gamification/practice-games";
  const studentId = await register("Rewards");
  const headers = { "X-MAIS-Expected-User-Id": studentId };
  const totals = async () => {
    const { gamification } = await (await page.request.get("/api/gamification/summary")).json() as { gamification: { xp: number; rewardSummary: { available: number }; badges?: Array<{ id: string; earned: boolean }>; earnedBadges?: Array<{ id: string }> } };
    return { xp: gamification.xp, points: gamification.rewardSummary.available, badge: JSON.stringify(gamification.earnedBadges ?? []).includes("adventure-island-clear") };
  };
  const start = await totals();

  // The first creature, won on screen, with no practice round answered.
  await page.goto("/student/practice/games/fishing-master");
  await atRound(page, "fishing-master", 1);
  await expect(page.getByTestId("game-reward-count")).toHaveText("0 of 7");
  await setNumber(page, "rows", 3, 1, ["Fewer rows", "More rows"]);
  await setNumber(page, "columns", 4, 1, ["Fewer holes", "More holes"]);
  await move(page);
  await expect(page.getByTestId("game-reward-news")).toContainText("New: Small fish! +3 XP and +3 points.");
  await expect(page.getByTestId("game-reward-count")).toHaveText("1 of 7");
  await page.reload();
  await expect(page.getByTestId("game-reward-count")).toHaveText("1 of 7");
  expect(await totals()).toMatchObject({ xp: start.xp + 3, points: start.points + 3 });

  // Six treasures first, then the last one on screen.
  const treasures = [[0, 4, 3], [1, 2, 5], [2, 5, 3], [3, -4, 2], [4, -3, -2], [5, 3, 2]].map(([round, x, y]) => ({ round, move: { x, y } }));
  const six = await page.request.post(url, { headers, data: { game: "adventure-island", moves: treasures } });
  expect(six.ok(), await six.text()).toBeTruthy();
  expect(await totals()).toMatchObject({ xp: start.xp + 3, badge: false });
  await page.goto("/student/practice/games/adventure-island");
  await expect(page.getByTestId("game-reward-count")).toHaveText("6 of 7");
  await page.locator("nav button[data-done]").nth(5).click();
  await atRound(page, "adventure-island", 6);
  await setNumber(page, "across", -5, 1, ["One step left", "One step right"]);
  await setNumber(page, "up", 2, 1, ["One step down", "One step up"]);
  await move(page);
  await expect(page.getByTestId("game-reward-news")).toContainText("+35 XP and +35 points. You earned the Practice Quest Clear badge!");
  const end = { xp: start.xp + 38, points: start.points + 38, badge: true };
  expect(await totals()).toEqual(end);

  // Sending it all again pays nothing, and moves that do not win are refused.
  expect((await page.request.post(url, { headers, data: { game: "adventure-island", moves: treasures } })).ok()).toBeTruthy();
  for (const data of [
    { game: "fishing-master", moves: [{ round: 4, move: { rows: 6, columns: 7 } }] },
    { game: "fishing-master", moves: [] },
    { game: "fishing-master", moves: Array.from({ length: 21 }, () => ({ round: 0, move: { rows: 3, columns: 4 } })) },
    { game: "tank", moves: treasures }, { game: "adventure-island", moves: [null] }, {}
  ]) expect((await page.request.post(url, { headers, data })).status()).toBe(422);
  expect(await totals()).toEqual(end);

  // A tab left open by another child, or nobody signed in, earns nothing.
  const other = { headers: { "X-MAIS-Expected-User-Id": "another-child" } };
  expect((await page.request.get(`${url}?game=fishing-master`, other)).status()).toBe(409);
  const guest = await playwright.request.newContext({ baseURL });
  expect((await guest.post(url, { headers, data: { game: "fishing-master", moves: [{ round: 0, move: { rows: 3, columns: 4 } }] } })).status()).toBe(401);
  await guest.dispose();
});

test("two tabs that win while the connection is down both keep their rewards", async ({ page, context }, testInfo) => {
  const registered = await page.request.post("/api/auth/register", {
    data: {
      name: "Two Tabs", username: `tabs-${uniqueSuffix(testInfo)}@example.test`, password: "start12345", grade: "P4", curriculumTrack: "HK",
      parentalConsent: { acknowledged: true, guardianName: "E2E Guardian", relationship: "parent" }, language: "en", theme: "light"
    }
  });
  expect(registered.ok(), await registered.text()).toBeTruthy();
  const rewards = "**/api/gamification/practice-games";
  await context.route(rewards, (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));

  const open = async (tab: Page) => {
    await tab.emulateMedia({ reducedMotion: "reduce" });
    await tab.goto("/student/practice/games/fishing-master");
    await expect(tab.getByTestId("game-reward-count")).toHaveText("0 of 7");
  };
  const win = async (tab: Page, round: number, rows: number, columns: number) => {
    await tab.bringToFront();
    await tab.locator("nav button[data-done]").nth(round - 1).click();
    await expect(tab.getByTestId("game-fishing-master")).toHaveAttribute("data-round", String(round));
    await setNumber(tab, "rows", rows, 1, ["Fewer rows", "More rows"]);
    await setNumber(tab, "columns", columns, 1, ["Fewer holes", "More holes"]);
    await move(tab);
    await expect(tab.getByTestId("game-reward-news")).toContainText("safe on this device");
  };
  // Both tabs must load before either one wins, and neither may reload afterwards.
  const second = await context.newPage();
  await open(page);
  await open(second);
  await win(page, 5, 6, 6);
  await win(second, 4, 1, 11);
  await page.close();
  await second.close();

  await context.unroute(rewards);
  const later = await context.newPage();
  await later.goto("/student/practice/games/fishing-master");
  await expect(later.getByTestId("game-reward-count")).toHaveText("2 of 7");
  await expect(later.getByTestId("game-reward-news")).toContainText("Stingray");
  await expect(later.getByTestId("game-reward-news")).toContainText("Shark");
});
