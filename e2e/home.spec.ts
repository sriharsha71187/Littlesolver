import { expect, test } from "@playwright/test";
import { noOverflow, watch } from "./helpers";

test("home page: the dot goes back on the i by dragging, tapping and keyboard", async ({ page }) => {
  const errs = watch(page);
  await page.goto("/");
  const dot = page.locator(".big-dot"), solved = page.getByText("That's how Figurd works.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Five new puzzle games every day");
  const a = (await page.locator(".big-ball").boundingBox())!, w = (await page.locator(".big-word").boundingBox())!;
  const k = w.width / 402, x = w.x + (95.97 - 4) * k, y = w.y + (18.7 + 34) * k;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 70, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByText("The i lost its dot.")).toBeVisible(); // dropped too far away: it goes back
  await page.waitForTimeout(600);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 70, { steps: 5 });
  await page.mouse.move(x + 5, y + 4, { steps: 4 });
  await page.mouse.up();
  await expect(solved).toBeVisible();
  await dot.focus();
  await page.keyboard.press("Enter"); // off again
  await expect(solved).toBeHidden();
  await page.waitForTimeout(700);
  await page.mouse.click(a.x + a.width / 2, a.y + a.height / 2); // a plain tap also solves it
  await expect(solved).toBeVisible();
  await noOverflow(page, "home page");
  expect(errs).toEqual([]);
});

test("home page: the jar can be played", async ({ page }) => {
  const errs = watch(page);
  await page.goto("/");
  await page.getByLabel("Your guess").fill("105");
  await page.getByRole("button", { name: "Lock it in" }).click();
  await expect(page.getByRole("heading", { name: "112 marbles" })).toBeVisible();
  await expect(page.getByText("You said 105. So close.")).toBeVisible();
  await page.getByRole("button", { name: "Guess again" }).click();
  await expect(page.getByLabel("Your guess")).toHaveValue("105");
  await noOverflow(page, "home page, jar played");
  expect(errs).toEqual([]);
});

test("home page: a guess made before the page has finished loading is kept", async ({ page }) => {
  let go = () => {};
  const held = new Promise<void>((r) => { go = r; });
  await page.route(/_next\/static\/.*\.js/, async (r) => { await held; await r.continue(); });
  await page.goto("/", { waitUntil: "commit" });
  await page.getByLabel("Your guess").fill("105");
  go();
  await expect(async () => {
    // Once a click has landed the button is gone, so only press it while it is still there.
    const lock = page.getByRole("button", { name: "Lock it in" });
    if (await lock.isVisible()) await lock.click({ timeout: 500 });
    await expect(page.getByRole("heading", { name: "112 marbles" })).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.getByText("You said 105. So close.")).toBeVisible();
});
