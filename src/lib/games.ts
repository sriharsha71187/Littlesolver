// Puzzle generators for the newer games. Pure functions: the same seed and level always give the
// same puzzle, so Sol (on the server) can rebuild exactly what the child is looking at.
// Every puzzle carries its answer key; the screens check answers, Sol only gives clues.
import { int, num, pick, rng, shuffle, type Coach, type R } from "./rand";
import { PROBLEMS } from "./problems";
import { REAL } from "./real";
import { SOLVE2 } from "./solve2";
import { AI2 } from "./ai2";
import { CHALLENGE } from "./challenge";

const coach = (brief: string, hints: string[], followup: string, forbid: (string | number)[] = []): Coach => ({
  brief, hints, followup, forbid: forbid.map((f) => (typeof f === "number" ? num(f) : f)),
});
const L = (level: number) => Math.min(5, Math.max(1, Math.round(level)));

/* ===================== Estimating ===================== */

export type LineP = Coach & { max: number; targets: number[] };
function line(r: R, l: number): LineP {
  const max = [10, 20, 100, 100, 1000][l - 1];
  const targets: number[] = [];
  while (targets.length < 3) {
    let t = int(r, Math.ceil(max * 0.05), Math.floor(max * 0.95));
    if (max === 1000) t = Math.round(t / 10) * 10;
    if (t !== max / 2 && targets.every((u) => Math.abs(u - t) >= max * 0.15)) targets.push(t);
  }
  return { max, targets, ...coach(`Number line from 0 to ${max}; the child taps where numbers go.`,
    ["Find the middle of the line first. What number lives there?", `Halfway is ${max / 2}. Is your number more or less than that?`, "Split the half again to find the quarter marks."],
    "How did you decide where to tap?") };
}

export type RibbonP = Coach & { rounds: { clips: number; bend: boolean }[] };
function ribbon(r: R, l: number): RibbonP {
  const ranges = [[3, 6], [4, 8], [5, 10], [6, 12], [7, 13]][l - 1];
  const rounds = [0, 1].map((i) => ({ clips: int(r, ranges[0], ranges[1]), bend: l >= 4 && i === 1 }));
  return { rounds, ...coach("Estimate a ribbon's length in paper clips, using one clip as a ruler.",
    ["Imagine laying the clip along the ribbon, again and again.", "How many clips fit in half the ribbon? Then double it.", "Use your finger to mark where each clip would end."],
    "What trick did you use to measure without a ruler?", rounds.map((x) => x.clips)) };
}

export type FlashP = Coach & { rounds: { n: number; seed: number }[]; ms: number; groups: boolean };
function flash(r: R, l: number): FlashP {
  const ranges = [[4, 9], [6, 14], [10, 22], [15, 32], [20, 45]][l - 1];
  const rounds = Array.from({ length: 4 }, () => ({ n: int(r, ranges[0], ranges[1]), seed: int(r, 1, 1e6) }));
  return { rounds, ms: [1800, 1500, 1300, 1100, 900][l - 1], groups: l <= 2, ...coach("Dots flash for a moment; the child estimates how many.",
    ["No time to count one by one. Look for little groups.", "Try to see groups of about five, then count the groups.", "Was the box about half full, or nearly full?"],
    "How did you guess without counting every dot?", rounds.map((x) => x.n)) };
}

export type FillP = Coach & { targets: [number, number][] };
function fill(r: R, l: number): FillP {
  const sets: [number, number][][] = [
    [[1, 2], [1, 4], [3, 4]], [[1, 2], [1, 3], [3, 4], [1, 4]], [[1, 3], [2, 3], [3, 4], [1, 5]],
    [[2, 3], [3, 5], [1, 5], [4, 5], [3, 8]], [[3, 5], [2, 5], [5, 8], [3, 10], [7, 10]],
  ];
  const targets = shuffle(r, sets[l - 1]).slice(0, 3);
  return { targets, ...coach("Pour water into a glass with no marks to reach a fraction of its height.",
    ["Find half way up the glass first.", "A quarter is half of a half.", "Thirds: picture the glass cut into three equal floors."],
    "How did you find the right height with no marks on the glass?") };
}

/* ===================== Number sense ===================== */

export type TargetP = Coach & { tiles: number[]; target: number; ops: string[] };
function target(r: R, l: number): TargetP {
  const ops = l <= 2 ? ["+", "−"] : l <= 4 ? ["+", "−", "×"] : ["+", "−", "×", "÷"];
  const size = l <= 1 ? 3 : 4;
  const hi = [6, 9, 10, 12, 15][l - 1];
  for (let tries = 0; tries < 400; tries++) {
    const tiles = Array.from({ length: size }, () => int(r, 1, hi));
    const order = shuffle(r, tiles.map((_, i) => i)).slice(0, int(r, Math.min(3, size), size));
    let v = tiles[order[0]];
    let ok = true;
    for (const i of order.slice(1)) {
      const op = pick(r, ops);
      const t = tiles[i];
      if (op === "+") v += t;
      else if (op === "−") { if (v - t < 0) { ok = false; break; } v -= t; }
      else if (op === "×") v *= t;
      else { if (t === 0 || v % t !== 0) { ok = false; break; } v /= t; }
    }
    if (!ok || v < 5 || v > [20, 30, 60, 99, 120][l - 1] || tiles.includes(v)) continue;
    return { tiles, target: v, ops, ...coach(`Make ${v} from the tiles ${tiles.join(", ")} using ${ops.join(" ")}; work left to right; not every tile is needed.`,
      ["Which tile is closest to the target? Start there.", "How far is that from the target? Can another tile close the gap?", "Try a bigger jump first, like ×, then fix it with + or −."],
      "Tell Sol the steps you used.", [v]) };
  }
  return { tiles: [2, 3, 4], target: 10, ops, ...coach("Make 10 from 2, 3, 4.", ["Start with the biggest tile."], "Tell Sol the steps you used.", [10]) };
}

export const COIN_VALUES = [1, 2, 5, 10, 20, 50];
export function fewestCoins(n: number) {
  let c = 0;
  for (const v of [...COIN_VALUES].reverse()) { c += Math.floor(n / v); n %= v; }
  return c;
}
export type CoinsP = Coach & { prices: number[]; item: string[] };
function coins(r: R, l: number): CoinsP {
  const ranges = [[3, 12], [8, 30], [15, 60], [30, 99], [55, 150]][l - 1];
  const prices = [0, 1].map(() => int(r, ranges[0], ranges[1]));
  const item = shuffle(r, ["apple", "banana", "lemon", "carrot", "egg", "bread", "kite", "candle"]).slice(0, 2);
  return { prices, item, ...coach(`Pay exactly ${prices.join(" then ")} cents with coins 1, 2, 5, 10, 20, 50.`,
    ["Start with the biggest coin that isn't too much.", "What is left to pay now?", "Try to use as few coins as you can."],
    "How did you choose your coins?", prices) };
}

