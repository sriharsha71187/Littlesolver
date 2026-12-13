// Challenge room: contest-style puzzles (in the spirit of maths olympiad and Kangaroo rounds, all
// original) for older kids, from about 10 up to 14. Every answer is built on screen: place, move,
// fold, weigh, trace, set. Same rules as every game: pure, seeded, level 1 to 5, answer keys here.
import { int, pick, shuffle, type Coach, type R } from "./rand";

const coach = (brief: string, hints: string[], followup: string): Coach => ({ brief, hints, followup, forbid: [] });
const perms = <T,>(xs: T[]): T[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((q) => [x, ...q])));

/* ---------- Magic shapes: place number tiles so every line adds to the same total ---------- */
export type MagicP = Coach & { kind: "tri6" | "tri9" | "sq9"; slots: [number, number][]; lines: number[][]; target: number; tiles: number[]; given: (number | null)[] };
const TRI6: [number, number][] = [[50, 8], [29, 50], [71, 50], [8, 92], [50, 92], [92, 92]];
const TRI6L = [[0, 1, 3], [0, 2, 5], [3, 4, 5]];
const TRI9: [number, number][] = [[50, 6], [36, 34], [64, 34], [22, 62], [78, 62], [8, 92], [36, 92], [64, 92], [92, 92]];
const TRI9L = [[0, 1, 3, 5], [0, 2, 4, 8], [5, 6, 7, 8]];
const SQ9: [number, number][] = [[18, 18], [50, 18], [82, 18], [18, 50], [50, 50], [82, 50], [18, 82], [50, 82], [82, 82]];
const SQ9L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const magicOk = (p: Pick<MagicP, "lines" | "target">, v: (number | null)[]) => v.every((x) => x !== null) && p.lines.every((ln) => ln.reduce((s, i) => s + (v[i] as number), 0) === p.target);
function solutions(lines: number[][], nums: number[], target: number, limit = 400) {
  const out: number[][] = [];
  for (const q of perms(nums)) { if (lines.every((ln) => ln.reduce((s, i) => s + q[i], 0) === target)) { out.push(q); if (out.length >= limit) break; } }
  return out;
}
// Triangle of 9: corners 0, 5, 8; side 0-5 has middles 1, 3; side 0-8 has 2, 4; side 5-8 has 6, 7.
function tri9Solutions(nums: number[], target: number) {
  const out: number[][] = [];
  for (const a of nums) for (const b of nums) for (const c of nums) {
    if (a === b || b === c || a === c) continue;
    const rest = nums.filter((x) => x !== a && x !== b && x !== c);
    const need = [target - a - b, target - a - c, target - b - c];
    const pairs = (xs: number[], sum: number) => xs.flatMap((x, i) => xs.slice(i + 1).filter((y) => x + y === sum).map((y) => [x, y]));
    for (const p1 of pairs(rest, need[0])) {
      const r1 = rest.filter((x) => !p1.includes(x));
      for (const p2 of pairs(r1, need[1])) {
        const p3 = r1.filter((x) => !p2.includes(x));
        if (p3[0] + p3[1] !== need[2]) continue;
        const v = Array(9).fill(0);
        [v[0], v[5], v[8], v[1], v[3], v[2], v[4], v[6], v[7]] = [a, b, c, p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]];
        out.push(v);
        if (out.length >= 40) return out;
      }
    }
  }
  return out;
}
function magic(r: R, l: number): MagicP {
  const kind = (["tri6", "tri6", "tri9", "sq9", "sq9"] as const)[l - 1];
  const slots = kind === "tri6" ? TRI6 : kind === "tri9" ? TRI9 : SQ9;
  const lines = kind === "tri6" ? TRI6L : kind === "tri9" ? TRI9L : SQ9L;
  const shift = l === 5 ? int(r, 1, 4) : 0;
  const nums = Array.from({ length: slots.length }, (_, i) => i + 1 + shift);
  let target: number, sols: number[][];
  if (kind === "sq9") {
    target = 15 + 3 * shift;
    const lo = [2, 7, 6, 9, 5, 1, 4, 3, 8];
    const syms = [(i: number) => i, (i: number) => [2, 1, 0, 5, 4, 3, 8, 7, 6][i], (i: number) => [6, 3, 0, 7, 4, 1, 8, 5, 2][i], (i: number) => [8, 7, 6, 5, 4, 3, 2, 1, 0][i]];
    sols = [];
    for (const a of syms) for (const b of [(i: number) => i, (i: number) => [0, 3, 6, 1, 4, 7, 2, 5, 8][i]]) sols.push(lo.map((_, i) => lo[a(b(i))] + shift));
  } else {
    target = pick(r, kind === "tri6" ? [9, 10, 11, 12] : [17, 19, 20, 21, 23]);
    sols = kind === "tri6" ? solutions(lines, nums, target, 50) : tri9Solutions(nums, target);
  }
  const sol = pick(r, sols);
  const nGiven = [3, 1, 3, 2, 1][l - 1];
  // reveal corners first on triangles (they matter most), any squares on the magic square
  const order = kind === "sq9" ? shuffle(r, [0, 1, 2, 3, 5, 6, 7, 8]) : shuffle(r, kind === "tri6" ? [0, 3, 5, 1, 2, 4] : [0, 5, 8, 1, 2, 3, 4, 6, 7]);
  const given = sol.map(() => null as number | null);
  for (const i of order.slice(0, nGiven)) given[i] = sol[i];
  return { kind, slots, lines, target, tiles: shuffle(r, nums.filter((n) => !given.includes(n))), given, ...coach(`Place the number tiles so every ${kind === "sq9" ? "row, column and diagonal" : "side of the triangle"} adds up to ${target}.`,
    [kind === "sq9" ? "The middle square is in four lines. Which number belongs there?" : "The corners count in two sides each. Big or small numbers there?", "Add up all the tiles. How does that compare with the lines' totals?", "Fill the line with the fewest gaps first."],
    "What did you notice about the corners or the middle?") };
}

