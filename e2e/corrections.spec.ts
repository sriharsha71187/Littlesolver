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
    await expect(page.locator("body")).not.toContainText(/No scores|own words, after every game|Placeholder|early access|littlesolver\.app/i);
  }
  await page.goto("/");
  const url = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(url).toBe("https://www.figurd.app/site/share.png");
  expect((await request.get("/site/share.png")).ok()).toBe(true);
});

test("the website shows every science lab and links to Google Play", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".s-labs li")).toHaveCount(3);
  await expect(page.locator(".big .s-store")).toHaveAttribute("href", /play\.google\.com\/store\/apps\/details\?id=app\.littlesolver$/);
  await page.goto("/how-it-works#science");
  await expect(page.locator(".s-labs li")).toHaveCount(25);
  await expect(page.locator("body")).not.toContainText(/early access/i);
});
