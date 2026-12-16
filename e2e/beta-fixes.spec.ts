import { expect, test } from "@playwright/test";
import { makeGame } from "../src/lib/games";
import type { RiverP, TicketsP } from "../src/lib/solve2";
import type { BestBuyP } from "../src/lib/real";
import { withProfile } from "./helpers";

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