export type WallP = Coach & { rows: number[][]; hidden: boolean[][] };
function wall(r: R, l: number): WallP {
  const width = l <= 2 ? 3 : l <= 4 ? 4 : 5;
  const top = [10, 20, 9, 15, 6][l - 1];
  for (let tries = 0; tries < 500; tries++) {
    const bottom = Array.from({ length: width }, () => int(r, 1, top));
    const rows: number[][] = [bottom];
    while (rows[rows.length - 1].length > 1) {
      const p = rows[rows.length - 1];
      rows.push(p.slice(1).map((v, i) => v + p[i]));
    }
    const cells = rows.flatMap((row, y) => row.map((_, x) => [y, x] as [number, number]));
    const hideN = Math.min(cells.length - width, [2, 3, 5, 6, 8][l - 1]);
    const hide = shuffle(r, cells).slice(0, hideN);
    const hidden = rows.map((row, y) => row.map((_, x) => hide.some(([a, b]) => a === y && b === x)));
    // Must be solvable step by step: a brick from its two below, or a lower brick from the one above and its partner.
    if (l <= 2 && hidden[0].some(Boolean)) continue;
    const known = hidden.map((row) => row.map((h) => !h));
    for (let changed = true; changed;) {
      changed = false;
      for (let y = 1; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
        const a = known[y - 1][x], b = known[y - 1][x + 1], c = known[y][x];
        if (!c && a && b) { known[y][x] = true; changed = true; }
        if (c && a && !b) { known[y - 1][x + 1] = true; changed = true; }
        if (c && !a && b) { known[y - 1][x] = true; changed = true; }
      }
    }
    if (!known.every((row) => row.every(Boolean))) continue;
    return { rows, hidden, ...coach("A number wall: each brick is the sum of the two bricks under it. Fill the empty bricks.",
      ["Find an empty brick whose two bricks below are both filled.", "If you know a brick and one brick under it, the other is the difference.", "Work up from the bottom, then down where you have to."],
      "Which brick did you solve first, and why that one?") };
  }
  return wall(rng("fallback"), 1);
}

export type FrogP = Coach & { end: number; a: number; b: number; goal: number; best: number };
function frog(r: R, l: number): FrogP {
  for (let tries = 0; tries < 400; tries++) {
    const end = [10, 15, 20, 20, 30][l - 1];
    const a = int(r, 2, [3, 4, 5, 6, 7][l - 1]);
    const b = int(r, 1, a + 2);
    if (a === b) continue;
    const goal = int(r, 1, end);
    // Shortest number of hops from 0 to goal, staying on the line.
    const dist = new Map<number, number>([[0, 0]]);
    const q = [0];
    while (q.length) {
      const v = q.shift()!;
      for (const w of [v + a, v - b]) if (w >= 0 && w <= end && !dist.has(w)) { dist.set(w, dist.get(v)! + 1); q.push(w); }
    }
    const best = dist.get(goal);
    if (best === undefined || best < [2, 3, 4, 5, 6][l - 1] || best > [4, 5, 7, 8, 10][l - 1]) continue;
    return { end, a, b, goal, best, ...coach(`A frog at 0 jumps +${a} or back ${b} to reach ${goal}; fewest hops is ${best}.`,
      [`How close can jumps of ${a} get you?`, `Going past and hopping back ${b} is allowed.`, "Think about the gap between where you land and the lily pad."],
      "How did you plan the hops?", [best]) };
  }
  return { end: 10, a: 3, b: 1, goal: 5, best: 3, ...coach("Frog: +3 or −1 to 5.", ["Try going past and back."], "How did you plan the hops?") };
}

/* ===================== Logic ===================== */

export const FLOWERS = ["herb", "tangerine", "grapes", "lemon", "carrot"];
export type GardenP = Coach & { size: number; solution: number[]; given: boolean[] };
function latinSolutions(size: number, grid: number[], limit = 2): number {
  const i = grid.indexOf(-1);
  if (i < 0) return 1;
  const y = Math.floor(i / size), x = i % size;
  let n = 0;
  for (let v = 0; v < size && n < limit; v++) {
    let ok = true;
    for (let k = 0; k < size; k++) if (grid[y * size + k] === v || grid[k * size + x] === v) { ok = false; break; }
    if (!ok) continue;
    grid[i] = v;
    n += latinSolutions(size, grid, limit - n);
    grid[i] = -1;
  }
  return n;
}
function garden(r: R, l: number): GardenP {
  const size = l <= 1 ? 3 : l <= 4 ? 4 : 5;
  const rows = shuffle(r, Array.from({ length: size }, (_, i) => i));
  const cols = shuffle(r, Array.from({ length: size }, (_, i) => i));
  const sym = shuffle(r, Array.from({ length: size }, (_, i) => i));
  const solution = Array.from({ length: size * size }, (_, i) => sym[(rows[Math.floor(i / size)] + cols[i % size]) % size]);
  const given = solution.map(() => true);
  const blanks = [4, 7, 9, 11, 15][l - 1];
  let removed = 0;
  for (const i of shuffle(r, solution.map((_, i) => i))) {
    if (removed >= blanks) break;
    given[i] = false;
    const grid = solution.map((v, k) => (given[k] ? v : -1));
    if (latinSolutions(size, grid) === 1) removed++;
    else given[i] = true;
  }
  return { size, solution, given, ...coach(`A ${size} by ${size} garden: every row and column must hold each plant exactly once.`,
    ["Find a row that is only missing one plant.", "For an empty patch, check its row and its column: what is already used?", "If only one plant can go in a patch, put it there and look again."],
    "Which patch did you fill first, and how did you know?") };
}

