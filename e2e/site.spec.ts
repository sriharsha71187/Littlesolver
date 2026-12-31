import { expect, test } from "@playwright/test";
import { deckOnScreen, noOverflow, watch } from "./helpers";

for (const path of ["/", "/how-it-works", "/parents", "/pricing", "/privacy"]) {
  test(`website ${path} loads cleanly`, async ({ page }) => {
    const errs = watch(page);
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1, h2").first()).toBeVisible();
    await noOverflow(page, path);
    // Pictures further down load only when they come near the screen, so bring each one into view first.
    for (const img of await page.locator("img:visible").all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), `broken image on ${path}`).toBe(true);
    }
    expect(errs).toEqual([]);
  });
}

test("PWA manifest, icons and service worker are served", async ({ request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.start_url).toBe("/play");
  for (const i of m.icons) expect((await request.get(i.src)).status()).toBe(200);
  expect((await request.get("/sw.js")).status()).toBe(200);
  expect((await request.get("/offline.html")).status()).toBe(200);
});

test("first-time welcome leads to the home screen", async ({ page }) => {
  const errs = watch(page);
  await page.goto("/play");
  await page.locator("button.push").waitFor();
  await deckOnScreen(page, "welcome doors");
  for (let i = 0; i < 12 && !(await page.locator("input").count()); i++) {
    const btn = page.locator("button.go:visible, button.push:visible").first();
    if (await btn.count()) await btn.click(); else break;
    await page.waitForTimeout(200);
  }
  await page.locator("input").first().fill("Comet");
  await noOverflow(page, "welcome");
  // pick a badge and age, then carry on until home appears
  for (let i = 0; i < 10 && !(await page.locator(".today").count()); i++) {
    const badge = page.locator(".bdg").first(); if (await badge.count() && i === 0) await badge.click();
    const age = page.locator(".ages button").nth(2); if (await age.count() && i === 0) await age.click();
    const next = page.locator(".deck button.go:not([disabled]):visible, button.go:not([disabled]):visible").last();
    if (await next.count()) await next.click();
    await page.waitForTimeout(250);
  }
  await expect(page.getByText("Hi, Comet")).toBeVisible();
  await deckOnScreen(page, "home");
  await noOverflow(page, "home");
  expect(errs).toEqual([]);
});
