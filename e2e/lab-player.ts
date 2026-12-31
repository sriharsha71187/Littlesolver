// Works out an answer for a science lab from its own rules, and sets it up through the page's controls.
import { expect, type Page } from "@playwright/test";
import { ALL, LIGHT, magnets, MOVE, RULES, statesOf, STUFF, TOOL, fossils } from "../src/labs/rules.js";

type State = Record<string, number> & number[];
type LabRules = { start: (l: number) => State; states?: (l: number) => Iterable<State>; check: (l: number, s: State) => { ok: boolean }; knobs?: (l: number) => { k: string; opts?: string[]; min?: number; max?: number; step?: number }[] };
export const LAB_RULES = ALL as unknown as Record<string, LabRules>;
export const states = (id: string, level: number) => statesOf(LAB_RULES[id], level) as Iterable<State>;
export function answer(id: string, level: number): State {
  for (const s of states(id, level)) if (LAB_RULES[id].check(level, s).ok) return s;
  throw new Error(`${id} level ${level} has no answer`);
}
void STUFF; void RULES;

export async function setUp(page: Page, id: string, level: number, s: State) {
  const deck = page.locator(".deck"), press = (name: string) => deck.getByRole("button", { name, exact: true }).click();
  const row = (i: number) => page.locator(".rl-knobs > div").nth(i);
  if (id === "light") { for (let i = 0; i < s.length; i++) if (s[i] !== LIGHT[level - 1].m[i][2]) await press(`Turn ${"ABCDEFG"[i]}`); return; }
  if (id === "magnets") { const o = magnets.levels[level - 1].o; for (let i = 0; i < s.length; i++) if (s[i] !== o[i]) await press(`Turn ${i + 1}`); return; }
  if (id === "moon") { const n = (Number(s) - Number(LAB_RULES.moon.start(level)) + 30) % 30; for (let i = 0; i < n; i++) await press("+ 1 day"); return; }
  if (id === "lift" || id === "quake") {
    const rows = await page.locator(".rl-knobs > div").count(), off = id === "lift" ? 1 : 0;
    for (let i = 0; i < rows; i++) await row(i).getByRole("button").nth(s[i] - off).click();
    return;
  }
  if (id === "unmix") { for (const t of s as unknown as (keyof typeof TOOL)[]) await press(TOOL[t]); return; }
  if (id === "bee") { for (const i of s) await press("ABCDEFG"[i]); return; }
  if (id === "heart") { for (const i of s) await press(MOVE[i][0] as string); return; }
  if (id === "fossils") { for (const i of s) await press(fossils.FOS[i]); return; }
  // the hill is planted by tapping it; the same patches are real buttons for keyboards and screen readers
  if (id === "mud") { for (const i of s) await page.getByRole("button", { name: `Row ${Math.floor(i / 5) + 1}, patch ${(i % 5) + 1}`, exact: true }).press("Enter"); return; }
  const ks = LAB_RULES[id].knobs!(level);
  for (let i = 0; i < ks.length; i++) {
    const v = s[ks[i].k];
    if (ks[i].opts) await row(i).getByRole("button").nth(v).click();
    else await row(i).locator("input").fill(String(v));
  }
}
export async function openLab(page: Page, id: string, level: number, seen = true) {
  await page.goto("/play");
  await page.evaluate(([id, level, seen]) => {
    localStorage.setItem("littlesolver.profile.v1", JSON.stringify({ name: "Tester", badge: "rocket", since: "2026-12-01", age: 9, levels: { science: level } }));
    localStorage.setItem("littlesolver.labs.v1", JSON.stringify({ seen: seen ? [id] : [], done: [] }));
    localStorage.setItem("littlesolver.voice", "off");
  }, [id, level, seen] as const);
  await page.goto(`/play/science#${id}`);
  if (seen) await expect(page.locator(".foot .go")).toBeVisible({ timeout: 20000 });
}
export const goButton = (page: Page) => page.locator(".foot .go");
