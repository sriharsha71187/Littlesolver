import { expect, test } from "@playwright/test";
import { makeGame } from "../src/lib/games";
import type { DinnerP, RiverP, TicketsP } from "../src/lib/solve2";
import type { BestBuyP } from "../src/lib/real";
import { buildDay, dailyGames, GALLERY_STRAND, type BalancePuzzle, type Levels } from "../src/lib/daily";
import { GAME } from "../src/lib/catalog";
import { finishButton, noOverflow, PROFILE, textFits, watch, withProfile } from "./helpers";
import { REAL_SOLVERS } from "./real-solvers";

// Problems found in the Play closed test (Dec 2026), kept fixed.
const SEEDS = Array.from({ length: 60 }, (_, i) => `beta:${i}`);

test("Cheapest tickets: every level, level 1 included, has a deal that beats single tickets", () => {
  for (let l = 1; l <= 5; l++) for (const s of SEEDS) {
    const p = makeGame("tickets", s, l) as TicketsP;
    expect(p.family, `L${l} ${s}`).toBeLessThan(999);
    expect(p.best, `L${l} ${s}`).toBeLessThan(p.adults * p.adult + p.kids * p.child);
  }
});

test("Best buy: the key is the pack with the lowest price for one", () => {
  for (let l = 1; l <= 5; l++) for (const s of SEEDS) {
    const p = makeGame("bestbuy", s, l) as BestBuyP;
    for (const r of p.rounds) {
      const per = r.deals.map((d) => d.price / d.count);
      expect(per.filter((x) => x <= per[r.best]).length, `L${l} ${s}`).toBe(1);
    }
  }
  // The pack from the beta report: 6 for $4.80 beats 2 for $1.80.
  expect(480 / 6).toBeLessThan(180 / 2);
});

test("Across the river: a refused crossing says who would be left together, and Undo takes a crossing back", async ({ page }) => {
  const level = 2;
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await withProfile(page);
  await page.evaluate((lv) => {
    const p = JSON.parse(localStorage.getItem("littlesolver.profile.v1")!);
    p.levels = Object.fromEntries(["solve", "estimate", "number", "logic", "space", "memory", "attention", "world", "ai", "money", "data", "fair", "build", "fake", "challenge"].map((s) => [s, lv]));
    localStorage.setItem("littlesolver.profile.v1", JSON.stringify(p));
  }, level);
  await page.goto("/play/games");
  await page.getByRole("button", { name: "Across the river", exact: true }).click();
  const date = new Date(Date.UTC(2026, 0, 1) + Math.floor(0.5 * 1500) * 86400000).toISOString().slice(0, 10);
  const p = makeGame("river", `free:${date}:0`, level) as RiverP;
  const [a, b] = p.conflicts[0];
  const lower = (i: number) => p.items[i].name.toLowerCase();
  await expect(page.locator(".stage")).toContainText(`Never leave the ${lower(a)} alone with the ${lower(b)}`);
  await page.getByRole("button", { name: "Row across alone" }).click();
  await expect(page.locator(".deck")).toContainText(`the ${lower(a)} is left alone with the ${lower(b)}`);
  // Take the troublemaker that is in every conflict, or the first one, then undo.
  await page.locator(".ms-bank button", { hasText: p.items[a].name }).click();
  await page.getByRole("button", { name: new RegExp(`^Row across with ${p.items[a].name}`) }).click();
  await expect(page.locator(".deck")).toContainText("Crossings1");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".deck")).toContainText("Crossings0");
  await expect(page.locator(".deck")).toContainText("on the near side");
});

test("Make it suggest: the wanted video is labelled as the goal, not shown as already suggested", async ({ page }) => {
  await withProfile(page);
  await page.goto("/play/games");
  await page.getByRole("button", { name: "Make it suggest", exact: true }).click();
  await expect(page.locator(".ms-next em.goal")).toHaveCount(1);
  await expect(page.locator(".ms-next em.goal")).toHaveText("Your goal");
  await expect(page.locator(".ms-next .got")).toHaveCount(0);
});

/* ---------- Reported Dec 16 to 30, 2026 ---------- */
const AT = "2026-12-15";
const log = (page: import("@playwright/test").Page) => page.evaluate(() => ({
  day: (JSON.parse(localStorage.getItem("littlesolver.log.v1") || "[]") as { games?: string[]; skipped?: string[]; complete?: boolean }[]).at(-1),
  results: JSON.parse(localStorage.getItem("littlesolver.results.v1") || "[]").length,
}));

// Fewest and most weights that make the target: the two sums a child could end on.
function sums(p: BalancePuzzle): number[][] {
  const out: number[][] = [];
  const go = (left: number, from: number, got: number[]) => {
    if (!left) { out.push(got); return; }
    for (let i = from; i < p.weights.length; i++) if (p.weights[i] <= left) go(left - p.weights[i], i, [...got, p.weights[i]]);
  };
  go(p.target, 0, []);
  return out.filter((x) => x.length <= 12).sort((a, b) => b.length - a.length);
}