/* ---------- Matchstick maths: move one stick to make the sum true ---------- */
// Seven-segment digits: segments a b c d e f g (top, top-right, bottom-right, bottom, bottom-left, top-left, middle).
export const SEGS: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg", "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
const FROM_SEGS = Object.fromEntries(Object.entries(SEGS).map(([d, s]) => [s, d]));
// A glyph is a set of lit sticks: digits use a..g, the operator uses h (across) and v (up and down).
export type Glyph = { kind: "digit" | "op"; on: string };
export type MatchP = Coach & { glyphs: Glyph[]; eqAt: number };
export const glyphText = (g: Glyph) => (g.kind === "op" ? (g.on.includes("v") ? "+" : "-") : FROM_SEGS[[...g.on].sort().join("")] ?? "?");
export function matchTrue(glyphs: Glyph[], eqAt: number) {
  const left = glyphs.slice(0, eqAt).map(glyphText).join(""), right = glyphs.slice(eqAt).map(glyphText).join("");
  if (!/^\d+[+-]\d+$/.test(left) || !/^\d+$/.test(right)) return false;
  if (!glyphs.some((g) => g.kind === "op" && g.on.includes("h"))) return false;
  const [a, op, b] = left.split(/([+-])/);
  return (op === "+" ? +a + +b : +a - +b) === +right;
}
const sorted = (s: string) => [...s].sort().join("");
export function oneMoveFixes(glyphs: Glyph[], eqAt: number) {
  let n = 0;
  const slots = (g: Glyph) => (g.kind === "op" ? "hv" : "abcdefg");
  glyphs.forEach((g, i) => [...g.on].forEach((s) => {
    glyphs.forEach((h, j) => [...slots(h)].forEach((t) => {
      if (i === j && s === t) return;
      const next = glyphs.map((x) => ({ ...x }));
      next[i].on = next[i].on.replace(s, "");
      if (next[j].on.includes(t)) return;
      next[j].on = sorted(next[j].on + t);
      if (next.every((x) => x.kind === "op" ? x.on.includes("h") : FROM_SEGS[sorted(x.on)] !== undefined) && matchTrue(next, eqAt)) n++;
    }));
  }));
  return n;
}
function matches(r: R, l: number): MatchP {
  for (;;) {
    const twoDigit = l >= 4;
    const a = twoDigit ? int(r, 10, 49) : int(r, 1, 9), b = int(r, 1, 9);
    const op = l >= 3 && r() < 0.5 ? "-" : "+";
    const c = op === "+" ? a + b : a - b;
    if (c < 0 || (!twoDigit && c > 9) || c > 99) continue;
    const text = `${a}${op}${b}`;
    const glyphs: Glyph[] = [...text].map((ch) => (ch === "+" ? { kind: "op", on: "hv" } : ch === "-" ? { kind: "op", on: "h" } : { kind: "digit", on: SEGS[ch] }));
    const eqAt = glyphs.length;
    glyphs.push(...[...String(c)].map((ch) => ({ kind: "digit" as const, on: SEGS[ch] })));
    // break it with one move that still leaves real digits; at level 1-2 the move stays inside one digit
    const moves: Glyph[][] = [];
    glyphs.forEach((g, i) => [...g.on].forEach((s) => glyphs.forEach((h, j) => [...(h.kind === "op" ? "hv" : "abcdefg")].forEach((t) => {
      if ((i === j && s === t) || h.on.includes(t)) return;
      if (l <= 2 && i !== j) return;
      if (l === 3 && (g.kind === "op" || h.kind === "op")) return;
      const next = glyphs.map((x) => ({ ...x }));
      next[i].on = next[i].on.replace(s, ""); next[j].on = sorted(next[j].on + t);
      if (next.every((x) => x.kind === "op" ? x.on.includes("h") : FROM_SEGS[sorted(x.on)] !== undefined) && !matchTrue(next, eqAt)) moves.push(next);
    }))));
    if (!moves.length) continue;
    const puzzle = pick(r, moves);
    const fixes = oneMoveFixes(puzzle, eqAt);
    if (fixes < 1 || fixes > 3) continue;
    return { glyphs: puzzle, eqAt, ...coach("A matchstick sum is wrong. Move exactly one stick to make it true.",
      ["Which digits could become other digits by moving one stick?", "A plus sign can become a minus by taking its upright stick away.", "Try changing the answer, not just the numbers on the left."],
      "How did you decide which stick to move?") };
  }
}

