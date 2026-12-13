import { expect, test } from "@playwright/test";
import { buildDay, dayNumber, GALLERY_STRAND, startLevels, type Levels } from "../src/lib/daily";
import { GAME } from "../src/lib/catalog";
import { isNewGame, makeGame } from "../src/lib/games";
import { finishButton, PROFILE, textFits, watch, withProfile } from "./helpers";
import { REAL_SOLVERS } from "./real-solvers";

// Each real-world game that needs exact answers, played to the end as the first room of a real day,
// at two different levels, so every level's puzzle is shown to be solvable through the screen.
const iso = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10);
for (const [k, id] of Object.keys(REAL_SOLVERS).entries()) {
  for (const level of [1 + (k % 3), 3 + (k % 3)]) {
    test(`solve ${GAME[id].name} at level ${level}`, async ({ page }) => {
      const room = GAME[id].room;
      const levels = { ...startLevels(PROFILE.age), ...PROFILE.levels, [GALLERY_STRAND[room]]: level } as Levels;
      let date = "";
      for (let n = dayNumber("2026-12-13"); n < dayNumber("2026-12-13") + 4000 && !date; n++) {
        const d = buildDay(iso(n), levels);
        if (d.order[0] === room && d.picks[room] === id) date = iso(n);
      }
      test.skip(!date, "game never opens a day");
      const errs = watch(page);
      await page.clock.setFixedTime(new Date(`${date}T10:00:00`));
      await withProfile(page);
      await page.evaluate((lv) => { const p = JSON.parse(localStorage.getItem("littlesolver.profile.v1")!); p.levels = lv; localStorage.setItem("littlesolver.profile.v1", JSON.stringify(p)); }, levels);
      await page.goto("/play");
      await page.getByRole("button", { name: "Enter" }).click();
      await page.locator(".room.open").click();
      if (!isNewGame(id)) throw new Error(id);
      await REAL_SOLVERS[id](page, makeGame(id, `${date}:${id}`, level));
      await expect(finishButton(page), `${id} L${level} on ${date}: not finished`).toBeVisible({ timeout: 3000 });
      await expect(page.locator(".pts b")).toHaveText("+25");
      await textFits(page, `${GAME[id].name}, finish`);
      expect(errs).toEqual([]);
    });
  }
}
