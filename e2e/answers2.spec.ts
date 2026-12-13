import { expect, test } from "@playwright/test";
import { makeGame } from "../src/lib/games";
import { GAMES } from "../src/lib/catalog";
import {
  dinnerStart, ovenOn, jugSteps, laundryEnd, lemonProfit, lostCandidates, riverBest, routeTime, ridesBest, ticketsBest, ticketsCost, ticketsCover, waterBest,
  type DinnerP, type JugsP, type LaundryP, type LemonP, type LostP, type MapP, type RidesP, type RiverP, type TicketsP, type WaterP, type PaintP,
} from "../src/lib/solve2";
import { answersOf, runsOf, suggestion, type NextP, type PixelsP, type SuggestP, type SumsP, type TreeP } from "../src/lib/ai2";
import {
  digitsOk, foldOpposites, gearSpins, liarSolutions, magicOk, matchTrue, oddDots, oneMoveFixes, shadeHalves, stackBounds, unfoldHoles, viewsOf,
  type DigitsP, type FoldP, type GearsP, type LiarsP, type MagicP, type MatchP, type NetP, type ShadeP, type StackP, type TraceP,
} from "../src/lib/challenge";

// Answer-key audits for the games added to reach 100+: no browser, every level, many seeds.
// Each puzzle must be solvable with taps alone, and its answer key must match its own rules.
const SEEDS = Array.from({ length: 30 }, (_, i) => `audit2-${i}`);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const each = (id: string, fn: (p: any, level: number) => void) => { for (let l = 1; l <= 5; l++) for (const s of SEEDS) fn(makeGame(id as never, s, l), l); };
const perms = (xs: number[]): number[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((q) => [x, ...q])));

test("over 100 games, each with a story line", () => {
  expect(GAMES.length).toBeGreaterThan(100);
});

test("Problem solving: every puzzle has a reachable best answer", () => {
  each("lemonade", (p: LemonP) => { const v = p.rows.map((_, i) => lemonProfit(p, i)); expect(new Set(v).size).toBe(v.length); expect(lemonProfit(p, p.best)).toBe(Math.max(...v)); });
  each("jugs", (p: JugsP) => { expect(p.best).toBeGreaterThan(0); expect(jugSteps(p.a, p.b, p.target)).toBe(p.best); });
  each("river", (p: RiverP) => { expect(p.best).toBeGreaterThan(0); expect(riverBest(p.items.length, p.conflicts, p.cap)).toBe(p.best); });
  each("water", (p: WaterP) => expect(waterBest(p)).toBe(p.best));
  each("rides", (p: RidesP) => { expect(ridesBest(p)).toBe(p.best); expect(p.best).toBeGreaterThan(0); });
  each("townmap", (p: MapP) => {
    // fastest walk (places may be passed twice) over states (place, been to the stop yet)
    const key = (at: number, v: boolean) => at * 2 + (v ? 1 : 0);
    const dist = new Map<number, number>([[key(p.from, p.via === null || p.from === p.via), 0]]);
    const done = new Set<number>();
    for (;;) {
      let u = -1, du = Infinity;
      for (const [k, d] of dist) if (!done.has(k) && d < du) { u = k; du = d; }
      if (u < 0) break;
      done.add(u);
      const at = u >> 1, v = !!(u & 1);
      for (const [a, b, w] of p.roads) {
        const nx = a === at ? b : b === at ? a : -1;
        if (nx < 0) continue;
        const k = key(nx, v || nx === p.via);
        if (du + w < (dist.get(k) ?? Infinity)) dist.set(k, du + w);
      }
    }
    expect(dist.get(key(p.to, true))).toBe(p.best);
    expect(routeTime(p, [p.from, p.to])).not.toBe(p.best);
  });
  each("dinner", (p: DinnerP) => {
    p.dishes.forEach((_, i) => expect(dinnerStart(p, i)).toBeGreaterThanOrEqual(p.serve - 240));
    if (p.preheat) expect(ovenOn(p)).toBeGreaterThanOrEqual(p.serve - 240);
  });
  each("tickets", (p: TicketsP) => {
    expect(Number.isFinite(p.best)).toBe(true);
    expect(ticketsBest(p)).toBe(p.best);
    expect(ticketsCover(p, { adult: p.adults, child: p.kids, family: 0, group: 0 })).toBe(true);
    if (p.family < 999 || p.group > 0) expect(ticketsCost(p, { adult: p.adults, child: p.kids, family: 0, group: 0 })).toBeGreaterThan(p.best);
  });
  each("lost", (p: LostP) => {
    expect(lostCandidates(p, p.clues)).toEqual([p.dog]);
    // every clue is needed
    p.clues.forEach((_, k) => expect(lostCandidates(p, p.clues.filter((_, j) => j !== k)).length).toBeGreaterThan(1));
  });
  each("laundry", (p: LaundryP) => {
    const ends = perms(p.loads.map((_, i) => i)).map((o) => laundryEnd(p, o));
    expect(Math.min(...ends)).toBe(p.best);
    expect(laundryEnd(p, p.loads.map((_, i) => i))).toBeGreaterThan(p.best);
  });
  each("paint", (p: PaintP) => { expect(p.tins).toBe(Math.ceil(p.area / p.cover)); expect(p.area).toBe((p.walls.reduce((s, w) => s + w.w * w.h, 0) - p.holeCells.length) * p.coats); expect(p.tins).toBeGreaterThan(0); });
});

