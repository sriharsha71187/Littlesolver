import { expect, type Page } from "@playwright/test";
import {
  cash, clubsProblem, dinnerStart, laundryEnd, lemonProfit, ovenOn, seatsProblem, ticketsCost, ticketsCover, waterProblem,
  type BillP, type ClubsP, type DinnerP, type JugsP, type LaundryP, type LemonP, type LostP, type MapP, type PaintP, type RidesP, type RiverP, type SeatsP, type TicketsP, type WaterP,
} from "../src/lib/solve2";
import {
  answersOf, fairMissing, LEARN_THINGS, showVal, suggestion,
  type FairP, type LabelsP, type LearnP, type NextP, type PixelsP, type PredictP, type RedP, type SlipP, type SuggestP, type SumsP, type SummaryP, type ToolP, type TreeP,
} from "../src/lib/ai2";

import {
  digitsOk, gearSpins, magicOk, matchTrue, unfoldHoles, weighOutcome, oddDots, stackBounds,
  type DigitsP, type FoldP, type GearsP, type Glyph, type LiarsP, type MagicP, type MatchP, type NetP, type ClockP, type ShadeP, type StackP, type TraceP, type WeighP,
} from "../src/lib/challenge";
import { rng } from "../src/lib/rand";

// Screen solvers for the Problem solving and AI games added to reach 100+, given the puzzle the page
// shows (rebuilt from the same seed). Each solves cleanly, the way a careful child would.
const btn = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const perms = (xs: number[]): number[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((q) => [x, ...q])));
const combos = (k: number, from: number[]): number[][] => (k === 0 ? [[]] : from.flatMap((x, i) => combos(k - 1, from.slice(i + 1)).map((c) => [x, ...c])));
const subsets = (n: number) => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => i).filter((i) => m & (1 << i))).sort((a, b) => a.length - b.length);
// every way to give n things one of k values, until ok() accepts one
function assign(n: number, k: number, ok: (a: number[]) => boolean) {
  const a = Array(n).fill(0);
  for (;;) {
    if (ok(a)) return a;
    let i = 0;
    while (i < n && ++a[i] === k) a[i++] = 0;
    if (i === n) throw new Error("no assignment");
  }
}
async function cycle(page: Page, sel: string, vals: number[]) { for (let i = 0; i < vals.length; i++) for (let k = 0; k <= vals[i]; k++) await page.locator(sel).nth(i).click(); }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const NEW_SOLVERS: Record<string, (page: Page, p: any) => Promise<void>> = {
  async lemonade(page, p: LemonP) {
    const pr = p.rows.map((_, i) => lemonProfit(p, i));
    for (const i of [...pr.keys()].sort((a, b) => pr[b] - pr[a])) await page.locator(".rl-tasks li button").nth(i).click();
    await btn(page, "Check my ranking").click();
  },
  async seats(page, p: SeatsP) {
    await cycle(page, ".rl-chores li button", assign(p.kids.length, p.tables, (a) => !seatsProblem(p, a)));
    await btn(page, "Check the seats").click();
  },
  async clubs(page, p: ClubsP) {
    await cycle(page, ".rl-chores li button", assign(p.clubs.length, p.days.length, (a) => !clubsProblem(p, a)));
    await btn(page, "Check the timetable").click();
  },
  async jugs(page, p: JugsP) {
    type S = [number, number];
    const moves = (s: S): [string, S][] => {
      const [a, b] = s, ab = Math.min(a, p.b - b), ba = Math.min(b, p.a - a);
      return [[`Fill ${p.a} L`, [p.a, b]], [`Fill ${p.b} L`, [a, p.b]], [`Empty ${p.a} L`, [0, b]], [`Empty ${p.b} L`, [a, 0]], [`Pour ${p.a} L into ${p.b} L`, [a - ab, b + ab]], [`Pour ${p.b} L into ${p.a} L`, [a + ba, b - ba]]];
    };
    const prev = new Map<string, [string, string]>([["0,0", ["", ""]]]);
    const q: S[] = [[0, 0]];
    let end = "";
    while (q.length && !end) { const s = q.shift()!; for (const [name, n] of moves(s)) { const k = n.join(","); if (prev.has(k)) continue; prev.set(k, [s.join(","), name]); if (n[0] === p.target || n[1] === p.target) { end = k; break; } q.push(n); } }
    const steps: string[] = [];
    for (let k = end; k !== "0,0"; k = prev.get(k)![0]) steps.unshift(prev.get(k)![1]);
    for (const s of steps) await btn(page, s).click();
    await btn(page, "Done").click();
  },
  async river(page, p: RiverP) {
    const n = p.items.length, all = (1 << n) - 1;
    const safe = (bank: number) => !p.conflicts.some(([a, b]) => (bank >> a) & 1 && (bank >> b) & 1);
    const key = (far: number, me: number) => far * 2 + me;
    const prev = new Map<number, [number, number]>([[key(0, 0), [-1, 0]]]);
    const q = [key(0, 0)];
    while (q.length) {
      const s = q.shift()!, far = s >> 1, me = s & 1;
      if (far === all && me === 1) break;
      const mine = me ? far : all & ~far;
      for (let load = 0; load <= all; load++) {
        if ((load & mine) !== load) continue;
        let c = 0; for (let x = load; x; x &= x - 1) c++;
        if (c > p.cap || !safe(mine & ~load)) continue;
        const nf = me ? far & ~load : far | load, k = key(nf, 1 - me);
        if (!prev.has(k)) { prev.set(k, [s, load]); q.push(k); }
      }
    }
    const loads: number[] = [];
    for (let k = key(all, 1); k !== key(0, 0); k = prev.get(k)![0]) loads.unshift(prev.get(k)![1]);
    for (const load of loads) {
      for (let i = 0; i < n; i++) if ((load >> i) & 1) await page.locator(".ms-bank.here > button").filter({ hasText: new RegExp(`^${esc(p.items[i].name)}$`) }).click();
      await btn(page, /^Row (across|back)/).click();
    }
    await btn(page, "Done").click();
  },
  async water(page, p: WaterP) {
    const days = Array.from({ length: p.days }, (_, i) => i + 1).filter((d) => !p.busy.includes(d));
    const vis = subsets(days.length).map((s) => s.map((i) => days[i])).find((v) => !waterProblem(p, v))!;
    for (const d of vis) await page.locator(".ms-cal button").nth(d - 1).click();
    await btn(page, "Check the plan").click();
  },
  async paint(page, p: PaintP) {
    const cells = page.locator(".ms-wall button");
    // wait for every square to be on screen before tapping, then for each to show as painted
    const n = p.walls.reduce((s, w) => s + w.w * w.h, 0) - p.holeCells.length;
    await expect(cells).toHaveCount(n);
    for (let i = 0; i < n; i++) {
      await cells.nth(i).click();
      await expect(cells.nth(i)).toHaveAttribute("aria-pressed", "true");
    }
    await btn(page, "Off to the shop").click();
    for (let i = 0; i < p.tins; i++) await btn(page, "Add a tin").click();
    await btn(page, "Pay").click();
  },
  async rides(page, p: RidesP) {
    const pick = subsets(p.rides.length).find((s) => s.reduce((t, i) => t + p.rides[i].min, 0) <= p.time && s.reduce((t, i) => t + p.rides[i].stars, 0) >= p.need)!;
    for (const i of pick) await page.locator(".rl-items button").nth(i).click();
    await btn(page, "That's my day").click();
  },
  async townmap(page, p: MapP) {
    // fastest walk over (place, been to the stop yet)
    const key = (at: number, v: number) => at * 2 + v;
    const dist = new Map<number, number>([[key(p.from, p.via === null || p.via === p.from ? 1 : 0), 0]]), prev = new Map<number, number>(), done = new Set<number>();
    for (;;) {
      let u = -1, du = Infinity;
      for (const [k, d] of dist) if (!done.has(k) && d < du) { u = k; du = d; }
      if (u < 0) break;
      done.add(u);
      for (const [a, b, w] of p.roads) { const at = u >> 1, nx = a === at ? b : b === at ? a : -1; if (nx < 0) continue; const k = key(nx, u & 1 || nx === p.via ? 1 : 0); if (du + w < (dist.get(k) ?? Infinity)) { dist.set(k, du + w); prev.set(k, u); } }
    }
    const path: number[] = [];
    for (let k: number | undefined = key(p.to, 1); k !== undefined; k = prev.get(k)) path.unshift(k >> 1);
    for (const i of path.slice(1)) await page.locator(".ms-place").nth(i).click();
    await btn(page, "Walk it").click();
  },
  async bill(page, p: BillP) {
    const coins = p.owes.some((o) => o % 100) ? [1000, 500, 100, 50] : [1000, 500, 100];
    for (let f = 0; f < p.friends.length; f++) {
      await page.locator(".ms-friends button").nth(f).click();
      let owe = p.owes[f];
      for (const v of coins) while (owe >= v) { await page.locator(".ms-money button").filter({ hasText: new RegExp(`^${esc(cash(v))}$`) }).click(); owe -= v; }
    }
    await btn(page, "Everyone pays").click();
  },
  async dinner(page, p: DinnerP) {
    const nudge = async (label: string, from: number, to: number) => {
      let d = to - from;
      while (d <= -30) { await btn(page, `${label} 30 minutes earlier`).click(); d += 30; }
      while (d >= 30) { await btn(page, `${label} 30 minutes later`).click(); d -= 30; }
      while (d < 0) { await btn(page, `${label} 5 minutes earlier`).click(); d += 5; }
      while (d > 0) { await btn(page, `${label} 5 minutes later`).click(); d -= 5; }
    };
    for (let i = 0; i < p.dishes.length; i++) await nudge(p.dishes[i].name, p.serve - 120, dinnerStart(p, i));
    if (p.preheat) await nudge("Oven", p.serve - 150, ovenOn(p));
    await btn(page, "Start cooking").click();
  },
  async tickets(page, p: TicketsP) {
    let best: Record<string, number> = {}, cost = Infinity;
    for (let g = 0; g <= (p.group ? 3 : 0); g++) for (let f = 0; f <= (p.family < 999 ? 4 : 0); f++) for (let a = 0; a <= p.adults; a++) for (let c = 0; c <= p.kids; c++) {
      const b = { adult: a, child: c, family: f, group: g };
      if (ticketsCover(p, b) && ticketsCost(p, b) < cost) { cost = ticketsCost(p, b); best = b; }
    }
    for (const [k, name] of [["adult", "Adult"], ["child", "Child"], ["family", "Family"], ["group", "Group"]]) for (let i = 0; i < best[k]; i++) await page.locator(".rl-items button").filter({ hasText: `${name} ticket` }).click();
    await btn(page, "Pay").click();
  },
  async lost(page, p: LostP) {
    await btn(page, "Search here").click();
    await btn(page, `Row ${p.dog[0] + 1}, column ${p.dog[1] + 1}`).click();
    await btn(page, "Done").click();
  },
  async laundry(page, p: LaundryP) {
    const order = perms(p.loads.map((_, i) => i)).find((o) => laundryEnd(p, o) === p.best)!;
    for (const i of order) await page.locator(".rl-tasks li button").nth(i).click();
    await btn(page, "Start the machines").click();
  },

  async slip(page, p: SlipP) {
    for (let i = 0; i < p.lines.length; i++) if (p.lines[i].wrong) await page.locator(".rl-post button").nth(i).click();
    await btn(page, "These are wrong").click();
    await btn(page, "Done").click();
  },
  async sums(page, p: SumsP) {
    await page.locator(".rl-tasks li button").nth(p.bad).click();
    const S = p.steps[p.bad];
    await page.locator(".ms-money button").filter({ hasText: new RegExp(`^${esc(showVal(S.right, S.unit))}$`) }).click();
  },
  async labels(page, p: LabelsP) {
    for (let i = 0; i < p.items.length; i++) if (p.items[i].shown !== p.items[i].truth) await page.locator(".ms-photos button").nth(i).click();
    await btn(page, "Train the robot").click();
  },
  async fairdata(page, p: FairP) {
    const pick = combos(p.k, p.pool.map((_, i) => i)).find((c) => !fairMissing(p, c).length)!;
    for (const i of pick) await page.locator(".ms-monsters button").nth(i).click();
    await btn(page, "Train the camera").click();
  },
  async nextword(page, p: NextP) {
    for (let i = 0; i < p.sentences.length; i++) if (p.sentences[i].ctx === p.context) await page.locator(".ms-lib button").nth(i).click();
    await btn(page, "Done counting").click();
    await page.locator(".rl-chips button").nth(p.counts.indexOf(Math.max(...p.counts))).click();
  },
  async suggest(page, p: SuggestP) {
    const pick = combos(p.n, p.watch.map((_, i) => i)).find((c) => suggestion(p, c).pick === p.target)!;
    for (const i of pick) await page.locator(".rl-tasks li button").nth(i).click();
    await btn(page, "Watch them").click();
    await btn(page, "Done").click();
  },
  async predict(page, p: PredictP) {
    await page.locator(".ms-slide input[type=range]").fill(String(Math.round(p.truth)));
    await btn(page, "Predict").click();
  },
  async tree(page, p: TreeP) {
    const pick = combos(p.best, p.questions.map((_, i) => i)).find((c) => new Set(p.animals.map((a) => answersOf(p, c, a.name))).size === p.animals.length)!;
    for (const i of pick) await page.locator(".rl-chips button").nth(i).click();
    await btn(page, "All told apart").click();
  },
  async redflags(page, p: RedP) {
    for (let k = 0; k < p.chats.length; k++) {
      const bots = p.chats[k].filter((l) => l.who !== "me");
      for (let i = 0; i < bots.length; i++) if (bots[i].flag) await page.locator(".ms-chat button").nth(i).click();
      await btn(page, "Check").click();
      await btn(page, k + 1 < p.chats.length ? "Next chat" : "Done").click();
    }
  },
  async summary(page, p: SummaryP) {
    await page.locator(".rl-post:not(.ms-article) button").nth(p.wrong).click();
    if (p.missing !== null) await page.locator(".ms-article button").nth(p.missing).click();
  },
  async tool(page, p: ToolP) {
    for (let i = 0; i < p.jobs.length; i++) await page.locator(".ms-jobs > li").nth(i).locator(".seg button").nth(p.jobs[i].ok[0]).click();
    await btn(page, "Check").click();
    await btn(page, "Done").click();
  },
  async pixels(page, p: PixelsP) {
    const cells = page.locator(".ms-prow .cells button");
    for (let i = 0; i < p.grid.length; i++) for (let k = 0; k < p.grid[i]; k++) await cells.nth(i).click();
    await btn(page, "Show the picture").click();
    await btn(page, "Done").click();
  },
  async learn(page, p: LearnP) {
    for (const i of p.items) {
      await btn(page, LEARN_THINGS[i].ok ? "Helps me learn" : "Does it for me").click();
      await btn(page, "Next").click();
    }
    await btn(page, "Done").click();
  },

  async magic(page, p: MagicP) {
    const empty = p.given.map((g, i) => (g === null ? i : -1)).filter((i) => i >= 0);
    const order = perms(p.tiles.map((_, i) => i)).find((o) => { const v = [...p.given]; empty.forEach((s, k) => (v[s] = p.tiles[o[k]])); return magicOk(p, v); })!;
    for (let k = 0; k < empty.length; k++) {
      await page.locator(".ms-tiles button").filter({ hasText: new RegExp(`^${p.tiles[order[k]]}$`) }).click();
      await page.locator(`.ms-magic [aria-label^="Circle ${empty[k] + 1}:"]`).click();
    }
    await btn(page, "Check").click();
  },
  async matches(page, p: MatchP) {
    const slots = (g: Glyph) => (g.kind === "op" ? "hv" : "abcdefg");
    for (let i = 0; i < p.glyphs.length; i++) for (const s of p.glyphs[i].on) for (let j = 0; j < p.glyphs.length; j++) for (const t of slots(p.glyphs[j])) {
      if ((i === j && s === t) || p.glyphs[j].on.includes(t)) continue;
      const next = p.glyphs.map((x) => ({ ...x }));
      next[i].on = next[i].on.replace(s, ""); next[j].on = [...(next[j].on + t)].sort().join("");
      if (!matchTrue(next, p.eqAt)) continue;
      const glyph = (k: number) => page.locator(".ms-matches > g:not(.eq)").nth(k).locator("line");
      await glyph(i).nth(slots(p.glyphs[i]).indexOf(s)).click({ force: true });
      await glyph(j).nth(slots(p.glyphs[j]).indexOf(t)).click({ force: true });
      return;
    }
  },
  async cubenet(page, p: NetP) {
    const face = (i: number) => page.locator(".ms-net .face").nth(i);
    if (p.mode === "opposite") { await face(p.opp[p.star]).click(); return; }
    const done = new Set<number>();
    for (let i = 0; i < p.cells.length; i++) if (!done.has(i)) { done.add(i); done.add(p.opp[i]); await face(i).click(); await face(p.opp[i]).click(); }
    await btn(page, "Fold it").click();
  },
  async weigh(page, p: WeighP) {
    const r = rng(`weigh:${p.coins}:${p.weighs}`);
    let cands = Array.from({ length: p.coins }, (_, i) => i);
    const side = Array(p.coins).fill(0);
    for (let w = 0; w < p.weighs && cands.length > 1; w++) {
      const k = Math.ceil(cands.length / 3), L = cands.slice(0, k), R = cands.slice(k, 2 * k);
      for (let i = 0; i < p.coins; i++) { const want = L.includes(i) ? 1 : R.includes(i) ? 2 : 0; for (let n = (want - side[i] + 3) % 3; n > 0; n--) await btn(page, new RegExp(`^Coin ${i + 1}(,|$)`)).click(); side[i] = want; }
      await btn(page, "Weigh").click();
      cands = weighOutcome(cands, L, R, r).keep;
    }
    await btn(page, "I know which one").click();
    await btn(page, new RegExp(`^Coin ${cands[0] + 1}(,|$)`)).click();
  },
  async liars(page, p: LiarsP) {
    for (let i = 0; i < p.names.length; i++) for (let n = p.truth[i] ? 1 : 2; n > 0; n--) await page.locator(".ms-island li button").nth(i).click();
    await btn(page, "Check").click();
  },
  async clock(page, p: ClockP) {
    for (let n = Math.floor(p.answer / 60); n > 0; n--) await btn(page, "+ 1 hour").click();
    for (let n = (p.answer % 60) / 5; n > 0; n--) await btn(page, "+ 5 min").click();
    await btn(page, "Set").click();
  },
  async trace(page, p: TraceP) {
    // Hierholzer: an Euler path from an odd dot (or any used dot)
    const adj = new Map<number, number[]>();
    p.edges.forEach(([a, b], k) => { adj.set(a, [...(adj.get(a) ?? []), k]); adj.set(b, [...(adj.get(b) ?? []), k]); });
    const used = new Set<number>(), st = [oddDots(p)[0] ?? p.edges[0][0]], path: number[] = [];
    while (st.length) {
      const u = st[st.length - 1], k = (adj.get(u) ?? []).find((e) => !used.has(e));
      if (k === undefined) { path.push(st.pop()!); continue; }
      used.add(k); st.push(p.edges[k][0] === u ? p.edges[k][1] : p.edges[k][0]);
    }
    for (const d of path) await page.locator(`.ms-trace [aria-label="Dot ${d + 1}"]`).click();
  },
  async digits(page, p: DigitsP) {
    const fill = perms(p.tiles.map((_, i) => i)).map((o) => o.map((i) => p.tiles[i])).find((f) => digitsOk(p, f))!;
    for (let k = 0; k < fill.length; k++) {
      await page.locator(".ms-tiles button").filter({ hasText: new RegExp(`^${fill[k]}$`) }).first().click();
      await page.locator(`.ms-sum [aria-label^="Box ${k + 1}:"]`).click();
    }
    await btn(page, "Check").click();
  },
  async fold(page, p: FoldP) {
    for (const [x, y] of unfoldHoles(p.size, p.folds, p.punched)) await btn(page, `Square ${y * p.size + x + 1}`).click();
    await btn(page, "Open it out").click();
  },
  async stack(page, p: StackP) {
    const n = p.n, h = Array(n * n).fill(0);
    if (p.goal === "fewest") {
      const cols = p.front.map((_, c) => c), rows = p.side.map((_, r) => r);
      const usedC = new Set<number>(), usedR = new Set<number>();
      for (const c of cols) { const r = rows.find((x) => !usedR.has(x) && p.side[x] === p.front[c]); if (r !== undefined) { h[r * n + c] = p.front[c]; usedC.add(c); usedR.add(r); } }
      const topR = p.side.indexOf(Math.max(...p.side)), topC = p.front.indexOf(Math.max(...p.front));
      for (const c of cols) if (!usedC.has(c)) h[topR * n + c] = Math.max(h[topR * n + c], p.front[c]);
      for (const r of rows) if (!usedR.has(r)) h[r * n + topC] = Math.max(h[r * n + topC], p.side[r]);
      if (h.reduce((a, b) => a + b, 0) !== stackBounds(p.front, p.side).fewest) throw new Error("fewest build");
    } else for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) h[r * n + c] = Math.min(p.side[r], p.front[c]);
    for (let i = 0; i < n * n; i++) for (let k = 0; k < h[i]; k++) await page.locator(`.ms-top [aria-label^="Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}:"]`).click();
    await btn(page, "Check the views").click();
  },
  async gears(page, p: GearsP) {
    if (p.jammed) { await btn(page, "It's jammed!").click(); return; }
    const { spin } = gearSpins(p);
    for (let i = 1; i < p.gears.length; i++) for (let k = spin[i] === 1 ? 1 : 2; k > 0; k--) await page.locator(".ms-gears .gear").nth(i).click();
    await btn(page, "Turn the handle").click();
  },
  async shade(page, p: ShadeP) {
    let want = (2 * p.w * p.h * p.num) / p.den;
    // tap inside each triangle (its box's centre sits on the diagonal, shared with the other half)
    const tri = async (i: number, h: "a" | "b") => { const el = btn(page, `Triangle ${i + 1}${h}`), b = (await el.boundingBox())!; await el.click({ force: true, position: h === "a" ? { x: b.width * 0.25, y: b.height * 0.25 } : { x: b.width * 0.75, y: b.height * 0.75 } }); };
    const cells = Array.from({ length: p.w * p.h }, (_, i) => i);
    if (want % 2) { const t = cells.find((i) => p.split[i])!; await tri(t, "a"); want -= 1; cells.splice(cells.indexOf(t), 1); }
    for (const i of cells) {
      if (want <= 0) break;
      if (p.split[i]) { await tri(i, "a"); await tri(i, "b"); } else await btn(page, `Square ${i + 1}`).click({ force: true });
      want -= 2;
    }
    await btn(page, "Check").click();
  },
};
