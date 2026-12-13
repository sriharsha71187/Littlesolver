import { expect, test } from "@playwright/test";
import { fewestPresses, isNewGame, makeGame, towersVisible, type CubesP, type HeavyP, type LightsP } from "../src/lib/games";
import { flight, type BagsP, type BestBuyP, type BreakP, type ChartP, type MorningP, type PlaneP, type SourceP } from "../src/lib/real";
import type { BusP, PartyP, RecipeP, SaveP } from "../src/lib/problems";
import { GAMES } from "../src/lib/catalog";

// Answer-key checks: no browser. Every game, every level, many seeds. Each puzzle must have
// one fair answer the screen accepts, and nothing the child needs may be hidden.
const SEEDS = Array.from({ length: 30 }, (_, i) => `audit-${i}`);
const LEVELS = [1, 2, 3, 4, 5];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const each = (id: string, fn: (p: any, level: number, seed: string) => void) => { for (const l of LEVELS) for (const s of SEEDS) fn(makeGame(id as never, s, l), l, s); };

test("every game builds at every level", () => {
  for (const g of GAMES) if (isNewGame(g.id)) each(g.id, (p) => expect(p).toBeTruthy());
});

test("Who would know: a right best and a right least are always on screen, and never the same", () => {
  each("source", (p: SourceP) => {
    for (const R of p.rounds) {
      expect(R.best.length).toBeGreaterThan(0);
      expect(R.worst.length).toBeGreaterThan(0);
      expect(R.best.some((b) => R.worst.includes(b))).toBe(false);
      for (const k of [...R.best, ...R.worst]) expect(k).toBeLessThan(R.sources.length);
    }
  });
});

test("Count the cubes: every tower's top can be seen", () => {
  each("cubes", (p: CubesP) => { for (const R of p.rounds) expect(towersVisible(R.w, R.d, R.heights)).toBe(true); });
});

test("Switch them on: always solvable, and the fewest taps is known", () => {
  each("lights", (p: LightsP) => {
    expect(p.start.every(Boolean)).toBe(false);
    expect(fewestPresses(p.size, p.start)).toBe(p.best);
  });
});

test("Lightest to heaviest: the scales give exactly one order", () => {
  each("heavy", (p: HeavyP) => {
    const n = p.items.length;
    const perms = (xs: number[]): number[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((q) => [x, ...q])));
    const fits = perms(Array.from({ length: n }, (_, i) => i)).filter((o) => p.facts.every(([h, l]) => o.indexOf(h) > o.indexOf(l)));
    expect(fits).toEqual([p.order]);
  });
});

test("Best buy, Pick a bag, Read the chart: one clear right answer", () => {
  each("bestbuy", (p: BestBuyP) => { for (const R of p.rounds) { const per = R.deals.map((d) => d.price / d.count); expect(per.filter((x) => x === Math.min(...per)).length).toBe(1); } });
  each("bags", (p: BagsP) => { for (const R of p.rounds) { const c = R.bags.map((b) => b.red / (b.red + b.blue)); expect(c.filter((x) => x === Math.max(...c)).length).toBe(1); } });
  each("chart", (p: ChartP) => { const ns = p.cats.map((c) => c.n); expect(new Set(ns).size).toBe(ns.length); });
});

test("Cook for more: every new amount is a whole number, and from level 3 it can't be done one person at a time", () => {
  each("recipe", (p: RecipeP, l) => {
    for (const x of p.lines) expect(Number.isInteger((x.amount * p.cook) / p.serves)).toBe(true);
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    // e.g. 4 people to 6: some amount (like 6 eggs) can't be split evenly per person
    if (l >= 3 && p.serves % p.cook && p.cook % p.serves && gcd(p.serves, p.cook) > 1) expect(p.lines.some((x) => !Number.isInteger(x.amount / p.serves))).toBe(true);
  });
});

test("Break it down: the right number of steps, one of them for AI", () => {
  each("breakdown", (p: BreakP, l) => {
    expect(p.steps.length).toBe([4, 4, 5, 6, 6][l - 1]);
    expect(p.steps.filter((s) => s.ai).length).toBe(1);
  });
});

test("Ready on time: nothing before getting up, and the must-dos fit before the bus", () => {
  each("morning", (p: MorningP) => {
    for (const t of p.tasks) if (t.id !== "up") expect(t.after).toBeTruthy();
    expect(p.start + p.tasks.filter((t) => t.must).reduce((s, t) => s + t.min, 0)).toBeLessThanOrEqual(p.bus);
  });
});

test("Paper plane lab: the starting design never lands on the first try", () => {
  each("plane", (p: PlaneP) => { const f = flight(p, { wing: 1, clips: 0, nose: 0 }); expect(p.target - f.dist).toBeGreaterThan(p.band); });
});

test("Problem solving answers add up", () => {
  each("bus", (p: BusP) => { expect(p.answerBus + p.ride).toBeLessThanOrEqual(p.mustArrive); expect(p.buses.some((b) => b > p.answerBus && b + p.ride <= p.mustArrive)).toBe(false); });
  each("save", (p: SaveP) => { expect(p.have + p.perWeek * p.weeks).toBeGreaterThanOrEqual(p.price); expect(p.have + p.perWeek * (p.weeks - 1)).toBeLessThan(p.price); });
  each("party", (p: PartyP) => { expect(p.tables * p.seats).toBeGreaterThanOrEqual(p.guests); expect((p.tables - 1) * p.seats).toBeLessThan(p.guests); });
});