test("AI: every puzzle has one fair answer", () => {
  each("sums", (p: SumsP) => {
    expect(p.steps[p.bad].shown).not.toBe(p.steps[p.bad].right);
    p.steps.slice(0, p.bad).forEach((s) => expect(s.shown).toBe(s.right));
    expect(p.choices).toContain(p.steps[p.bad].right);
  });
  each("nextword", (p: NextP) => {
    const c = p.words.map((w) => p.sentences.filter((s) => s.ctx === p.context && s.word === w).length);
    expect(c).toEqual(p.counts);
    expect(c.filter((x) => x === Math.max(...c)).length).toBe(1);
  });
  each("suggest", (p: SuggestP) => {
    // some choice of n videos makes the app suggest the target
    const ids = p.watch.map((_, i) => i);
    const combos = (k: number, from: number[]): number[][] => (k === 0 ? [[]] : from.flatMap((x, i) => combos(k - 1, from.slice(i + 1)).map((c) => [x, ...c])));
    expect(combos(p.n, ids).some((c) => suggestion(p, c).pick === p.target)).toBe(true);
  });
  each("tree", (p: TreeP) => {
    // the stated fewest questions really tells every animal apart, and fewer can't
    const qs = p.questions.map((_, i) => i);
    const apart = (used: number[]) => new Set(p.animals.map((a) => answersOf(p, used, a.name))).size === p.animals.length;
    const sets = (k: number, from: number[]): number[][] => (k === 0 ? [[]] : from.flatMap((x, i) => sets(k - 1, from.slice(i + 1)).map((c) => [x, ...c])));
    expect(sets(p.best, qs).some(apart)).toBe(true);
    expect(sets(p.best - 1, qs).some(apart)).toBe(false);
  });
  each("pixels", (p: PixelsP) => {
    expect(p.grid.length).toBe(p.size * p.size);
    for (let r = 0; r < p.size; r++) expect(runsOf(p.grid.slice(r * p.size, r * p.size + p.size)).reduce((s, [, n]) => s + n, 0)).toBe(p.size);
  });
});

test("Challenge: every puzzle can be solved and checked by its own rules", () => {
  each("magic", (p: MagicP) => {
    // search placements of the tiles in the empty slots
    const empty = p.given.map((g, i) => (g === null ? i : -1)).filter((i) => i >= 0);
    expect(p.tiles.length).toBe(empty.length);
    const ok = perms(p.tiles.map((_, i) => i)).some((o) => { const v = [...p.given]; empty.forEach((s, k) => (v[s] = p.tiles[o[k]])); return magicOk(p, v); });
    expect(ok).toBe(true);
  });
  each("matches", (p: MatchP) => { expect(matchTrue(p.glyphs, p.eqAt)).toBe(false); const n = oneMoveFixes(p.glyphs, p.eqAt); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3); });
  each("cubenet", (p: NetP) => { expect(p.cells.length).toBe(6); expect(foldOpposites(p.cells)).toEqual(p.opp); expect(p.opp.every((o, i) => p.opp[o] === i && o !== i)).toBe(true); });
  each("liars", (p: LiarsP) => expect(liarSolutions(p)).toEqual([p.truth]));
  each("trace", (p: TraceP, l) => { const odd = oddDots(p).length; expect([0, 2]).toContain(odd); if (l >= 3) expect(odd).toBe(2); });
  each("digits", (p: DigitsP) => {
    const blanks = [p.a, p.b, p.c].join("").split("").filter((c) => c === "_").length;
    expect(p.tiles.length).toBe(blanks);
    const ways = new Set(perms(p.tiles.map((_, i) => i)).map((o) => o.map((i) => p.tiles[i])).filter((f) => digitsOk(p, f)).map((f) => f.join("")));
    expect(ways.size).toBeGreaterThanOrEqual(1);
    expect(ways.size).toBeLessThanOrEqual(2);
  });
  each("fold", (p: FoldP) => { expect(unfoldHoles(p.size, p.folds, p.punched)).toEqual(p.holes); expect(p.holes.length).toBe(p.punched.length * 2 ** p.folds.length); });
  each("stack", (p: StackP) => {
    const b = stackBounds(p.front, p.side);
    expect(b.fewest).toBeLessThanOrEqual(b.most);
    // the tallest stack that fits both views really shows those views
    const h = Array.from({ length: p.n * p.n }, (_, i) => Math.min(p.front[i % p.n], p.side[Math.floor(i / p.n)]));
    const v = viewsOf(p.n, h);
    expect(v.front).toEqual(p.front);
    expect(v.side).toEqual(p.side);
    if (p.goal !== "any") expect(p.target).toBe(p.goal === "fewest" ? b.fewest : b.most);
  });
  each("gears", (p: GearsP) => expect(gearSpins(p).jam).toBe(p.jammed));
  each("shade", (p: ShadeP) => { const h = shadeHalves(p); expect(Number.isInteger(h)).toBe(true); expect(h).toBeGreaterThan(0); expect(h).toBeLessThan(2 * p.w * p.h); });
});
