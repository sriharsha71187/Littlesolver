import { expect, test } from "@playwright/test";
import { GAMES } from "../src/lib/catalog";
import { deckOnScreen, finishButton, monkey, reacted, noOverflow, SOLVERS, textFits, watch, withProfile } from "./helpers";

// Every game in free play: opens, fits the screen, can be played to its finish without errors.
for (const g of GAMES) {
  test(`game: ${g.name}`, async ({ page }) => {
    const errs = watch(page);
    await withProfile(page);
    await page.goto("/play/games");
    // Web fonts swapping in re-wrap the long list and move the cards; a click mid-shift lands on empty space.
    await page.locator(".gl-hero").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole("button", { name: g.name, exact: true }).click();
    await expect(page.locator(".placard h2, .stage h2").first()).toBeVisible();
    await noOverflow(page, g.name);
    await deckOnScreen(page, g.name);
    await textFits(page, `${g.name}, start`);
    if (SOLVERS[g.id]) await SOLVERS[g.id](page);
    else {
      await monkey(page, 200, g.id.length * 7);
      expect(reacted.value, `${g.name}: nothing reacted to taps`).toBe(true);
    }
    if (SOLVERS[g.id]) await expect(finishButton(page), `${g.name}: solver didn't finish it`).toBeVisible({ timeout: 3000 });
    const finished = (await finishButton(page).count()) > 0;
    test.info().annotations.push({ type: "finished-by-bot", description: String(finished) });
    if (finished) {
      await textFits(page, `${g.name}, finish`);
      await finishButton(page).click();
      await expect(page.locator(".gl-hero")).toBeVisible();
      const n = await page.evaluate(() => JSON.parse(localStorage.getItem("littlesolver.results.v1") || "[]").length);
      expect(n).toBe(1);
    }
    expect(errs).toEqual([]);
  });
}

test("problem solving games award full points when solved cleanly", async ({ page }) => {
  await withProfile(page);
  await page.goto("/play/games");
  for (const id of Object.keys(SOLVERS)) {
    const g = GAMES.find((x) => x.id === id)!;
    await page.getByRole("button", { name: g.name, exact: true }).click();
    await SOLVERS[id](page);
    await expect(page.locator(".pts b")).toHaveText("+25");
    await finishButton(page).click();
  }
  await page.goto("/play/skills");
  await expect(page.locator(".sk-area").filter({ hasText: "Problem solving" })).toContainText("150 pts");
  await expect(page.locator(".sk-badges .got").filter({ hasText: "Problem solver" })).toBeVisible();
});