/* ---------- Fold the cube: which faces end up opposite each other? ---------- */
export type NetP = Coach & { cells: [number, number][]; star: number; heart: number | null; opp: number[]; mode: "opposite" | "pairs" };
const NETS = [
  ["#...", "####", "#..."], ["#...", "####", ".#.."], ["#...", "####", "..#."], ["#...", "####", "...#"], [".#..", "####", ".#.."], [".#..", "####", "..#."],
  ["##..", ".###", ".#.."], ["##..", ".###", "..#."], ["##..", ".###", "...#"], ["##...", ".###.", "...#."].map((s) => s.slice(0, 4)), ["###..", "..###"],
  ["##..", ".##.", "..##"],
];
type V = [number, number, number];
const neg = (v: V): V => [-v[0], -v[1], -v[2]];
export function foldOpposites(cells: [number, number][]) {
  const at = new Map(cells.map((c, i) => [`${c[0]},${c[1]}`, i]));
  const normal: V[] = [];
  normal[0] = [0, 0, -1];
  const st: { i: number; n: V; u: V; v: V }[] = [{ i: 0, n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0] }];
  const seen = new Set([0]);
  while (st.length) {
    const { i, n, u, v } = st.pop()!;
    const [x, y] = cells[i];
    const go: [number, number, () => { n: V; u: V; v: V }][] = [
      [x + 1, y, () => ({ n: u, u: neg(n), v })], [x - 1, y, () => ({ n: neg(u), u: n, v })],
      [x, y + 1, () => ({ n: v, u, v: neg(n) })], [x, y - 1, () => ({ n: neg(v), u, v: n })],
    ];
    for (const [nx, ny, f] of go) {
      const j = at.get(`${nx},${ny}`);
      if (j === undefined || seen.has(j)) continue;
      seen.add(j);
      const s = f();
      normal[j] = s.n;
      st.push({ i: j, ...s });
    }
  }
  return cells.map((_, i) => normal.findIndex((m) => m[0] === -normal[i][0] && m[1] === -normal[i][1] && m[2] === -normal[i][2]));
}
function cubenet(r: R, l: number): NetP {
  const easy = [0, 1, 2, 3, 4, 5], hard = [6, 7, 8, 9, 10, 11];
  const rows = NETS[pick(r, l <= 2 ? easy : l === 3 ? [...easy, ...hard] : hard)];
  let cells: [number, number][] = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") cells.push([x, y]); }));
  // turn or flip the net so it doesn't always look the same
  const t = int(r, 0, 3), flip = r() < 0.5;
  cells = cells.map(([x, y]) => { let p: [number, number] = flip ? [-x, y] : [x, y]; for (let k = 0; k < t; k++) p = [-p[1], p[0]]; return p; });
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  cells = shuffle(r, cells.map(([x, y]) => [x - mx, y - my] as [number, number]));
  const opp = foldOpposites(cells);
  const star = int(r, 0, 5);
  const mode = l === 5 ? "pairs" : "opposite";
  return { cells, star, heart: null, opp, mode, ...coach(mode === "pairs" ? "A flat cube net. Pair up the faces that end up opposite each other when it's folded." : "A flat cube net with a star on one face. Fold it in your head: tap the face that ends up opposite the star.",
    ["Opposite faces never touch, not even at a corner, once the cube is folded.", "In a straight line of three squares, the first and the third end up opposite.", "Pick one square as the floor and fold the others up around it."],
    "How did you picture the cube folding?") };
}

