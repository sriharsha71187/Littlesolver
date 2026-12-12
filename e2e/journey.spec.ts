import { expect, test } from "@playwright/test";
import { GAME } from "../src/lib/catalog";
import { buildDay, GALLERY_STRAND, startLevels, type Levels } from "../src/lib/daily";
import { isNewGame, makeGame } from "../src/lib/games";
import { REAL_SOLVERS } from "./real-solvers";
import { deckOnScreen, finishButton, monkey, noOverflow, PROFILE, SOLVERS, watch, withProfile } from "./helpers";

// A whole day: front desk, all three rooms, exit passport, then streak, skills and the visitor log.
for (const date of ["2026-12-15", "2026-12-17", "2026-12-19"]) {
  test(`daily visit on ${date}`, async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watch(page);
    await page.clock.setFixedTime(new Date(`${date}T10:00:00`));
    await withProfile(page);
    await page.goto("/play");
    await page.getByRole("button", { name: "Enter" }).click();
    await expect(page.locator(".fp")).toBeVisible();
    await noOverflow(page, "floor plan");
    const levels = { ...startLevels(PROFILE.age), ...PROFILE.levels } as Levels;
    const day = buildDay(date, levels);
    for (let room = 0; room < 3; room++) {
      await page.locator(".room.open").click();
      const g = day.order[room], id = day.picks[g];
      const name = GAME[id]?.name ?? id;
      await deckOnScreen(page, name);
      if (REAL_SOLVERS[id] && isNewGame(id)) await REAL_SOLVERS[id](page, makeGame(id, `${date}:${id}`, levels[GALLERY_STRAND[g]]));
      else if (SOLVERS[id]) await SOLVERS[id](page); else for (let seed = 1; seed <= 4 && !(await finishButton(page).count()); seed++) await monkey(page, 200, room * 10 + seed);
      await expect(finishButton(page), `room ${room + 1} (${name}) couldn't be finished`).toBeVisible({ timeout: 3000 });
      await finishButton(page).click();
    }
    await page.locator(".room.open").click();
    await expect(page.getByText(/Passport, visit/)).toBeVisible();
    await page.getByRole("button", { name: /gift shop/ }).click();
    await expect(page.getByText(/Souvenir:/)).toBeVisible();
    await page.getByRole("button", { name: "Back to the front desk" }).click();
    await expect(page.locator(".streak b")).toHaveText("1");
    await expect(page.getByText("Visited")).toBeVisible();
    await page.goto("/play/skills");
    await expect(page.locator(".sk-hero p")).toContainText("skill points");
    await noOverflow(page, "skills");
    await page.goto("/play/parent");
    await expect(page.locator(".kpis b").first()).toHaveText("3");
    await noOverflow(page, "visitor log");
    expect(errs).toEqual([]);
  });
}

test("settings: levels change and erase clears the device", async ({ page }) => {
  await withProfile(page);
  await page.goto("/play/settings");
  await noOverflow(page, "settings");
  await page.getByRole("button", { name: /^Harder Problem solving/ }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByRole("button", { name: /Erase all LittleSolver data/ }).click();
  await page.getByRole("button", { name: "Yes, erase everything" }).click();
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("littlesolver.") && k !== "littlesolver.device"));
  expect(left).toEqual([]);
});
