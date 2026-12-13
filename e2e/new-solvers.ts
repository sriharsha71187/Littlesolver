import type { Page } from "@playwright/test";
import {
  cash, clubsProblem, dinnerStart, laundryEnd, lemonProfit, ovenOn, seatsProblem, ticketsCost, ticketsCover, waterProblem,
  type BillP, type ClubsP, type DinnerP, type JugsP, type LaundryP, type LemonP, type LostP, type MapP, type PaintP, type RidesP, type RiverP, type SeatsP, type TicketsP, type WaterP,
} from "../src/lib/solve2";
import {
  answersOf, fairMissing, LEARN_THINGS, showVal, suggestion,
  type FairP, type LabelsP, type LearnP, type NextP, type PixelsP, type PredictP, type RedP, type SlipP, type SuggestP, type SumsP, type SummaryP, type ToolP, type TreeP,
} from "../src/lib/ai2";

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
    for (let i = 0; i < (await cells.count()); i++) await cells.nth(i).click();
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
};
