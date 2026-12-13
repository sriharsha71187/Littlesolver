import { expect, test } from "@playwright/test";
import { GAMES } from "../src/lib/catalog";
import { finishButton, noOverflow, SOLVERS, textFits, watch, withProfile } from "./helpers";

// Shuffle in free play: games come one after another with no trip back to the list.
const SOLVE = GAMES.filter((g) => g.room === "solve");
const onScreen = async (page: import("@playwright/test").Page) => {
  const h = (await page.locator(".placard h2, .stage h2").first().innerText()).trim();
  return SOLVE.find((g) => h.includes(g.name))?.id ?? h;
};

test("shuffle plays games back to back and counts the run", async ({ page }) => {
  const errs = watch(page);
  await withProfile(page);
  await page.goto("/play/games");
  await textFits(page, "shuffle card");
  await page.getByRole("button", { name: "Shuffle Problem solving" }).click();
  await expect(page.locator(".run-count")).toHaveText(/first game/);
  await noOverflow(page, "shuffle header");
  const seen: string[] = [];
  let solved = 0;
  while (solved < 3 && seen.length < SOLVE.length) {
    const id = await onScreen(page);
    expect(id, "a game repeated straight away").not.toBe(seen.at(-1));
    seen.push(id);
    if (!SOLVERS[id]) { await page.getByRole("button", { name: "Skip", exact: true }).click(); continue; }
    await SOLVERS[id](page);
    await expect(finishButton(page)).toHaveText("Next game");
    await finishButton(page).click();
    solved++;
    await expect(page.locator(".run-count")).toHaveText(new RegExp(`^Shuffle · ${solved} done\\s*level \\d of 5$`));
  }
  expect(new Set(seen).size, "shuffle bag repeated a game before using the others").toBe(Math.min(seen.length, SOLVE.length));
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByText("Nice run: 3 games, 3 solved.")).toBeVisible();
  const n = await page.evaluate(() => JSON.parse(localStorage.getItem("littlesolver.results.v1") || "[]").length);
  expect(n).toBe(3);
  expect(errs).toEqual([]);
});

test("shuffle all starts a random game from any room", async ({ page }) => {
  await withProfile(page);
  await page.goto("/play/games");
  await page.getByRole("button", { name: `Shuffle all ${GAMES.length}` }).click();
  await expect(page.locator(".placard h2, .stage h2").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(page.locator(".run-count")).toHaveText(/first game/);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByText("Play any game")).toBeVisible();
});
