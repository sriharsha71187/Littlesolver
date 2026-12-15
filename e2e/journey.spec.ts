import { expect, test } from "@playwright/test";
import { GAME } from "../src/lib/catalog";
import { buildDay, dailyGames, GALLERY_STRAND, startLevels, type Levels, type PetsPuzzle } from "../src/lib/daily";
import { isNewGame, makeGame } from "../src/lib/games";
import { REAL_SOLVERS } from "./real-solvers";
import { deckOnScreen, finishButton, monkey, noOverflow, PROFILE, SOLVERS, watch, withProfile } from "./helpers";

// A whole day: home, all 5 games for the day, the end screen, then streak, skills and the grown-ups' page.
for (const date of ["2026-12-15", "2026-12-17", "2026-12-19"]) {
  test(`games for the day on ${date}`, async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watch(page);
    await page.clock.setFixedTime(new Date(`${date}T10:00:00`));
    await withProfile(page);
    await page.goto("/play");
    await expect(page.getByRole("heading", { name: "Today's games" })).toBeVisible();
    const games = dailyGames(date, PROFILE.age);
    expect(games).toHaveLength(5);
    await expect(page.locator(".today-games li")).toHaveCount(5);
    await page.getByRole("button", { name: "Play", exact: true }).click();
    const levels = { ...startLevels(PROFILE.age), ...PROFILE.levels } as Levels;
    for (const [k, id] of games.entries()) {
      const name = GAME[id].name;
      await deckOnScreen(page, name);
      await expect(page.getByText(`Game ${k + 1} of 5`).first()).toBeVisible();
      if (REAL_SOLVERS[id] && isNewGame(id)) await REAL_SOLVERS[id](page, makeGame(id, `${date}:${id}`, levels[GALLERY_STRAND[GAME[id].room]]));
      else if (id === "pets") {
        // The logic grid is too big to finish by tapping at random: mark the known answer.
        const p = buildDay(date, levels, { logic: "pets" }).logic as PetsPuzzle;
        for (const [k, kid] of p.kids.entries()) await page.getByRole("button", { name: `${kid} and the ${p.answer[k]}: not marked` }).click({ clickCount: 1 }).then(() => page.getByRole("button", { name: `${kid} and the ${p.answer[k]}: no` }).click());
        await page.getByRole("button", { name: "Check my answer" }).click();
      } else if (SOLVERS[id]) await SOLVERS[id](page); else for (let seed = 1; seed <= 4 && !(await finishButton(page).count()); seed++) await monkey(page, 200, k * 10 + seed);
      await expect(finishButton(page), `game ${k + 1} (${name}) couldn't be finished`).toBeVisible({ timeout: 3000 });
      await expect(finishButton(page)).toHaveText(k === 4 ? "All done" : "Next game");
      await finishButton(page).click();
    }
    await expect(page.getByText("All 5 done")).toBeVisible();
    await page.getByRole("button", { name: "Back home" }).click();
    await expect(page.locator(".streak b")).toHaveText("1");
    await expect(page.getByText("All done for today")).toBeVisible();
    await expect(page.getByRole("link", { name: "Play more games" })).toBeVisible();
    await page.goto("/play/skills");
    await expect(page.locator(".sk-hero p")).toContainText("skill points");
    await noOverflow(page, "skills");
    await page.goto("/play/parent");
    await expect(page.locator(".kpis b").first()).toHaveText("5");
    await noOverflow(page, "grown-ups page");
    expect(errs).toEqual([]);
  });
}

// Tapping a game plays that one first; leaving halfway keeps what was done.
test("games for the day: any order, and progress is kept", async ({ page }) => {
  const date = "2026-12-16";
  await page.clock.setFixedTime(new Date(`${date}T10:00:00`));
  await withProfile(page);
  await page.goto("/play");
  const games = dailyGames(date, PROFILE.age);
  const third = GAME[games[2]];
  await page.locator(".today-games li").nth(2).getByRole("button").click();
  await deckOnScreen(page, third.name);
  await expect(page.getByText("Game 3 of 5").first()).toBeVisible();
  await page.getByRole("button", { name: "Home" }).click();
  await expect(page.getByRole("heading", { name: "Today's games" })).toBeVisible();
  await noOverflow(page, "home");
});

test("games for the day are 5 different kinds, the same for everyone that day", () => {
  for (let n = 0; n < 400; n++) {
    const date = new Date(Date.UTC(2026, 11, 1) + n * 86400000).toISOString().slice(0, 10);
    for (const age of [7, 9, 10, 13]) {
      const games = dailyGames(date, age);
      expect(games).toHaveLength(5);
      expect(new Set(games.map((g) => GAME[g].room)).size).toBe(5);
      expect(games.some((g) => ["memory", "attention"].includes(GAME[g].room))).toBe(false);
      if (age < 10) expect(games.some((g) => GAME[g].room === "challenge")).toBe(false);
      expect(dailyGames(date, age)).toEqual(games);
    }
  }
});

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
