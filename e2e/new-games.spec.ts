import { expect, test } from "@playwright/test";
import { GAME } from "../src/lib/catalog";
import { makeGame } from "../src/lib/games";
import { finishButton, textFits, watch, withProfile } from "./helpers";
import { NEW_SOLVERS } from "./new-solvers";

// Each new Problem solving and AI game, played to a clean finish in free play at two levels.
// Math.random is pinned so the page's free-play seed is known and the puzzle can be rebuilt here.
const date = new Date(Date.UTC(2026, 0, 1) + Math.floor(0.5 * 1500) * 86400000).toISOString().slice(0, 10);
for (const [k, id] of Object.keys(NEW_SOLVERS).entries()) {
  for (const level of [1 + (k % 3), 3 + (k % 3)]) {
    test(`solve ${GAME[id].name} at level ${level}`, async ({ page }) => {
      const errs = watch(page);
      await page.addInitScript(() => { Math.random = () => 0.5; });
      await withProfile(page);
      await page.evaluate((lv) => {
        const p = JSON.parse(localStorage.getItem("littlesolver.profile.v1")!);
        p.levels = Object.fromEntries(["solve", "estimate", "number", "logic", "space", "memory", "attention", "world", "ai", "money", "data", "fair", "build", "fake", "challenge"].map((s) => [s, lv]));
        localStorage.setItem("littlesolver.profile.v1", JSON.stringify(p));
      }, level);
      await page.goto("/play/games");
      await page.getByRole("button", { name: GAME[id].name, exact: true }).click();
      await NEW_SOLVERS[id](page, makeGame(id as never, `free:${date}:0`, level));
      await expect(finishButton(page), `${id} L${level}: not finished`).toBeVisible({ timeout: 3000 });
      await expect(page.locator(".pts b")).toHaveText("+25");
      await textFits(page, `${GAME[id].name}, finish`);
      expect(errs).toEqual([]);
    });
  }
}
