import { test, expect } from "@playwright/test";
import { withProfile } from "./helpers";

const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString("en-CA"); };

test("days played counts every day and a missed day takes nothing away", async ({ page }) => {
  await withProfile(page);
  await page.addInitScript((log) => localStorage.setItem("littlesolver.log.v1", log),
    JSON.stringify([9, 8, 4].map((n) => ({ date: day(n), explained: 0, complete: n === 9, games: ["jar"] }))));
  await page.goto("/play");
  await expect(page.locator(".streak")).toHaveText(/3\s*days played/);
});

test("the website makes no claims the app doesn't keep, and has a share picture", async ({ page, request }) => {
  for (const path of ["/", "/how-it-works", "/parents", "/pricing", "/privacy"]) {
    await page.goto(path);
    await expect(page.locator("body")).not.toContainText(/No scores|own words, after every game|Placeholder|littlesolver\.app/i);
  }
  await page.goto("/");
  const url = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(url).toBe("https://www.figurd.app/site/share.png");
  expect((await request.get("/site/share.png")).ok()).toBe(true);
});