export type LightsP = Coach & { size: number; start: boolean[]; best: number };
function lights(r: R, l: number): LightsP {
  const size = l <= 3 ? 3 : 4;
  // Built by pressing from all-on, so it can always be solved. Retry if the presses cancel out.
  let start: boolean[] = [], best = 0;
  for (;;) {
    const presses = shuffle(r, Array.from({ length: size * size }, (_, i) => i)).slice(0, [2, 3, 4, 5, 6][l - 1]);
    start = Array.from({ length: size * size }, () => true);
    for (const p of presses) for (const i of lightsHit(size, p)) start[i] = !start[i];
    best = start.every(Boolean) ? 0 : fewestPresses(size, start);
    if (best >= [2, 3, 4, 4, 5][l - 1]) break;
  }
  return { size, start, best, ...coach("Tapping a bulb flips it and the bulbs next to it (up, down, left, right). Turn every bulb on.",
    ["Tapping the same bulb twice undoes it.", "Look for a bulb whose neighbours are all off too.", "Try fixing the top row first, then work down."],
    "What did you notice about how the bulbs flip?") };
}
export function fewestPresses(size: number, start: boolean[]) {
  const n = size * size;
  const masks = Array.from({ length: n }, (_, p) => lightsHit(size, p).reduce((m, i) => m | (1 << i), 0));
  const off = start.reduce((m, on, i) => (on ? m : m | (1 << i)), 0);
  let best = 99;
  for (let set = 0; set < 1 << n; set++) {
    let m = 0, k = 0;
    for (let p = 0; p < n; p++) if (set & (1 << p)) { m ^= masks[p]; k++; }
    if (m === off && k < best) best = k;
  }
  return best;
}
export function lightsHit(size: number, p: number) {
  const y = Math.floor(p / size), x = p % size;
  return [[y, x], [y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < size && b < size).map(([a, b]) => a * size + b);
}

export type SeqP = Coach & { rounds: { shown: number[]; next: number[]; rule: string }[] };
function sequence(r: R, l: number): SeqP {
  const make = (): { shown: number[]; next: number[]; rule: string } => {
    const kinds = [["add"], ["add", "sub"], ["add", "double", "alt"], ["grow", "alt", "double"], ["grow", "interleave", "doubleplus"]][l - 1];
    const k = pick(r, kinds);
    let xs: number[] = [];
    let rule = "";
    if (k === "add") { const s = int(r, 1, 10), d = int(r, 2, l <= 1 ? 5 : 9); xs = Array.from({ length: 7 }, (_, i) => s + d * i); rule = `add ${d}`; }
    if (k === "sub") { const d = int(r, 2, 8), s = d * 7 + int(r, 0, 9); xs = Array.from({ length: 7 }, (_, i) => s - d * i); rule = `take away ${d}`; }
    if (k === "double") { const s = int(r, 1, 3); xs = Array.from({ length: 7 }, (_, i) => s * 2 ** i); rule = "double it"; }
    if (k === "alt") { const a = int(r, 2, 6), b = int(r, 1, a - 1), s = int(r, 1, 10); xs = [s]; for (let i = 1; i < 7; i++) xs.push(xs[i - 1] + (i % 2 ? a : -b)); rule = `add ${a}, take away ${b}`; }
    if (k === "grow") { const s = int(r, 1, 5); xs = [s]; for (let i = 1; i < 7; i++) xs.push(xs[i - 1] + i); rule = "add one more each time"; }
    if (k === "interleave") { const a = int(r, 1, 5), b = int(r, 20, 30), d = int(r, 2, 4); xs = Array.from({ length: 7 }, (_, i) => (i % 2 ? b - d * ((i - 1) / 2) : a + d * (i / 2))); rule = "two patterns taking turns"; }
    if (k === "doubleplus") { const s = int(r, 1, 3); xs = [s]; for (let i = 1; i < 7; i++) xs.push(xs[i - 1] * 2 + 1); rule = "double it, add one"; }
    return { shown: xs.slice(0, 5), next: xs.slice(5, 7), rule };
  };
  const rounds = [make(), make(), make()];
  return { rounds, ...coach("Number patterns: the child types the next two numbers.",
    ["Look at the jump from each number to the next.", "Are the jumps the same, growing, or taking turns?", "Try the rule on every pair before you trust it."],
    "What was the rule, in your own words?", rounds.flatMap((x) => x.next)) };
}

export const HEAVY_THINGS = ["apple", "banana", "lemon", "carrot", "egg", "tangerine", "grapes", "chestnut"];
export type HeavyP = Coach & { items: string[]; order: number[]; facts: [number, number][] };
function heavy(r: R, l: number): HeavyP {
  const n = [3, 4, 4, 5, 5][l - 1];
  const items = shuffle(r, HEAVY_THINGS).slice(0, n);
  const order = shuffle(r, items.map((_, i) => i)); // order[0] lightest
  // Facts are [heavier, lighter]. Neighbours in the order always appear, so the order is certain.
  let facts: [number, number][] = order.slice(1).map((h, i) => [h, order[i]]);
  if (l >= 4) facts.push([order[n - 1], order[0]]);
  facts = shuffle(r, facts);
  return { items, order, facts, ...coach("Scales show which of two things is heavier; put all of them in order from lightest to heaviest.",
    ["Find the thing that is never the heavier one on any scale.", "Which thing is lighter than everything it is weighed against?", "Build the line one scale at a time."],
    "How did you find the lightest one?") };
}

/* ===================== Shapes and space ===================== */

export type MirrorP = Coach & { w: number; h: number; cells: boolean[]; axis: "v" | "h" };
function mirror(r: R, l: number): MirrorP {
  const axis = l >= 4 && r() < 0.5 ? "h" : "v";
  const [w, h] = [[4, 4], [6, 5], [6, 6], [8, 6], [8, 7]][l - 1];
  const cells = Array.from({ length: w * h }, () => false);
  const half = (i: number) => (axis === "v" ? i % w < w / 2 : Math.floor(i / w) < h / 2);
  const n = [3, 5, 7, 9, 11][l - 1];
  const pool = shuffle(r, cells.map((_, i) => i).filter(half));
  for (const i of pool.slice(0, n)) cells[i] = true;
  return { w, h, cells, axis, ...coach(`Complete a picture so it is symmetrical across a ${axis === "v" ? "line down the middle" : "line across the middle"}.`,
    ["Each square has a twin the same distance from the mirror line.", "Count how far a square is from the line, then count the same on the other side.", "Do the squares next to the line first."],
    "How did you know where each twin square went?") };
}

export type TurnP = Coach & { cells: [number, number][]; turn: 1 | 2 | 3 };
function turn(r: R, l: number): TurnP {
  const size = [3, 4, 4, 5, 6][l - 1];
  for (let tries = 0; tries < 200; tries++) {
    const cells: [number, number][] = [[0, 0]];
    while (cells.length < size) {
      const [y, x] = pick(r, cells);
      const [dy, dx] = pick(r, [[0, 1], [1, 0], [0, -1], [-1, 0]] as const);
      if (!cells.some(([a, b]) => a === y + dy && b === x + dx)) cells.push([y + dy, x + dx]);
    }
    const norm = normCells(cells);
    const t = (l <= 2 ? 1 : l <= 3 ? pick(r, [1, 2] as const) : pick(r, [1, 2, 3] as const)) as 1 | 2 | 3;
    if (sameShape(rotate(norm, t), norm)) continue; // turning must change it
    if (Math.max(...norm.map((c) => c[0])) > 3 || Math.max(...norm.map((c) => c[1])) > 3) continue;
    return { cells: norm, turn: t, ...coach(`Paint the shape after it turns ${t === 2 ? "a half turn" : t === 1 ? "a quarter turn clockwise" : "a quarter turn anticlockwise"}.`,
      ["Pick one square, like the top one, and follow where it goes.", "On a quarter turn, a row going across ends up going down.", "Turn the screen in your head, or tilt your head."],
      "Which square did you follow to make the turn?") };
  }
  return { cells: [[0, 0], [0, 1], [1, 0]], turn: 1, ...coach("Turn the L shape.", ["Follow one square."], "Which square did you follow?") };
}
export function normCells(cs: [number, number][]): [number, number][] {
  const my = Math.min(...cs.map((c) => c[0])), mx = Math.min(...cs.map((c) => c[1]));
  return cs.map(([y, x]) => [y - my, x - mx] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
export function rotate(cs: [number, number][], quarterTurns: number): [number, number][] {
  let out = cs;
  for (let k = 0; k < quarterTurns; k++) out = out.map(([y, x]) => [x, -y] as [number, number]); // clockwise
  return normCells(out);
}
export const sameShape = (a: [number, number][], b: [number, number][]) => {
  const A = normCells(a), B = normCells(b);
  return A.length === B.length && A.every((c, i) => c[0] === B[i][0] && c[1] === B[i][1]);
};

export type RouteP = Coach & { size: number; start: number; goal: number; rocks: number[]; relative: boolean; best: number };
const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // up, right, down, left
function route(r: R, l: number): RouteP {
  const size = l <= 1 ? 4 : l <= 3 ? 5 : 6;
  const relative = l >= 4;
  for (let tries = 0; tries < 500; tries++) {
    const cells = shuffle(r, Array.from({ length: size * size }, (_, i) => i));
    const [start, goal] = cells;
    const rocks = cells.slice(2, 2 + [2, 4, 6, 8, 10][l - 1]);
    const best = shortest(size, start, goal, rocks);
    if (best === undefined || best < [3, 4, 5, 6, 7][l - 1]) continue;
    return { size, start, goal, rocks, relative, best, ...coach(relative
      ? "Program a robot with forward, turn left and turn right to reach the star without hitting rocks. It starts facing right."
      : "Program a robot with arrow moves to reach the star without hitting rocks.",
      ["Trace the path with your finger first.", relative ? "Turning doesn't move the robot. It only changes where it faces." : "Count the squares in each straight part of the path.", "Run it, watch where it bumps, and fix just that part."],
      "How did you find the bug when the robot went wrong?") };
  }
  return route(rng("route-fallback"), 1);
}
function shortest(size: number, start: number, goal: number, rocks: number[]) {
  const dist = new Map<number, number>([[start, 0]]);
  const q = [start];
  while (q.length) {
    const v = q.shift()!;
    if (v === goal) return dist.get(v);
    const y = Math.floor(v / size), x = v % size;
    for (const [dy, dx] of DIRS) {
      const a = y + dy, b = x + dx, w = a * size + b;
      if (a < 0 || b < 0 || a >= size || b >= size || rocks.includes(w) || dist.has(w)) continue;
      dist.set(w, dist.get(v)! + 1);
      q.push(w);
    }
  }
  return undefined;
}

export type CubesP = Coach & { rounds: { w: number; d: number; heights: number[] }[] };
function cubes(r: R, l: number): CubesP {
  const make = () => {
    const [w, d] = [[2, 2], [3, 2], [3, 3], [3, 3], [4, 3]][l - 1];
    const maxH = [2, 3, 3, 4, 4][l - 1];
    for (let tries = 0; ; tries++) {
      const heights = Array.from({ length: w * d }, () => int(r, l <= 2 ? 1 : 0, maxH));
      if (!heights.some((h) => h > 0)) heights[0] = 2;
      // Every tower's top must show, or a tower could hide behind another and the count can't be known.
      if (towersVisible(w, d, heights) || tries > 200) return { w, d, heights };
    }
  };
  const rounds = [make(), make()];
  return { rounds, ...coach("Count every cube in a stack, including the ones hidden underneath.",
    ["Every cube on top is sitting on cubes below it, all the way to the floor.", "Count each tower: how tall is it?", "Add the towers up, one row at a time."],
    "How did you count the cubes you couldn't see?", rounds.map((x) => x.heights.reduce((a, b) => a + b, 0))) };
}

// The stack is drawn in this projection (see Stack in shapes.tsx): x right-down, z left-down, y up.
export const CUBE_A = 22, CUBE_B = 12, CUBE_C = 24;
const cubeAt = (gx: number, gz: number, gy: number): [number, number] => [(gx - gz) * CUBE_A, (gx + gz) * CUBE_B - gy * CUBE_C];
function inside(pt: [number, number], poly: [number, number][]) {
  // convex polygon, either winding
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
    const c = (x2 - x1) * (pt[1] - y1) - (y2 - y1) * (pt[0] - x1);
    if (Math.abs(c) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}
export function towersVisible(w: number, d: number, heights: number[]) {
  const cubes: [number, number, number][] = [];
  for (let gz = 0; gz < d; gz++) for (let gx = 0; gx < w; gx++) for (let gy = 0; gy < heights[gz * w + gx]; gy++) cubes.push([gx, gz, gy]);
  const key = (c: [number, number, number]) => (c[0] + c[1]) * 100 + c[2];
  const hex = ([x, z, y]: [number, number, number]) => [cubeAt(x, z, y + 1), cubeAt(x + 1, z, y + 1), cubeAt(x + 1, z, y), cubeAt(x + 1, z + 1, y), cubeAt(x, z + 1, y), cubeAt(x, z + 1, y + 1)];
  for (let gz = 0; gz < d; gz++) for (let gx = 0; gx < w; gx++) {
    const h = heights[gz * w + gx];
    if (!h) continue;
    const top: [number, number, number] = [gx, gz, h - 1];
    const later = cubes.filter((c) => key(c) > key(top)).map(hex);
    let seen = 0, n = 0;
    for (let u = 0.15; u < 0.9; u += 0.175) for (let v = 0.15; v < 0.9; v += 0.175) {
      n++;
      const pt = cubeAt(gx + u, gz + v, h);
      if (!later.some((poly) => inside(pt, poly))) seen++;
    }
    if (seen / n < 0.25) return false; // at least a corner of the top must show
  }
  return true;
}

/* ===================== Memory ===================== */

export const OBJECTS = ["apple", "banana", "key", "duck", "bell", "kite", "crown", "candle", "egg", "spoon", "umbrella", "teddy-bear", "ball", "car", "bread", "feather", "crayon", "lemon", "carrot", "rock"];

export type MissingP = Coach & { rounds: { shown: string[]; gone: string; choices: string[]; reshuffle: boolean }[]; ms: number };
function missing(r: R, l: number): MissingP {
  const n = [4, 5, 6, 7, 8][l - 1];
  const rounds = [0, 1, 2].map(() => {
    const shown = shuffle(r, OBJECTS).slice(0, n);
    const gone = pick(r, shown);
    const others = shuffle(r, OBJECTS.filter((o) => !shown.includes(o))).slice(0, 2);
    return { shown, gone, choices: shuffle(r, [...shown, ...others]), reshuffle: l >= 3 };
  });
  return { rounds, ms: [5000, 5000, 6000, 6000, 6000][l - 1], ...coach("Remember a set of objects; one disappears; find which.",
    ["Try saying the names quietly while you look.", "Make a little story with the things, like the duck holds the key.", "Count them as you look so you know how many there were."],
    "What trick helped you remember?") };
}

export type PairsP = Coach & { cards: string[]; cols: number };
function pairs(r: R, l: number): PairsP {
  const n = [4, 6, 6, 8, 10][l - 1];
  const cards = shuffle(r, [...shuffle(r, OBJECTS).slice(0, n)].flatMap((o) => [o, o]));
  return { cards, cols: n <= 4 ? 4 : n <= 6 ? 4 : n <= 8 ? 4 : 5, ...coach("Matching pairs memory game: flip two cards at a time.",
    ["Flip a card you haven't seen before, not one you already know.", "Say each picture and where it was: duck, top corner.", "When you see a picture the second time, remember its twin's spot."],
    "How did you remember where things were?") };
}

export type PlacesP = Coach & { size: number; things: { o: string; at: number }[]; ms: number };
function places(r: R, l: number): PlacesP {
  const size = l <= 2 ? 3 : 4;
  const k = [3, 4, 5, 5, 6][l - 1];
  const spots = shuffle(r, Array.from({ length: size * size }, (_, i) => i)).slice(0, k);
  const things = shuffle(r, OBJECTS).slice(0, k).map((o, i) => ({ o, at: spots[i] }));
  return { size, things, ms: [5000, 6000, 6000, 7000, 7000][l - 1], ...coach("Remember where objects sit on a grid, then put them back.",
    ["Notice which things are in corners or the middle.", "Link things in pairs: the key is right under the duck.", "Put back the ones you're sure of first."],
    "Which ones were easiest to remember, and why?") };
}

export type EchoP = Coach & { rounds: number[][]; backwards: boolean };
function echo(r: R, l: number): EchoP {
  const backwards = l >= 3;
  const len = [3, 4, 3, 4, 5][l - 1];
  const rounds = [len, len, len + 1].map((n) => Array.from({ length: n }, () => int(r, 1, 9)));
  return { rounds, backwards, ...coach(`Digits appear one at a time; type them ${backwards ? "backwards" : "in the same order"}.`,
    ["Say the numbers in your head as they come.", "Group them: 4 7 2 9 is easier as 47, 29.", backwards ? "Picture them in a row, then read the row from the end." : "Keep repeating them until it's your turn."],
    "What did you do in your head to hold on to the numbers?") };
}

/* ===================== Focus ===================== */

export type ChangesP = Coach & { cols: number; rows: number; left: string[]; right: string[]; diffs: number[] };
function changes(r: R, l: number): ChangesP {
  const [cols, rows] = [[3, 3], [4, 3], [4, 4], [5, 4], [5, 5]][l - 1];
  const left = Array.from({ length: cols * rows }, () => pick(r, OBJECTS.slice(0, 12)));
  const right = [...left];
  const diffs = shuffle(r, left.map((_, i) => i)).slice(0, [2, 3, 3, 4, 5][l - 1]);
  for (const i of diffs) right[i] = pick(r, OBJECTS.filter((o) => o !== left[i]).slice(0, 14));
  return { cols, rows, left, right, diffs, ...coach("Two shelves; the right one has a few things changed. Tap every change on the right.",
    ["Go row by row, left shelf then right shelf.", "Look at one spot at a time, not the whole picture.", "Check the corners: changes like to hide there."],
    "How did you search so you didn't miss any?") };
}

export const INKS = [
  { id: "red", word: "RED", c: "oklch(58% 0.2 28)" },
  { id: "blue", word: "BLUE", c: "oklch(55% 0.16 255)" },
  { id: "green", word: "GREEN", c: "oklch(58% 0.15 150)" },
  { id: "yellow", word: "YELLOW", c: "oklch(80% 0.16 90)" },
];
export type InkP = Coach & { trials: { word: number; ink: number }[]; ms: number; blocks: boolean };
function ink(r: R, l: number): InkP {
  const trials = Array.from({ length: 12 }, () => {
    const inkI = int(r, 0, 3);
    let word = int(r, 0, 3);
    if (l >= 2 && r() < 0.75) while (word === inkI) word = int(r, 0, 3);
    return { word, ink: inkI };
  });
  return { trials, ms: [0, 4000, 3200, 2600, 2100][l - 1], blocks: l === 1, ...coach("Stroop: tap the colour of the ink, not the word.",
    ["Look at the colour, not the letters.", "Try squinting a little so the word is blurry.", "Slow is fine. Careful beats fast."],
    "What was hard about it, and what helped?") };
}

export type SwitchP = Coach & { trials: { n: number; rule: "odd" | "size" }[] };
function sw(r: R, l: number): SwitchP {
  const switchRate = [0.2, 0.3, 0.4, 0.5, 0.6][l - 1];
  let rule: "odd" | "size" = r() < 0.5 ? "odd" : "size";
  const trials = Array.from({ length: 12 }, () => {
    if (r() < switchRate) rule = rule === "odd" ? "size" : "odd";
    let n = int(r, 1, 9);
    while (n === 5) n = int(r, 1, 9);
    return { n, rule };
  });
  return { trials, ...coach("Task switching: blue card asks odd or even, orange card asks less or more than 5.",
    ["Check the card's colour before the number.", "Blue means odd or even. Orange means smaller or bigger than 5.", "Say the rule in your head each time."],
    "How did you keep track of which rule to use?") };
}

export type TrailP = Coach & { labels: string[]; pos: [number, number][] };
function trail(r: R, l: number): TrailP {
  const n = [8, 10, 12, 12, 14][l - 1];
  const mixed = l >= 4;
  const labels = mixed ? Array.from({ length: n }, (_, i) => (i % 2 ? "ABCDEFGHIJ"[(i - 1) / 2] : String(i / 2 + 1))) : Array.from({ length: n }, (_, i) => String(i + 1));
  const pos: [number, number][] = [];
  for (let guard = 0; pos.length < n && guard < 5000; guard++) {
    const p: [number, number] = [int(r, 8, 92), int(r, 8, 92)];
    if (pos.every(([x, y]) => (x - p[0]) ** 2 + (y - p[1]) ** 2 > 260)) pos.push(p);
  }
  return { labels, pos, ...coach(mixed ? "Tap circles in order, swapping between numbers and letters: 1, A, 2, B..." : "Tap the numbered circles in order, as fast as you can while staying careful.",
    ["Before you tap, look for where the next one is.", mixed ? "Say it out loud: 1, A, 2, B, 3, C." : "Your eyes can search ahead while your finger taps.", "Mistakes cost more time than going steady."],
    "What did your eyes do to find the next one quickly?") };
}

/* ===================== How the world works ===================== */

export const FLOAT_THINGS: { o: string; floats: boolean; why: string; tricky: boolean }[] = [
  { o: "apple", floats: true, why: "Apples have lots of air inside.", tricky: true },
  { o: "key", floats: false, why: "Metal is much heavier than the same amount of water.", tricky: false },
  { o: "duck", floats: true, why: "A rubber duck is hollow, full of air.", tricky: false },
  { o: "spoon", floats: false, why: "A metal spoon is dense, so it sinks.", tricky: false },
  { o: "rock", floats: false, why: "Rock is heavier than the same amount of water.", tricky: false },
  { o: "leaf", floats: true, why: "A leaf is light and flat.", tricky: false },
  { o: "coin", floats: false, why: "Coins are small but made of dense metal.", tricky: false },
  { o: "ice-cube", floats: true, why: "Ice is a bit lighter than the water it came from.", tricky: true },
  { o: "egg", floats: false, why: "A fresh egg is a little heavier than water.", tricky: true },
  { o: "grapes", floats: false, why: "Grapes are full of sugary juice, heavier than water.", tricky: true },
  { o: "tangerine", floats: true, why: "The peel is full of tiny air pockets, like a life jacket.", tricky: true },
  { o: "candle", floats: true, why: "Wax is a little lighter than water.", tricky: true },
  { o: "sponge", floats: true, why: "A dry sponge is full of air holes.", tricky: false },
  { o: "bolt", floats: false, why: "Steel is about eight times heavier than water.", tricky: false },
  { o: "feather", floats: true, why: "Feathers are very light and trap air.", tricky: false },
  { o: "paperclip", floats: false, why: "It's tiny, but it's metal, so it sinks.", tricky: true },
  { o: "crayon", floats: false, why: "Most crayons are a little heavier than water.", tricky: true },
  { o: "ball", floats: true, why: "A ball is full of air.", tricky: false },
];
export type FloatP = Coach & { things: number[] };
function float(r: R, l: number): FloatP {
  const trickyN = [1, 2, 2, 3, 4][l - 1];
  const idx = FLOAT_THINGS.map((_, i) => i);
  const things = shuffle(r, [
    ...shuffle(r, idx.filter((i) => FLOAT_THINGS[i].tricky)).slice(0, trickyN),
    ...shuffle(r, idx.filter((i) => !FLOAT_THINGS[i].tricky)).slice(0, 6 - trickyN),
  ]);
  return { things, ...coach("Predict whether each object sinks or floats, then test them in the tank.",
    ["Think about what it's made of, not just its size.", "Things with air inside often float.", "Metal and stone usually sink, even small bits."],
    "Which one surprised you, and why do you think it happened?") };
}

export type ShadowP = Coach & { balls: number[] };
function shadow(r: R, l: number): ShadowP {
  const balls = [0, 1, 2].map(() => (r() < 0.5 ? -1 : 1) * int(r, 30, l <= 2 ? 110 : 150));
  return { balls, ...coach("Move the sun across the sky so the tree's shadow touches the ball.",
    ["Shadows point away from the sun.", "A low sun makes a long shadow. A high sun makes a short one.", "Which side of the tree is the ball on? Put the sun on the other side."],
    "When is your shadow longest in the day, and why?") };
}

export const CHAINS: { links: string[]; names: string[] }[] = [
  { links: ["herb", "rabbit", "fox"], names: ["grass", "rabbit", "fox"] },
  { links: ["leaf", "bug", "bird", "eagle"], names: ["leaf", "caterpillar", "small bird", "eagle"] },
  { links: ["chestnut", "mouse", "snake", "eagle"], names: ["seeds", "mouse", "snake", "eagle"] },
  { links: ["seedling", "fish", "seal", "shark"], names: ["sea plants", "small fish", "seal", "shark"] },
  { links: ["sun", "herb", "rabbit", "fox"], names: ["sunlight", "grass", "rabbit", "fox"] },
  { links: ["sun", "leaf", "bug", "bird", "eagle"], names: ["sunlight", "leaf", "caterpillar", "small bird", "eagle"] },
];
export type ChainP = Coach & { chain: number; shuffled: number[] };
function chain(r: R, l: number): ChainP {
  const pool: number[] = [[0], [0, 1, 2], [1, 2, 3], [3, 4], [4, 5]][l - 1];
  const c = pick(r, pool);
  let shuffled = shuffle(r, CHAINS[c].links.map((_, i) => i));
  while (shuffled.every((v, i) => v === i)) shuffled = shuffle(r, shuffled);
  return { chain: c, shuffled, ...coach(`Order a food chain from where the energy starts to the top hunter: ${CHAINS[c].names.join(", ")} (shuffled).`,
    ["Start with the thing that doesn't eat anything else.", "Plants make their own food from sunlight.", "Each one gets eaten by the next one."],
    "What would happen to the others if one link disappeared?") };
}

export const SURFACES = [{ id: "carpet", name: "Carpet", grip: 0.55 }, { id: "wood", name: "Wood", grip: 1 }, { id: "ice", name: "Ice", grip: 1.7 }];
export type RampP = Coach & { spot: number; width: number; tries: number };
export const rampDistance = (height: number, surface: number) => Math.round(height * 14 * SURFACES[surface].grip);
function ramp(r: R, l: number): RampP {
  for (;;) {
    const h = int(r, 1, 5), s = int(r, 0, 2);
    const spot = rampDistance(h, s);
    if (spot < 15 || spot > 110) continue;
    return { spot, width: [16, 13, 10, 8, 6][l - 1], tries: [6, 5, 5, 4, 4][l - 1], ...coach("Choose ramp height and floor so the toy car stops in the parking spot.",
      ["Change just one thing each try, so you know what made the difference.", "Higher ramps send the car further.", "Smooth floors let it roll further. Carpet slows it down."],
      "What did you change between tries, and what did you learn?") };
  }
}

/* ===================== AI ===================== */

// Teach the robot: it learns from the examples the child picks (nearest match), then sorts new ones.
export type Monster = { color: number; horns: boolean; spots: boolean; big: boolean };
export type TeachP = Coach & { pool: Monster[]; test: Monster[]; rule: "horns" | "spots" | "hornsAndBig"; pickN: number };
export const MONSTER_COLORS = ["oklch(72% 0.15 150)", "oklch(70% 0.15 300)", "oklch(78% 0.14 70)"];
export const isGrumpy = (m: Monster, rule: TeachP["rule"]) => (rule === "horns" ? m.horns : rule === "spots" ? m.spots : m.horns && m.big);
export function robotGuess(train: Monster[], rule: TeachP["rule"], m: Monster): boolean | null {
  const d = (a: Monster, b: Monster) => Number(a.color !== b.color) + Number(a.horns !== b.horns) + Number(a.spots !== b.spots) + Number(a.big !== b.big);
  if (!train.length) return null;
  const best = Math.min(...train.map((t) => d(t, m)));
  const near = train.filter((t) => d(t, m) === best).map((t) => isGrumpy(t, rule));
  const yes = near.filter(Boolean).length, no = near.length - yes;
  return yes === no ? null : yes > no;
}
function bestTeaching(pool: Monster[], test: Monster[], rule: TeachP["rule"], k: number) {
  let best = 0;
  const rec = (start: number, chosen: Monster[]) => {
    if (best === test.length) return;
    if (chosen.length === k) { best = Math.max(best, test.filter((m) => robotGuess(chosen, rule, m) === isGrumpy(m, rule)).length); return; }
    for (let i = start; i < pool.length; i++) rec(i + 1, [...chosen, pool[i]]);
  };
  rec(0, []);
  return best;
}
function teach(r: R, l: number): TeachP {
  const rule = l <= 2 ? "horns" : l <= 4 ? "spots" : "hornsAndBig";
  const all: Monster[] = [];
  for (let c = 0; c < 3; c++) for (const h of [false, true]) for (const s of [false, true]) for (const b of [false, true]) all.push({ color: c, horns: h, spots: s, big: b });
  const pickN = [4, 4, 5, 5, 6][l - 1];
  let pool: Monster[] = [], test: Monster[] = [];
  // Only deal a pool where some choice of examples teaches the robot well enough to pass.
  for (let tries = 0; tries < 40; tries++) {
    const mixed = shuffle(r, all);
    pool = mixed.slice(0, 12);
    test = mixed.slice(12, 20);
    if (bestTeaching(pool, test, rule, pickN) >= test.length - 1) break;
  }
  return { pool, test, rule, pickN, ...coach("The child picks labelled examples to teach a robot which monsters are grumpy; the robot then sorts new monsters it has never seen.",
    ["The robot only knows the examples you show it.", "Show it both kinds, grumpy and friendly.", "If every grumpy example is the same colour, the robot might think colour is the reason."],
    "Why did your robot get some wrong, or why did it do well?") };
}

export type Step = { id: string; text: string; needs: string[]; oops: string };
export const CHEF_TASKS: { title: string; goal: string; steps: Step[]; extra: Step[] }[] = [
  {
    title: "Make a jam sandwich", goal: "a jam sandwich",
    steps: [
      { id: "bread", text: "Take two slices of bread", needs: [], oops: "" },
      { id: "open", text: "Open the jam jar", needs: [], oops: "" },
      { id: "spread", text: "Spread jam on one slice", needs: ["bread", "open"], oops: "The robot tried to spread jam it couldn't reach. Something wasn't ready yet." },
      { id: "top", text: "Put the other slice on top", needs: ["spread"], oops: "The robot stacked the bread before any jam was on it." },
    ],
    extra: [{ id: "x1", text: "Clap twice", needs: [], oops: "" }, { id: "x2", text: "Put the jam jar in the oven", needs: [], oops: "" }],
  },
  {
    title: "Plant a seed", goal: "a planted seed",
    steps: [
      { id: "pot", text: "Fill the pot with soil", needs: [], oops: "" },
      { id: "hole", text: "Poke a small hole in the soil", needs: ["pot"], oops: "The robot poked a hole in an empty pot. There was no soil yet." },
      { id: "seed", text: "Drop the seed in the hole", needs: ["hole"], oops: "The robot dropped the seed but there was no hole for it." },
      { id: "cover", text: "Cover the seed with soil", needs: ["seed"], oops: "The robot covered nothing. The seed wasn't in yet." },
      { id: "water", text: "Water the pot", needs: ["cover"], oops: "The robot watered the pot too early and washed things away." },
    ],
    extra: [{ id: "x1", text: "Sing to the plant", needs: [], oops: "" }, { id: "x2", text: "Put the pot in the freezer", needs: [], oops: "" }],
  },
  {
    title: "Wash your hands", goal: "clean hands",
    steps: [
      { id: "tap", text: "Turn the tap on", needs: [], oops: "" },
      { id: "wet", text: "Wet your hands", needs: ["tap"], oops: "The robot tried to wet its hands with no water running." },
      { id: "soap", text: "Rub soap on your hands", needs: ["wet"], oops: "The robot rubbed soap on dry hands. It wouldn't lather." },
      { id: "rinse", text: "Rinse the soap off", needs: ["soap", "tap"], oops: "The robot tried to rinse with the water off." },
      { id: "off", text: "Turn the tap off", needs: ["rinse"], oops: "The robot turned the water off before rinsing. Soapy hands." },
      { id: "dry", text: "Dry your hands on the towel", needs: ["off"], oops: "The robot dried its hands while the tap was still running everywhere." },
    ],
    extra: [{ id: "x1", text: "Eat the soap", needs: [], oops: "" }, { id: "x2", text: "Turn the tap on again", needs: [], oops: "" }],
  },
];
export type ChefP = Coach & { task: number; cards: string[]; extras: number };
function chef(r: R, l: number): ChefP {
  const task = [0, 0, 1, 1, 2][l - 1];
  const T = CHEF_TASKS[task];
  const extras = l <= 1 ? 0 : l <= 3 ? 1 : 2;
  const cards = shuffle(r, [...T.steps.map((s) => s.id), ...T.extra.slice(0, extras).map((s) => s.id)]);
  return { task, cards, extras, ...coach(`Put instruction cards in order so a robot that follows them exactly will ${T.title.toLowerCase()}; some cards are not needed.`,
    ["The robot does exactly what the cards say, nothing more.", "For each step, ask: is everything ready for it?", "Leave out cards that don't help reach the goal."],
    "Why does a robot, or an AI, need such exact instructions?") };
}

export const AI_THINGS: { text: string; ai: boolean; why: string; hard: boolean }[] = [
  { text: "A speaker you ask about the weather", ai: true, why: "It has to understand spoken words, which takes AI.", hard: false },
  { text: "A calculator", ai: false, why: "It follows fixed maths rules. No learning needed.", hard: false },
  { text: "A photo app that finds all pictures of your dog", ai: true, why: "Recognising a dog in a photo is something AI learned from examples.", hard: false },
  { text: "A light switch", ai: false, why: "On or off. Nothing to figure out.", hard: false },
  { text: "A video app choosing what to show you next", ai: true, why: "It guesses what you'll like from what millions of people watched.", hard: true },
  { text: "An alarm clock", ai: false, why: "It rings at the time you set. Same every day.", hard: false },
  { text: "An app that translates a sign into English", ai: true, why: "Translating languages is a big AI skill.", hard: false },
  { text: "A microwave timer", ai: false, why: "It counts down. That's all.", hard: false },
  { text: "Email that hides junk messages", ai: true, why: "A spam filter learned what junk looks like from lots of examples.", hard: true },
  { text: "Autocorrect fixing your spelling", ai: true, why: "It predicts the word you meant, learned from lots of writing.", hard: true },
  { text: "A traffic light on a timer", ai: false, why: "It switches on a fixed timer.", hard: true },
  { text: "A toy robot that plays one song when pressed", ai: false, why: "Looking like a robot doesn't make it AI. It does one fixed thing.", hard: true },
  { text: "A chatbot that answers questions", ai: true, why: "Chatbots are AI trained on huge amounts of text.", hard: false },
  { text: "A car that steers itself", ai: true, why: "It has to see and decide, using AI.", hard: false },
  { text: "A printed paper map", ai: false, why: "It's just paper. It can't do anything by itself.", hard: false },
  { text: "A robot vacuum that learns your room's shape", ai: true, why: "It builds a map and plans paths. That uses AI.", hard: true },
];
export const SHARE_THINGS: { text: string; ok: boolean; why: string }[] = [
  { text: "A maths question you're stuck on", ok: true, why: "Fine. Then check the answer yourself too." },
  { text: "Your home address", ok: false, why: "Never. Where you live is private." },
  { text: "A password", ok: false, why: "Passwords are only for you and your grown-ups." },
  { text: "An idea for a story about a dragon", ok: true, why: "Ideas are fun to share. No personal details in them." },
  { text: "Your full name and your school", ok: false, why: "Together these can tell a stranger where to find you." },
  { text: "What dinosaurs ate", ok: true, why: "A general question. Safe to ask." },
  { text: "A photo of your face", ok: false, why: "Photos of you are personal. Ask a grown-up first." },
  { text: "Your phone number", ok: false, why: "Keep it private. Only give it to people you know." },
  { text: "How to fold a paper plane", ok: true, why: "A how-to question is fine." },
  { text: "A friend's secret", ok: false, why: "It isn't yours to share, and chatbots may keep what you type." },
  { text: "Ideas for a birthday party game", ok: true, why: "Fine, as long as you leave out names and places." },
  { text: "Your birthday and where you were born", ok: false, why: "Personal details like these are used to pretend to be you." },
  { text: "Why the sky is blue", ok: true, why: "A science question. Safe to ask." },
  { text: "Your grown-up's bank card number", ok: false, why: "Never. Money details stay private." },
];
export type SortP = Coach & { items: number[] };
function isai(r: R, l: number): SortP {
  const hardN = [1, 2, 3, 4, 5][l - 1];
  const idx = AI_THINGS.map((_, i) => i);
  const items = shuffle(r, [...shuffle(r, idx.filter((i) => AI_THINGS[i].hard)).slice(0, hardN), ...shuffle(r, idx.filter((i) => !AI_THINGS[i].hard)).slice(0, 8 - hardN)]);
  return { items, ...coach("Sort everyday things into 'uses AI' and 'no AI'. AI means it learned from examples to recognise, predict or understand.",
    ["Does it do the exact same thing every time, or does it figure something out?", "Looking like a robot doesn't make something AI.", "If it understands words, pictures or what you like, it probably uses AI."],
    "What's one thing you use that you think has AI inside?") };
}
function share(r: R, l: number): SortP {
  const n = [6, 7, 8, 8, 8][l - 1];
  return { items: shuffle(r, SHARE_THINGS.map((_, i) => i)).slice(0, n), ...coach("Sort things into 'OK to type into a chatbot' and 'keep private'.",
    ["Would you tell this to a stranger on the bus?", "Things that say who you are or where you are stay private.", "Questions and ideas are usually fine."],
    "What would you do if a chatbot asked where you live?") };
}

/* ===================== registry ===================== */

const MAKERS = {
  line, ribbon, flash, fill, target, coins, wall, frog,
  garden, lights, sequence, heavy, mirror, turn, route, cubes,
  missing, pairs, places, echo, changes, ink, switch: sw, trail,
  float, shadow, chain, ramp, teach, chef, isai, share,
  ...PROBLEMS,
  ...REAL,
  ...SOLVE2,
  ...AI2,
  ...CHALLENGE,
} as const;
export type NewGameId = keyof typeof MAKERS;
export const isNewGame = (id: string): id is NewGameId => id in MAKERS;
export function makeGame(id: NewGameId, seed: string, level: number) {
  return MAKERS[id](rng(`${seed}:${id}:${L(level)}`), L(level));
}