/* ---------- Find the heavy coin: a balance scale and a limited number of weighings ---------- */
export type WeighP = Coach & { coins: number; weighs: number };
// The fake coin isn't chosen in advance: every weighing gives the result that leaves the most
// coins still possible, so only real reasoning (not a lucky guess) pins it down.
export function weighOutcome(cands: number[], left: number[], right: number[], r: () => number) {
  const L = cands.filter((c) => left.includes(c)), Rr = cands.filter((c) => right.includes(c)), O = cands.filter((c) => !left.includes(c) && !right.includes(c));
  const opts: [string, number[]][] = [["left", L], ["right", Rr], ["level", O]];
  const best = Math.max(...opts.map((o) => o[1].length));
  const tied = opts.filter((o) => o[1].length === best);
  const [side, keep] = tied[Math.floor(r() * tied.length)];
  return { side: side as "left" | "right" | "level", keep };
}
function weigh(r: R, l: number): WeighP {
  void r;
  const [coins, weighs] = ([[3, 1], [4, 2], [9, 2], [8, 2], [27, 3]] as const)[l - 1];
  return { coins, weighs, ...coach(`${coins} coins look the same, but one is a fake that's a little heavier. You may use the balance ${weighs} time${weighs > 1 ? "s" : ""}. Find the fake for certain.`,
    ["Coins you leave off the scale tell you something too.", "Split the coins into three groups, not two.", "Each weighing should leave as few coins as possible still under suspicion."],
    "Why split into three groups rather than two?") };
}

/* ---------- Truth or fib island: islanders always tell the truth or always fib ---------- */
export type LiarSay = { kind: "is" | "isnt" | "same" | "diff" | "some" | "exactly"; who: number; k?: number };
export type LiarsP = Coach & { names: string[]; says: LiarSay[]; truth: boolean[] };
export function sayHolds(s: LiarSay, speaker: number, t: boolean[]) {
  switch (s.kind) {
    case "is": return t[s.who];
    case "isnt": return !t[s.who];
    case "same": return t[s.who] === t[speaker];
    case "diff": return t[s.who] !== t[speaker];
    case "some": return t.some((x) => !x);
    case "exactly": return t.filter((x) => !x).length === s.k;
  }
}
export const sayText = (s: LiarSay, names: string[]) => ({
  is: `${names[s.who]} tells the truth.`, isnt: `${names[s.who]} is a fibber.`, same: `${names[s.who]} and I are the same kind.`,
  diff: `${names[s.who]} and I are different kinds.`, some: "At least one of us is a fibber.", exactly: `Exactly ${s.k} of us ${s.k === 1 ? "is a fibber" : "are fibbers"}.`,
})[s.kind];
export function liarSolutions(p: Pick<LiarsP, "says">) {
  const n = p.says.length, out: boolean[][] = [];
  for (let m = 0; m < 1 << n; m++) { const t = Array.from({ length: n }, (_, i) => !!(m & (1 << i))); if (p.says.every((s, i) => sayHolds(s, i, t) === t[i])) out.push(t); }
  return out;
}
function liars(r: R, l: number): LiarsP {
  const n = [2, 3, 3, 4, 5][l - 1];
  // Statements about one other person can't settle anything on their own (swap everyone and they still
  // hold), so at least one islander always talks about the whole group.
  const kinds: LiarSay["kind"][] = l <= 2 ? ["is", "isnt"] : l === 3 ? ["is", "isnt", "same", "diff"] : ["is", "isnt", "same", "diff", "exactly"];
  const names = shuffle(r, ["Ada", "Bo", "Cy", "Dot", "Eve", "Fin", "Gil", "Hal"]).slice(0, n);
  for (;;) {
    const whole = int(r, 0, n - 1);
    const says: LiarSay[] = names.map((_, i) => {
      const kind = i === whole ? pick(r, l >= 4 ? ["some", "exactly"] as const : ["some"] as const) : pick(r, kinds);
      let who = int(r, 0, n - 2); if (who >= i) who++;
      return { kind, who, k: kind === "exactly" ? int(r, 1, n - 1) : undefined };
    });
    const sols = liarSolutions({ says });
    if (sols.length !== 1) continue;
    if (sols[0].every(Boolean) || sols[0].every((x) => !x)) { if (r() < 0.7) continue; }
    return { names, says, truth: sols[0], ...coach(`On Truth or Fib island, everyone either always tells the truth or always fibs. ${n} islanders each say something. Work out who is who.`,
      ["Suppose the first one tells the truth. What follows? Then suppose they fib.", "If someone says 'X is a fibber', the two of them must be different kinds.", "A statement that would be a lie in every case can't come from a truth-teller."],
      "Which islander did you start with, and why?") };
  }
}

