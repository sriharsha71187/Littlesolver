import { expect, test, type Page } from "@playwright/test";
import { noOverflow, watch, withProfile } from "./helpers";

async function passGate(page: Page) {
  const q = await page.locator("label[for=gate]").innerText();
  const [a, b] = q.match(/\d+/g)!.map(Number);
  await page.fill("#gate", String(a * b));
  await page.getByRole("button", { name: "Continue" }).click();
}

test("family sync links two devices and shares progress", async ({ page, browser }) => {
  const errs = watch(page);
  await withProfile(page, { "littlesolver.results.v1": [{ t: "2026-12-10", game: "bus", area: "solve", good: true, clues: 0, level: 3 }] });
  await page.goto("/play/sync");
  await page.fill("#gate", "1");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Not quite")).toBeVisible();
  await passGate(page);
  await page.getByRole("button", { name: "Turn on sync" }).click();
  await expect(page.locator(".famcode span")).toHaveCount(4);
  await noOverflow(page, "sync on");
  const code = (await page.locator(".famcode span").allInnerTexts()).join("-");

  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto("/play/sync");
  await passGate(p2);
  await p2.fill("#code", code.toUpperCase().replace(/-/g, " "));
  await p2.getByRole("button", { name: "Join" }).click();
  await expect(p2.locator(".devs li")).toHaveCount(2);
  const prof = await p2.evaluate(() => JSON.parse(localStorage.getItem("littlesolver.profile.v1") || "null"));
  expect(prof?.name).toBe("Tester");
  const res = await p2.evaluate(() => JSON.parse(localStorage.getItem("littlesolver.results.v1") || "[]").length);
  expect(res).toBe(1);

  // a wrong code is refused
  const third = await browser.newContext();
  const p3 = await third.newPage();
  await p3.goto("/play/sync");
  await passGate(p3);
  await p3.fill("#code", "wrong-words-here-0000");
  await p3.getByRole("button", { name: "Join" }).click();
  await expect(p3.getByText(/didn't match/)).toBeVisible();

  // remove the second device, then delete the synced copy
  await page.reload();
  await expect(page.locator(".devs li")).toHaveCount(2);
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.locator(".devs li")).toHaveCount(1);
  await page.getByRole("button", { name: "Delete the synced copy" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByRole("button", { name: "Turn on sync" })).toBeVisible();
  expect(errs).toEqual([]);
  await other.close(); await third.close();
});