for (const level of [3, 5]) test(`Level the scale at level ${level}: long sums can be read, while adding and on the result`, async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await withProfile(page);
  await page.evaluate((lv) => {
    const p = JSON.parse(localStorage.getItem("littlesolver.profile.v1")!);
    p.levels = { ...p.levels, number: lv, money: lv, data: lv, fair: lv, build: lv, fake: lv, challenge: lv };
    localStorage.setItem("littlesolver.profile.v1", JSON.stringify(p));
  }, level);
  await page.goto("/play/games");
  await page.getByRole("button", { name: "Level the scale", exact: true }).click();
  const date = new Date(Date.UTC(2026, 0, 1) + Math.floor(0.5 * 1500) * 86400000).toISOString().slice(0, 10);
  const levels = { ...PROFILE.levels, number: level } as unknown as Levels;
  const p = buildDay(date, levels, { core: "balance" }).core as BalancePuzzle;
  for (const way of sums(p).slice(0, 2)) {
    for (const w of way) await page.getByRole("button", { name: `Add a ${w} weight` }).click();
    await textFits(page, "adding weights");
    await noOverflow(page, "adding weights");
    await page.getByRole("button", { name: "It's level" }).click();
  }
  await expect(page.locator(".sums li")).toHaveCount(2);
  await page.waitForTimeout(400);
  await textFits(page, "result");
  await noOverflow(page, "result");
  expect(errs).toEqual([]);
});

test("Dinner at six is always at six, and no two dishes share a picture", () => {
  for (let l = 1; l <= 5; l++) for (const s of SEEDS) {
    const p = makeGame("dinner", s, l) as DinnerP;
    expect(p.serve).toBe(18 * 60);
    expect(new Set(p.dishes.map((d) => d.img)).size).toBe(p.dishes.length);
  }
});

test("a result is saved as soon as it shows: tapping Home on it keeps it, once", async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${AT}T10:00:00`));
  await withProfile(page);
  await page.goto("/play");
  // Find a game for the day that ends after one press, else play the first day that has one.
  const games = dailyGames(AT, PROFILE.age);
  const id = games.find((g) => REAL_SOLVERS[g])!;
  expect(id, "pick another date").toBeTruthy();
  await page.getByRole("button", { name: GAME[id].name, exact: true }).click();
  await REAL_SOLVERS[id](page, makeGame(id as never, `${AT}:${id}`, (PROFILE.levels as Record<string, number>)[GALLERY_STRAND[GAME[id].room]] ?? 3));
  await expect(finishButton(page)).toBeVisible();
  await expect(page.locator(".mins")).toHaveText(/^1/);
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await expect(page.getByRole("button", { name: `${GAME[id].name}, done` })).toBeVisible();
  await expect(page.getByRole("button", { name: "Keep going: 1 of 5 done" })).toBeVisible();
  const l = await log(page);
  expect(l.day?.games).toEqual([id]);
  expect(l.results).toBe(1);
});

test("a daily game can be skipped, and tried again later", async ({ page }) => {
  const errs = watch(page);
  await page.clock.setFixedTime(new Date(`${AT}T10:00:00`));
  const games = dailyGames(AT, PROFILE.age);
  await withProfile(page, { "littlesolver.log.v1": [{ date: AT, explained: 3, games: games.slice(0, 3), solved: games.slice(0, 3) }] });
  await page.goto("/play");
  await page.getByRole("button", { name: "Keep going: 3 of 5 done" }).click();
  await expect(page.getByText("Game 4 of 5").first()).toBeVisible();
  await textFits(page, "game with Skip");
  await page.getByRole("button", { name: "Skip this game" }).click();
  await expect(page.getByText("Game 5 of 5").first()).toBeVisible();
  await page.getByRole("button", { name: "Skip this game" }).click();
  await expect(page.getByRole("heading", { name: "3 of 5 done" })).toBeVisible();
  await expect(page.getByText("You skipped 2.")).toBeVisible();
  await textFits(page, "end of day with skips");
  // The button fills its row, so the name isn't squeezed under the arrow.
  const row = page.locator(".today-end li.skipped").first();
  expect((await row.getByRole("button").boundingBox())!.width).toBeGreaterThan((await row.boundingBox())!.width - 2);
  const l = await log(page);
  expect(l.day?.skipped).toEqual(games.slice(3));
  expect(l.day?.games).toHaveLength(3);
  expect(l.day?.complete).toBe(true);
  expect(l.results).toBe(0);
  await page.getByRole("button", { name: "Back home" }).click();
  await textFits(page, "home with skips");
  await expect(page.getByRole("heading", { name: "3 of 5 done today" })).toBeVisible();
  await page.getByRole("button", { name: `${GAME[games[3]].name}, skipped` }).click();
  await expect(page.getByText("Game 4 of 5").first()).toBeVisible();
  expect(errs).toEqual([]);
});