/* ---------- Clock puzzles: set the hands ---------- */
export type ClockP = Coach & { kind: "add" | "back" | "mirror" | "fast" | "mirrorAdd"; shown: number; mins: number; answer: number; text: string };
const hm12 = (m: number) => { const t = ((m % 720) + 720) % 720; return `${Math.floor(t / 60) || 12}:${String(t % 60).padStart(2, "0")}`; };
export const mirrorOf = (t: number) => (720 - (t % 720)) % 720;
function clock(r: R, l: number): ClockP {
  const shown = int(r, 0, 143) * 5;
  const kind = (["add", "back", "mirror", "fast", "mirrorAdd"] as const)[l - 1];
  const mins = kind === "add" ? pick(r, [30, 45, 75, 90, 105]) : kind === "back" ? pick(r, [35, 50, 85, 110, 135]) : kind === "fast" ? pick(r, [10, 15, 20, 25]) : kind === "mirrorAdd" ? pick(r, [40, 55, 70, 95]) : 0;
  const answer = ({ add: shown + mins, back: shown - mins + 720, mirror: mirrorOf(shown), fast: mirrorOf(shown) - mins + 720, mirrorAdd: mirrorOf(shown) + mins })[kind] % 720;
  const text = ({
    add: `The bus left at ${hm12(shown)} and the trip takes ${mins} minutes. Set the clock to when it arrives.`,
    back: `The cake comes out at ${hm12(shown)} after baking for ${mins} minutes. Set the clock to when it went in.`,
    mirror: "This is a clock seen in a mirror. Set the real clock to the real time.",
    fast: `This clock is seen in a mirror, and it's ${mins} minutes fast. Set the real clock to the real time.`,
    mirrorAdd: `This clock is seen in a mirror. Practice starts ${mins} minutes after the real time. Set the clock to when practice starts.`,
  })[kind];
  return { kind, shown, mins, answer, text, ...coach(`Clock puzzle: ${text}`,
    ["Move the minute hand first, then check the hour hand.", kind.startsWith("mirror") || kind === "fast" ? "In a mirror, left and right swap. A hand pointing to 2 really points to 10." : "Going past the hour? Count to the hour first, then the rest.", "Check: does your answer make sense with the story?"],
    "What trick did you use for the minutes past the hour?") };
}

/* ---------- One-line drawing: trace every line exactly once without lifting your pencil ---------- */
export type TraceP = Coach & { pts: [number, number][]; edges: [number, number][] };
function trace(r: R, l: number): TraceP {
  const [w, h, ne, diag] = ([[3, 2, 5, false], [3, 3, 7, false], [3, 3, 9, true], [4, 3, 11, true], [4, 3, 14, true]] as const)[l - 1];
  const pts: [number, number][] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pts.push([x, y]);
  const all: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const dx = Math.abs(pts[i][0] - pts[j][0]), dy = Math.abs(pts[i][1] - pts[j][1]);
    if (dx + dy === 1 || (diag && dx === 1 && dy === 1)) all.push([i, j]);
  }
  for (;;) {
    const edges = shuffle(r, all).slice(0, ne);
    const deg = pts.map((_, i) => edges.filter((e) => e.includes(i)).length);
    const used = pts.map((_, i) => i).filter((i) => deg[i] > 0);
    const odd = used.filter((i) => deg[i] % 2).length;
    if (odd !== 0 && odd !== 2) continue;
    if (l >= 3 && odd !== 2) continue;
    // connected
    const seen = new Set([used[0]]); const st = [used[0]];
    while (st.length) { const u = st.pop()!; for (const [a, b] of edges) { const v = a === u ? b : b === u ? a : -1; if (v >= 0 && !seen.has(v)) { seen.add(v); st.push(v); } } }
    if (seen.size !== used.length) continue;
    // crossing diagonals in one square would look like a dot that isn't there: allow only one per square
    const crosses = edges.some(([a, b]) => edges.some(([c, d]) => { const A = pts[a], B = pts[b], C = pts[c], D = pts[d]; return a !== c && Math.abs(A[0] - B[0]) === 1 && Math.abs(A[1] - B[1]) === 1 && Math.min(A[0], B[0]) === Math.min(C[0], D[0]) && Math.min(A[1], B[1]) === Math.min(C[1], D[1]) && Math.abs(C[0] - D[0]) === 1 && Math.abs(C[1] - D[1]) === 1 && !(a === c && b === d); }));
    if (crosses) continue;
    return { pts, edges, ...coach("Draw over every line exactly once without lifting your pencil. Tap dots to draw from one to the next.",
      ["Count the lines at each dot. Odd or even?", "If two dots have an odd number of lines, start at one of them and finish at the other.", "Don't leave a part you can only reach by a line you've already used."],
      "Where did you start, and how did you choose?") };
  }
}
export const oddDots = (p: TraceP) => p.pts.map((_, i) => i).filter((i) => p.edges.filter((e) => e.includes(i)).length % 2 === 1);

