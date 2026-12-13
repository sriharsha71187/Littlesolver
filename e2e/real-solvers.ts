import type { Page } from "@playwright/test";
import { NEW_SOLVERS } from "./new-solvers";
import { money, strength, bridgeCost, type BridgeP, type ChangeP, type ChoresP, type JarsP, type MorningP, type PackP, type PromptP, type BreakP, type SpinnerP, type TallyP, type TorchP } from "../src/lib/real";

// Solvers for the real-world games, given the puzzle the page is showing (rebuilt from the same seed).
const btn = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
async function times(page: Page, name: string, n: number) { for (let i = 0; i < n; i++) await btn(page, name).click(); }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const REAL_SOLVERS: Record<string, (page: Page, p: any) => Promise<void>> = {
  async change(page, p: ChangeP) {
    for (const R of p.rounds) {
      let owe = R.paid - R.items.reduce((s, x) => s + x.price, 0);
      for (const c of [...p.coins].sort((a, b) => b - a)) while (owe >= c) { await page.locator(".rl-coins button").filter({ hasText: new RegExp(`^\\${money(c)}$`) }).click(); owe -= c; }
      await btn(page, /^Hand over/).click();
    }
  },
  async jars(page, p: JarsP) {
    const save = p.goal / p.weeks, share = p.shareMin;
    await times(page, "More save", save); await times(page, "More share", share); await times(page, "Less spend", save + share);
    await btn(page, "Try this plan").click();
  },
  async tally(page, p: TallyP) {
    for (const c of p.cats) await times(page, `More ${c.name}`, c.n / p.each);
    await btn(page, "Check my chart").click();
  },
  async spinner(page, p: SpinnerP) {
    const n = p.players.length, tgt = p.sizes.reduce((a, b) => a + b, 0) / n, own: number[] = [];
    const go = (i: number, sums: number[]): boolean => { if (i === p.sizes.length) return sums.every((x) => x === tgt); for (let j = 0; j < n; j++) if (sums[j] + p.sizes[i] <= tgt) { sums[j] += p.sizes[i]; own[i] = j; if (go(i + 1, sums)) return true; sums[j] -= p.sizes[i]; } return false; };
    go(0, Array(n).fill(0));
    for (let i = 0; i < own.length; i++) for (let k = 0; k <= own[i]; k++) await page.locator(".rl-pie path").nth(i).click({ force: true });
    await btn(page, "It's fair").click();
  },
  async chores(page, p: ChoresP) {
    const n = p.kids.length, who: number[] = [];
    const go = (i: number, sums: number[]): boolean => { if (i === p.chores.length) return sums.every((x) => x === p.each); for (let j = 0; j < n; j++) if (sums[j] + p.chores[i].min <= p.each) { sums[j] += p.chores[i].min; who[i] = j; if (go(i + 1, sums)) return true; sums[j] -= p.chores[i].min; } return false; };
    go(0, Array(n).fill(0));
    for (let i = 0; i < who.length; i++) for (let k = 0; k <= who[i]; k++) await page.locator(".rl-chores li button").nth(i).click();
    await btn(page, "Is it fair?").click();
  },
  async morning(page, p: MorningP) {
    const done: string[] = [];
    const must = p.tasks.filter((t) => t.must);
    while (done.length < must.length) { const t = must.find((x) => !done.includes(x.id) && (!x.after || done.includes(x.after)))!; done.push(t.id); await page.locator(".rl-tasks li button").filter({ has: page.locator("span > b").getByText(t.name, { exact: true }) }).click(); }
    await btn(page, "Check my plan").click();
  },
  async pack(page, p: PackP) {
    const needs = [...new Set(p.days.flatMap((d) => d.needs))];
    let best: number[] = [], kg = 99;
    for (let m = 0; m < 1 << p.items.length; m++) { const ids = p.items.map((_, i) => i).filter((i) => m & (1 << i)); const w = ids.reduce((s, i) => s + p.items[i].kg, 0); if (w < kg && needs.every((n) => ids.some((i) => p.items[i].covers.includes(n)))) { kg = w; best = ids; } }
    for (const i of best) await page.locator(".rl-items button").nth(i).click();
    await btn(page, "Zip the bag").click();
  },
  async bridge(page, p: BridgeP) {
    for (let m = 0; m < 3; m++) for (let s = 0; s < 3; s++) for (let k = 0; k <= 2; k++) if (strength(p, m, s, k) >= p.load && bridgeCost(p, m, k) <= p.budget) {
      await btn(page, `${p.mats[m].name} $${p.mats[m].cost}`).click(); await btn(page, p.shapes[s].name).click(); await times(page, "More pillars", k);
      await btn(page, /^Test with/).click();
      return;
    }
  },
  async torch(page, p: TorchP) {
    for (const x of p.parts) { const li = page.locator(".rl-torch li").filter({ hasText: x.name }); await li.getByRole("button", { name: "Test" }).click(); if (p.broken.includes(x.id)) await li.getByRole("button", { name: "Swap" }).click(); }
    await btn(page, "Switch the torch on").click();
  },
  async prompt(page, p: PromptP) {
    for (const c of p.chips) if (c.need) await btn(page, c.text).click();
    await btn(page, "Ask the AI").click();
  },
  async breakdown(page, p: BreakP) {
    for (const s of [...p.steps].sort((a, b) => a.order - b.order)) await page.locator(".rl-tasks li button").filter({ hasText: s.text }).click();
    await btn(page, "Check the order").click();
    await page.locator(".rl-tasks li button").filter({ hasText: p.steps.find((s) => s.ai)!.text }).click();
  },
  ...NEW_SOLVERS,
};
