// Skill points, ranks, badges and per-area metrics. Built from a small local log of finished games.
import { changed } from "./storage";
// Local-only like the rest of progress (COPPA): nothing here leaves the device.
import { STRANDS, type Strand } from "./daily";
import { GAMES } from "./catalog";
import { loadLog, today } from "./progress";

export type Result = { t: string; game: string; area: Strand; good: boolean; clues: number; level: number; free?: boolean };
const KEY = "littlesolver.results.v1";

export function loadResults(): Result[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Result[]) : [];
  } catch {
    return [];
  }
}
export function recordResult(r: Omit<Result, "t">) {
  try {
    const all = loadResults();
    all.push({ ...r, t: today() });
    localStorage.setItem(KEY, JSON.stringify(all.slice(-800)));
    changed();
  } catch {
    // storage may be unavailable; the game still works
  }
}

/* ---------- points and ranks ---------- */
// Finishing counts, getting it right counts more, and working it out without a hint counts most.
export const pointsFor = (good: boolean, clues: number) => 10 + (good ? 10 : 0) + (good && clues === 0 ? 5 : 0);

export const RANKS = [
  { name: "Starter", at: 0 },
  { name: "Explorer", at: 60 },
  { name: "Tinkerer", at: 180 },
  { name: "Inventor", at: 400 },
  { name: "Expert", at: 800 },
  { name: "Master", at: 1500 },
];
export function rankOf(points: number) {
  let i = 0;
  while (i + 1 < RANKS.length && points >= RANKS[i + 1].at) i++;
  const next = RANKS[i + 1];
  return { index: i, name: RANKS[i].name, points, next: next?.name, toNext: next ? next.at - points : 0, progress: next ? (points - RANKS[i].at) / (next.at - RANKS[i].at) : 1 };
}
// The overall title uses bigger steps, since it adds up every area.
export const overallRank = (points: number) => rankOf(Math.floor(points / 4));

/* ---------- per-area metrics ---------- */
export type AreaStats = {
  area: Strand; points: number; played: number; solved: number; hintFree: number;
  recent: number; recentSolved: number; before: number; beforeSolved: number; games: number;
};
const daysAgo = (n: number) => {
  const d = new Date(); d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export function areaStats(results: Result[]): Record<Strand, AreaStats> {
  const wk = daysAgo(7), two = daysAgo(14);
  const out = Object.fromEntries(STRANDS.map((s) => [s, { area: s, points: 0, played: 0, solved: 0, hintFree: 0, recent: 0, recentSolved: 0, before: 0, beforeSolved: 0, games: 0 }])) as Record<Strand, AreaStats>;
  const seen = Object.fromEntries(STRANDS.map((s) => [s, new Set<string>()])) as Record<Strand, Set<string>>;
  for (const r of results) {
    const a = out[r.area];
    if (!a) continue;
    a.points += pointsFor(r.good, r.clues);
    a.played++;
    if (r.good) a.solved++;
    if (r.good && r.clues === 0) a.hintFree++;
    if (r.t > wk) { a.recent++; if (r.good) a.recentSolved++; }
    else if (r.t > two) { a.before++; if (r.good) a.beforeSolved++; }
    seen[r.area].add(r.game);
  }
  for (const s of STRANDS) out[s].games = seen[s].size;
  return out;
}
// Change in the share solved, this week against the week before. Null when there's too little to say.
export function trend(a: AreaStats): number | null {
  if (a.recent < 2 || a.before < 2) return null;
  return a.recentSolved / a.recent - a.beforeSolved / a.before;
}

/* ---------- badges ---------- */
export type Badge = { id: string; name: string; img: string; how: string; got: boolean; progress?: [number, number] };
function bestRun(results: Result[]) {
  let run = 0, best = 0;
  for (const r of results) { run = r.good && r.clues === 0 ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}
function bestStreak(dates: string[]) {
  const ds = [...new Set(dates)].sort();
  let best = 0, run = 0, prev = 0;
  for (const d of ds) {
    const n = Math.floor(Date.parse(d + "T12:00:00Z") / 86400000);
    run = n === prev + 1 ? run + 1 : 1;
    prev = n; best = Math.max(best, run);
  }
  return best;
}
export function badges(results: Result[]): Badge[] {
  const by = (s: Strand) => results.filter((r) => r.area === s && r.good).length;
  const areas = new Set(results.map((r) => r.area)).size;
  const games = new Set(results.filter((r) => r.area !== "science").map((r) => r.game)).size;
  const labs = new Set(results.filter((r) => r.area === "science" && r.good).map((r) => r.game)).size;
  const visits = loadLog().filter((d) => d.complete).map((d) => d.date);
  const streak = bestStreak(visits);
  const run = bestRun(results);
  const lvl5 = results.some((r) => r.good && r.level >= 5);
  const b = (id: string, name: string, img: string, how: string, have: number, need: number): Badge => ({ id, name, img, how, got: have >= need, progress: [Math.min(have, need), need] });
  return [
    b("first", "First game", "puzzle", "Finish any game", results.length, 1),
    b("solver", "Problem solver", "light-bulb", "Solve 5 real-world problems", by("solve"), 5),
    b("nohint", "On my own", "glowing-star", "Get 5 right in a row with no hints", run, 5),
    b("all", "All-rounder", "compass", "Play 9 different kinds of game", areas, 9),
    b("collector", "Collector", "books", `Try 20 different games (there are ${GAMES.length})`, games, 20),
    b("streak3", "Three in a row", "sun", "Finish all of the day's games 3 days in a row", streak, 3),
    b("streak7", "Week of wonder", "rocket", "Finish all of the day's games 7 days in a row", streak, 7),
    b("ai", "AI guide", "robot", "Get 5 AI games right", by("ai"), 5),
    b("memory", "Elephant memory", "brain", "Get 5 memory games right", by("memory"), 5),
    b("labs", "Lab scientist", "test-tube", "Solve 10 different science labs", labs, 10),
    b("top", "Top level", "crown", "Get a game right at level 5", lvl5 ? 1 : 0, 1),
  ];
}