/* ---------- Digit tiles: place the tiles to make the sum true ---------- */
export type DigitsP = Coach & { a: string; b: string; c: string; op: "+" | "-" | "×"; tiles: number[] };
// a, b, c are patterns like "4_" where _ is a slot for a tile.
export function digitsOk(p: DigitsP, fill: number[]) {
  let k = 0;
  const num = (s: string) => [...s].map((ch) => (ch === "_" ? String(fill[k++]) : ch)).join("");
  const a = num(p.a), b = num(p.b), c = num(p.c);
  if ([a, b, c].some((x) => x.length > 1 && x[0] === "0") || fill.some((v) => v === undefined)) return false;
  return (p.op === "+" ? +a + +b : p.op === "-" ? +a - +b : +a * +b) === +c;
}
function digits(r: R, l: number): DigitsP {
  for (;;) {
    let a: number, b: number, op: DigitsP["op"];
    if (l === 1) { a = int(r, 2, 9); b = int(r, 2, 9); op = "+"; }
    else if (l === 2) { a = int(r, 12, 59); b = int(r, 12, 39); op = "+"; }
    else if (l === 3) { a = int(r, 40, 99); b = int(r, 40, 99); op = "+"; }
    else if (l === 4) { a = int(r, 120, 499); b = int(r, 110, 399); op = pick(r, ["+", "-"]); }
    else { a = int(r, 12, 49); b = int(r, 3, 9); op = "×"; }
    const c = op === "+" ? a + b : op === "-" ? a - b : a * b;
    if (c <= 0) continue;
    const s = `${a}|${b}|${c}`;
    const spots = [...s].map((ch, i) => (ch === "|" ? -1 : i)).filter((i) => i >= 0);
    const blanks = shuffle(r, spots).slice(0, [2, 3, 4, 5, 5][l - 1]).sort((x, y) => x - y);
    const tiles = blanks.map((i) => +s[i]);
    const pat = [...s].map((ch, i) => (blanks.includes(i) ? "_" : ch)).join("");
    const [pa, pb, pc] = pat.split("|");
    const p = { a: pa, b: pb, c: pc, op, tiles: shuffle(r, tiles) } as DigitsP;
    // more than a handful of ways in makes it a guessing game
    const ways = new Set(perms(tiles).filter((f) => digitsOk(p, f)).map((f) => f.join(""))).size;
    if (ways < 1 || ways > 2) continue;
    return { ...p, ...coach("Place the digit tiles in the empty boxes so the sum is true. Use every tile once.",
      ["Start with the ones column. What must the last digits make?", "Is there a carry into the next column?", "The biggest place value matters most: try the big digits there first."],
      "Which box did you fill first, and why?") };
  }
}

