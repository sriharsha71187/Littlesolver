// Science labs: every level has an answer and isn't a gift, every lab plays to its end, and nothing is cut off.
import { expect, test } from "@playwright/test";
import { LABS } from "../src/labs/info";
import { IDEAS } from "../src/labs/ideas.js";
import { merge } from "../src/lib/merge";
import { clean } from "../src/lib/track-check";
import { answer, goButton, LAB_RULES, openLab, setUp, states } from "./lab-player";
import { deckOnScreen, noOverflow, textFits, watch } from "./helpers";

const LEVELS = [1, 2, 3, 4, 5];
test.use({ contextOptions: { reducedMotion: "reduce" } }); // animations jump to their end

test("25 labs, each with rules, words, a picture and a three-step idea", () => {
  expect(LABS.length).toBe(25);
  expect(new Set(LABS.map((l) => l.id)).size).toBe(25);
  for (const l of LABS) {
    expect(LAB_RULES[l.id], l.id).toBeTruthy();
    expect(IDEAS[l.id].steps.length, l.id).toBe(3);
    for (const s of IDEAS[l.id].steps) { expect(s.b.length).toBe(s.p.length); expect(s.svg).not.toMatch(/undefined|NaN/); }
    for (const n of LEVELS) expect(l.goal(n), `${l.id} ${n}`).toMatch(/[.?]$/);
  }
});

test("every level can be solved, doesn't start solved, and isn't mostly right answers", () => {
  test.setTimeout(90000); // the longest bee level has millions of routes
  test.skip(test.info().project.name !== "desktop-chrome", "pure rules, the same everywhere");
  for (const { id } of LABS) for (const n of LEVELS) {
    let all = 0, ok = 0;
    for (const s of states(id, n)) { all++; if (LAB_RULES[id].check(n, s).ok) ok++; }
    expect(ok, `${id} level ${n} has no answer`).toBeGreaterThan(0);
    expect(LAB_RULES[id].check(n, LAB_RULES[id].start(n)).ok, `${id} level ${n} starts solved`).toBe(false);
    // the very first pulley level is meant to be easy: any two ropes or more will do
    expect(ok / all, `${id} level ${n}: ${ok} of ${all} choices are right`).toBeLessThanOrEqual(id === "lift" && n === 1 ? 0.75 : 0.5);
  }
});

for (const { id, name } of LABS) test(`${id}: a wrong try, then the answer`, async ({ page }) => {
  const errs = watch(page);
  // all five levels on one phone, the middle one everywhere else
  for (const n of test.info().project.name === "pixel-7" ? LEVELS : [3]) {
    await openLab(page, id, n);
    await expect(page.locator(".placard h2")).toHaveText(name);
    await expect(page.locator(".gl-box canvas.lab-gl")).toBeVisible();
    await noOverflow(page, `${id} ${n}`); await textFits(page, `${id} ${n}`); await deckOnScreen(page, `${id} ${n}`);
    const before = await page.locator(".foot .line").innerText();
    if (await goButton(page).isEnabled()) {
      await goButton(page).click();
      await expect(page.locator(".foot .line")).not.toHaveText(before);
      await expect(goButton(page)).toBeEnabled();
      if (id === "light") await goButton(page).click(); // closes the blind again
    }
    await setUp(page, id, n, answer(id, n));
    await goButton(page).click();
    await expect(page.locator(".won .why")).toBeVisible({ timeout: 15000 });
    await noOverflow(page, `${id} ${n} solved`); await textFits(page, `${id} ${n} solved`); await deckOnScreen(page, `${id} ${n} solved`);
  }
  expect(errs).toEqual([]);
});

test("each lab opens with its idea once, which can be read through or skipped", async ({ page }) => {
  test.setTimeout(180000);
  for (const { id } of LABS) {
    await openLab(page, id, 2, false);
    for (let i = 0; i < 3; i++) {
      const s = IDEAS[id].steps[i];
      for (let k = 0; k < s.p.length; k++) {
        await expect(page.locator(".idea-txt p")).toHaveText(s.p[k]);
        await noOverflow(page, `${id} idea ${i + 1}`); await textFits(page, `${id} idea ${i + 1}.${k + 1}`);
        await page.locator(".touch").click();
      }
      if (i < 2) await page.getByRole("button", { name: "Next", exact: true }).click();
    }
    await deckOnScreen(page, `${id} idea`);
  }
  await page.getByRole("button", { name: "Start the lab" }).click();
  await expect(goButton(page)).toBeVisible();
  await page.reload();
  await expect(goButton(page)).toBeVisible();
  await page.getByRole("button", { name: "See the idea again" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(goButton(page)).toBeVisible();
});

test("solving a lab counts: the list, points, level and the way back", async ({ page }) => {
  await openLab(page, "lift", 2);
  await page.goto("/play");
  await page.getByRole("link", { name: /Science labs/ }).click();
  await expect(page.locator(".lab-card")).toHaveCount(25);
  await noOverflow(page, "labs"); await textFits(page, "labs");
  await page.getByRole("button", { name: /Lift the piano/ }).click();
  await expect(goButton(page)).toBeVisible();
  await setUp(page, "lift", 2, answer("lift", 2));
  await goButton(page).click();
  await expect(page.locator(".pts")).toContainText("+25");
  await expect(page.getByRole("button", { name: "Try level 3" })).toBeVisible();
  await page.goBack();
  await expect(page.locator(".lab-card").filter({ hasText: "Lift the piano" })).toContainText("Solved");
  await expect(page.locator(".sci-head")).toContainText("Level 3 of 5 · 1 of 25 solved");
  await expect(page.locator(".found li")).toHaveCount(1);
  await page.goto("/play/skills");
  await expect(page.locator(".sk-areas")).toContainText("Science labs");
  await textFits(page, "skills");
  await page.goto("/play");
  await expect(page.locator(".home-links .sci")).toContainText("1 of 25 solved");
});

test("solved labs from two devices are joined, and lab counts carry only known ids", () => {
  const k = "littlesolver.labs.v1" as const;
  expect(merge({ [k]: { seen: ["bee"], done: ["bee"] } }, { [k]: { seen: ["mud", "bee"], done: ["mud"] } })[k]).toEqual({ seen: ["bee", "mud"], done: ["bee", "mud"] });
  expect(clean({ name: "Game started", props: { game: "lab-bee", level: 2 } })).toBeTruthy();
  expect(clean({ name: "Game started", props: { game: "lab-Sam", level: 2 } })).toBeNull();
});
