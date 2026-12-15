import { expect, test, type Page } from "@playwright/test";
import { GAMES } from "../src/lib/catalog";
import { dailyGames } from "../src/lib/daily";
import { alignedWithHeader, textFits, watch, withProfile } from "./helpers";

// Every screen, at the device's own size and in a shorter window (browser bars showing, a laptop
// window that isn't full height): no text may be cut off, hidden out of reach, or drawn over other text.
const AREAS = ["solve", "estimate", "number", "logic", "space", "memory", "attention", "world", "ai"];
const RESULTS = Array.from({ length: 60 }, (_, i) => ({
  t: new Date(Date.UTC(2026, 11, 1 + (i % 11), 9, i)).toISOString(),
  game: GAMES[i % GAMES.length].id, area: AREAS[i % AREAS.length], good: i % 3 !== 0, clues: i % 4 === 0 ? 1 : 0, level: 3, free: i % 2 === 0,
}));
const LOG = Array.from({ length: 10 }, (_, i) => ({ date: `2026-12-${String(2 + i).padStart(2, "0")}`, explained: 0, complete: i % 3 !== 2, games: ["picnic", "chart", "jar"] }));

function sizes(page: Page) {
  const v = page.viewportSize()!;
  const list = [{ name: "own size", ...v }];
  if (v.width >= 900) list.push({ name: "short window", width: v.width, height: 640 }, { name: "small laptop", width: 1024, height: 600 }, { name: "big screen", width: 1920, height: 1000 });
  else list.push({ name: "with browser bars", width: v.width, height: v.height - 110 });
  return list;
}

const ALIGNED = new Set(["home, new", "home, busy", "all done", "my skills", "grown-ups page", "settings", "free play"]);

const SCREENS: [string, (page: Page) => Promise<void>][] = [
  ["home page", async (p) => { await p.goto("/"); }],
  ["how it works", async (p) => { await p.goto("/how-it-works"); }],
  ["for parents", async (p) => { await p.goto("/parents"); }],
  ["pricing", async (p) => { await p.goto("/pricing"); }],
  ["privacy", async (p) => { await p.goto("/privacy"); }],
  ["welcome doors", async (p) => { await p.goto("/play"); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.locator("button.push, button.go").first().waitFor(); }],
  ["home, new", async (p) => { await withProfile(p); await p.goto("/play"); await p.locator(".today").waitFor(); }],
  ["home, busy", async (p) => { await withProfile(p, { "littlesolver.results.v1": RESULTS, "littlesolver.log.v1": LOG }); await p.goto("/play"); await p.locator(".today").waitFor(); }],
  ["all done", async (p) => { await p.clock.setFixedTime(new Date("2026-12-15T10:00:00")); await withProfile(p, { "littlesolver.log.v1": [{ date: "2026-12-15", explained: 5, complete: true, games: dailyGames("2026-12-15", 9), solved: dailyGames("2026-12-15", 9).slice(1) }] }); await p.goto("/play"); await p.locator(".today.done").waitFor(); }],
  ["first game", async (p) => { await withProfile(p); await p.goto("/play"); await p.getByRole("button", { name: "Play", exact: true }).click(); await p.locator(".placard h2, .stage h2").first().waitFor(); }],
  ["my skills", async (p) => { await withProfile(p, { "littlesolver.results.v1": RESULTS, "littlesolver.log.v1": LOG }); await p.goto("/play/skills"); await p.locator(".sk-hero").waitFor(); }],
  ["grown-ups page", async (p) => { await withProfile(p, { "littlesolver.results.v1": RESULTS, "littlesolver.log.v1": LOG }); await p.goto("/play/parent"); await p.locator("h1, h2").first().waitFor(); }],
  ["settings", async (p) => { await withProfile(p); await p.goto("/play/settings"); await p.locator("h1, h2").first().waitFor(); }],
  ["sync gate", async (p) => { await withProfile(p); await p.goto("/play/sync"); await p.locator("input").first().waitFor(); }],
  ["free play", async (p) => { await withProfile(p); await p.goto("/play/games"); await p.locator(".gl-hero").waitFor(); }],
];

for (const [name, open] of SCREENS) {
  test(`text fits: ${name}`, async ({ page }) => {
    const errs = watch(page);
    const problems: string[] = [];
    for (const s of sizes(page)) {
      await page.setViewportSize({ width: s.width, height: s.height });
      await open(page);
      // let pictures finish loading so moving to the next size doesn't cut requests off mid-way
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      const at = `${name} (${s.name} ${s.width}x${s.height})`;
      try { await textFits(page, at); } catch (e) { problems.push((e as Error).message.split("\n").slice(0, 12).join("\n")); }
      if (s.width >= 900 && ALIGNED.has(name)) try { await alignedWithHeader(page, at); } catch (e) { problems.push((e as Error).message.split("\n").slice(0, 12).join("\n")); }
    }
    expect(problems, problems.join("\n\n")).toEqual([]);
    expect(errs).toEqual([]);
  });
}