/* ---------- Fold and punch: fold the paper, punch holes, then picture it opened out ---------- */
export type FoldP = Coach & { size: number; folds: ("v" | "h")[]; punched: [number, number][]; holes: [number, number][] };
export function unfoldHoles(size: number, folds: ("v" | "h")[], punched: [number, number][]) {
  // sizes after each fold
  const dims: [number, number][] = [[size, size]];
  for (const f of folds) { const [w, h] = dims[dims.length - 1]; dims.push(f === "v" ? [w / 2, h] : [w, h / 2]); }
  let holes = punched.map(([x, y]) => [x, y] as [number, number]);
  for (let k = folds.length - 1; k >= 0; k--) {
    const [w, h] = dims[k];
    holes = holes.flatMap(([x, y]) => (folds[k] === "v" ? [[x, y], [w - 1 - x, y]] : [[x, y], [x, h - 1 - y]]) as [number, number][]);
  }
  const key = new Set<string>();
  return holes.filter(([x, y]) => (key.has(`${x},${y}`) ? false : (key.add(`${x},${y}`), true)));
}
function fold(r: R, l: number): FoldP {
  const size = [4, 4, 4, 8, 8][l - 1];
  const folds: ("v" | "h")[] = l === 1 ? ["v"] : l === 2 ? [pick(r, ["v", "h"] as const)] : l === 3 ? shuffle(r, ["v", "h"] as ("v" | "h")[]) : l === 4 ? [pick(r, ["v", "h"] as const), pick(r, ["v", "h"] as const)] : ["v", "h", pick(r, ["v", "h"] as const)];
  let [w, h] = [size, size];
  for (const f of folds) { if (f === "v") w /= 2; else h /= 2; }
  const n = [1, 2, 1, 2, 2][l - 1];
  const cells = shuffle(r, Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)] as [number, number])).slice(0, n);
  // the folded paper keeps the top-left part: fold right half onto the left, bottom half up onto the top
  return { size, folds, punched: cells, holes: unfoldHoles(size, folds, cells), ...coach(`A square of paper is folded ${folds.length} time${folds.length > 1 ? "s" : ""}, then holes are punched. Mark where the holes are when it's opened out.`,
    ["Each fold doubles the holes.", "A hole and its copy are mirror images across the fold line.", "Unfold one fold at a time, starting with the last one."],
    "How did you work out where the copies went?") };
}

/* ---------- Build from views: stack cubes so the front and side views match ---------- */
export type StackP = Coach & { n: number; front: number[]; side: number[]; goal: "any" | "fewest" | "most"; target: number };
export const viewsOf = (n: number, h: number[]) => ({
  front: Array.from({ length: n }, (_, c) => Math.max(...Array.from({ length: n }, (_, rw) => h[rw * n + c]))),
  side: Array.from({ length: n }, (_, rw) => Math.max(...Array.from({ length: n }, (_, c) => h[rw * n + c]))),
});
export function stackBounds(front: number[], side: number[]) {
  let most = 0;
  for (const s of side) for (const f of front) most += Math.min(s, f);
  let fewest = front.reduce((a, b) => a + b, 0) + side.reduce((a, b) => a + b, 0);
  for (const v of new Set([...front, ...side])) if (v > 0) fewest -= v * Math.min(front.filter((x) => x === v).length, side.filter((x) => x === v).length);
  return { most, fewest };
}
function stack(r: R, l: number): StackP {
  const n = [2, 3, 3, 3, 4][l - 1];
  for (;;) {
    const h = Array.from({ length: n * n }, () => (r() < 0.3 ? 0 : int(r, 1, 3)));
    const { front, side } = viewsOf(n, h);
    if (front.some((x) => x === 0) || side.some((x) => x === 0)) continue;
    const goal = l <= 3 ? "any" : l === 4 ? "fewest" : "most";
    const b = stackBounds(front, side);
    if (b.most === b.fewest) continue;
    return { n, front, side, goal, target: goal === "fewest" ? b.fewest : goal === "most" ? b.most : 0, ...coach(`Stack cubes on a ${n} x ${n} grid so the view from the front and the view from the side match the pictures${goal === "fewest" ? ", using as few cubes as possible" : goal === "most" ? ", using as many cubes as possible" : ""}.`,
      ["The front view shows the tallest tower in each column.", "The side view shows the tallest tower in each row.", goal === "fewest" ? "One tall tower can count for a row and a column at the same time." : goal === "most" ? "Each square can be as tall as the smaller of its row's and column's view." : "Start with the tallest towers, then fill in."],
      "How did you check both views at once?") };
  }
}

/* ---------- Gears: which way does each gear turn? ---------- */
export type GearsP = Coach & { gears: { x: number; y: number; r: number }[]; links: [number, number, "mesh" | "belt" | "cross"][]; jammed: boolean; canJam: boolean };
export function gearSpins(p: Pick<GearsP, "gears" | "links">) {
  const spin: (number | null)[] = p.gears.map(() => null);
  spin[0] = 1;
  const st = [0];
  let jam = false;
  while (st.length) {
    const u = st.pop()!;
    for (const [a, b, k] of p.links) {
      const v = a === u ? b : b === u ? a : -1;
      if (v < 0) continue;
      const want = k === "belt" ? spin[u]! : -spin[u]!;
      if (spin[v] === null) { spin[v] = want; st.push(v); } else if (spin[v] !== want) jam = true;
    }
  }
  return { spin: spin as number[], jam };
}
function gears(r: R, l: number): GearsP {
  const n = [3, 4, 5, 6, 6][l - 1];
  // Gears sit on a grid (3 x 2 at first, 4 x 2 once belts come in); neighbours mesh. A belt only joins
  // two gears in the same row with empty spots between them, so it never runs over another gear.
  const cols = l >= 3 ? 4 : 3;
  const all: [number, number][] = [];
  for (let y = 0; y < 2; y++) for (let x = 0; x < cols; x++) all.push([x, y]);
  for (;;) {
    const spots = shuffle(r, all).slice(0, n);
    const gs = spots.map(([x, y]) => ({ x, y, r: 0.5 }));
    const links: GearsP["links"] = [];
    const free: [number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = Math.abs(gs[i].x - gs[j].x), dy = Math.abs(gs[i].y - gs[j].y);
      if (dx + dy === 1) links.push([i, j, "mesh"]);
      else if (dy === 0 && dx >= 2 && !gs.some((g) => g.y === gs[i].y && g.x > Math.min(gs[i].x, gs[j].x) && g.x < Math.max(gs[i].x, gs[j].x))) free.push([i, j]);
    }
    if (l >= 3) {
      if (!free.length) continue;
      const [i, j] = pick(r, free);
      links.push([i, j, l >= 4 && r() < 0.6 ? "cross" : "belt"]);
    }
    const { spin, jam } = gearSpins({ gears: gs, links });
    if (spin.some((s) => s === null)) continue;
    if (jam && l < 5) continue;
    if (l === 5 && !jam && r() < 0.5) continue;
    return { gears: gs, links, jammed: jam, canJam: l === 5, ...coach(`Gear 1 turns clockwise. Mark which way every other gear turns${l >= 3 ? ". A belt turns both wheels the same way; a crossed belt turns them opposite ways" : ""}${l === 5 ? ". If two routes would push a gear opposite ways at once, nothing can turn: it's jammed" : ""}.`,
      ["Two gears that touch turn opposite ways.", "Follow the chain one gear at a time from gear 1.", l === 5 ? "Check every gear that can be reached two ways. Do both ways agree?" : "A straight belt keeps the same direction; a crossed belt flips it."],
      "How did you work out the last gear?") };
  }
}

/* ---------- Shade the fraction: some squares are cut into triangles ---------- */
export type ShadeP = Coach & { w: number; h: number; split: boolean[]; num: number; den: number; text: string };
// Pieces: each square is one piece (2 halves), or two triangles (1 half each). Target is in halves.
export const shadeHalves = (p: ShadeP) => (2 * p.w * p.h * p.num) / p.den;
function shade(r: R, l: number): ShadeP {
  const [w, h] = ([[2, 2], [4, 2], [4, 3], [4, 4], [4, 3]] as const)[l - 1];
  for (;;) {
    const split = Array.from({ length: w * h }, () => l >= 3 && r() < 0.4);
    const den = pick(r, ([[4, 2], [8, 4], [12, 6, 3, 24], [16, 8, 32], [24, 12, 6, 8]] as const)[l - 1]);
    const num = int(r, 1, den - 1);
    const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
    if (g(num, den) !== 1 && l >= 2) continue;
    const halves = (2 * w * h * num) / den;
    if (!Number.isInteger(halves)) continue;
    const tri = split.filter(Boolean).length;
    // odd number of halves needs a triangle
    if (halves % 2 === 1 && tri === 0) continue;
    if (l >= 3 && halves % 2 === 0 && r() < 0.6) continue;
    const text = `${num}/${den}`;
    return { w, h, split, num, den, text, ...coach(`Shade exactly ${text} of the whole shape. Some squares are cut into two triangles; each triangle is half a square.`,
      ["How many squares is the whole shape?", `Work out ${text} of that many squares.`, "Half a square? Use a triangle."],
      "How did you work out how many squares to shade?") };
  }
}

export const CHALLENGE = { magic, matches, cubenet, weigh, liars, clock, trace, digits, fold, stack, gears, shade };
