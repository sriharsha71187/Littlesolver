// More Problem solving games: real situations with several steps, constraints to juggle and more than
// one way in. Same rules as every game: pure, seeded, level 1 to 5, and the answer key lives here so
// screens check answers and hints never give them away.
import { int, num, pick, shuffle, type Coach, type R } from "./rand";
import { hm } from "./problems";

const coach = (brief: string, hints: string[], followup: string, forbid: (string | number)[] = []): Coach => ({
  brief, hints, followup, forbid: forbid.map((f) => (typeof f === "number" ? num(f) : f)),
});
export const cash = (cents: number) => (cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`);

/* ---------- Lemonade stand: a higher price sells fewer cups. Find the price that makes the most ---------- */
export type LemonP = Coach & { rows: { price: number; sold: number }[]; cost: number; fee: number; best: number };
export const lemonProfit = (p: LemonP, i: number) => p.rows[i].sold * (p.rows[i].price - p.cost) - p.fee;
function lemonade(r: R, l: number): LemonP {
  const n = [3, 3, 4, 4, 5][l - 1];
  const step = l >= 3 ? 50 : 100;
  const cost = [0, 50, 50, 50, 50][l - 1];
  const fee = l >= 4 ? int(r, 1, 3) * 500 : 0;
  for (;;) {
    const p0 = 100;
    const prices = Array.from({ length: n }, (_, i) => p0 + i * step);
    let sold = int(r, 20, 30);
    const rows = prices.map((price) => { const row = { price, sold }; sold = Math.max(1, sold - int(r, 3, 7)); return row; });
    const p = { rows, cost, fee, best: 0 } as LemonP;
    const profits = rows.map((_, i) => lemonProfit(p, i));
    const top = Math.max(...profits);
    const best = profits.indexOf(top);
    // one clear best, and it isn't simply the highest or the lowest price from level 3 up
    if (new Set(profits).size !== n || top <= 0) continue;
    if (l >= 3 && (best === 0 || best === n - 1)) continue;
    p.best = best;
    return { ...p, ...coach(`Lemonade stand: price table with cups sold at each price${cost ? `, each cup costs ${cash(cost)} to make` : ""}${fee ? `, the stall costs ${cash(fee)}` : ""}. Rank the prices from most money made to least.`,
      ["A higher price means fewer cups sold. Work out the money for every price.", cost ? `Each cup makes the price take away ${cash(cost)}. Times that by the cups sold.` : "Money made is price times cups sold.", fee ? `Don't forget the ${cash(fee)} for the stall comes off at the end.` : "Compare every row before you choose."],
      "Why doesn't the highest price make the most money?", [lemonProfit(p, best) / 100]) };
  }
}

/* ---------- Seat the guests: tables, sizes, who must sit together and who must sit apart ---------- */
export type SeatsP = Coach & { kids: string[]; tables: number; cap: number; apart: [number, number][]; together: [number, number][] };
export function seatsProblem(p: SeatsP, at: (number | null)[]) {
  if (at.some((t) => t === null)) return "Give everyone a seat.";
  for (let t = 0; t < p.tables; t++) { const n = at.filter((x) => x === t).length; if (n > p.cap) return `Table ${t + 1} has ${n} chairs' worth of guests. It only seats ${p.cap}.`; }
  for (const [a, b] of p.apart) if (at[a] === at[b]) return `${p.kids[a]} and ${p.kids[b]} must sit at different tables.`;
  for (const [a, b] of p.together) if (at[a] !== at[b]) return `${p.kids[a]} and ${p.kids[b]} want to sit together.`;
  return "";
}
const NAMES = ["Ava", "Ben", "Cara", "Dev", "Eli", "Fay", "Gus", "Hana", "Ira", "Jo", "Kai", "Lila", "Max", "Nia", "Omar", "Pia", "Ravi", "Sami", "Tess", "Zoe"];
function seats(r: R, l: number): SeatsP {
  const [n, tables, cap, nApart, nTog] = ([[4, 2, 2, 1, 0], [6, 2, 3, 2, 1], [6, 3, 2, 3, 1], [8, 2, 4, 4, 2], [9, 3, 3, 5, 2]] as const)[l - 1];
  const kids = shuffle(r, NAMES).slice(0, n);
  for (;;) {
    const sol = shuffle(r, Array.from({ length: n }, (_, i) => i % tables));
    const pairs = shuffle(r, kids.flatMap((_, a) => kids.map((_, b) => [a, b] as [number, number]).filter(([x, y]) => x < y)));
    const apart = pairs.filter(([a, b]) => sol[a] !== sol[b]).slice(0, nApart);
    const together = pairs.filter(([a, b]) => sol[a] === sol[b]).slice(0, nTog);
    const p = { kids, tables, cap, apart, together } as SeatsP;
    // the clues must actually rule things out: a random seating should usually fail
    let fails = 0;
    for (let k = 0; k < 20; k++) if (seatsProblem(p, shuffle(r, Array.from({ length: n }, (_, i) => i % tables)))) fails++;
    if (fails < 12) continue;
    return { ...p, ...coach(`Seat ${n} guests at ${tables} tables of ${cap}; some pairs must sit apart, some together.`,
      ["Start with the pairs that must sit together. Treat them as one.", "Then split up the pairs that must be apart.", "Count the chairs at each table as you go."],
      "Which clue did you deal with first, and why?") };
  }
}

/* ---------- Club timetable: kids in two clubs can't be in two places at once ---------- */
export type ClubsP = Coach & { clubs: { name: string; img: string }[]; days: string[]; kids: { name: string; in: number[] }[]; fixed: { club: number; day: number } | null };
export function clubsProblem(p: ClubsP, day: (number | null)[]) {
  if (day.some((d) => d === null)) return "Give every club a day.";
  if (p.fixed && day[p.fixed.club] !== p.fixed.day) return `${p.clubs[p.fixed.club].name} can only be on ${p.days[p.fixed.day]}.`;
  for (const k of p.kids) for (const a of k.in) for (const b of k.in) if (a < b && day[a] === day[b]) return `${k.name} is in ${p.clubs[a].name} and ${p.clubs[b].name}, both on ${p.days[day[a]!]}.`;
  return "";
}
const CLUBS = [["Chess", "crown"], ["Football", "ball"], ["Art", "crayon"], ["Robots", "robot"], ["Choir", "bell"], ["Garden", "seedling"], ["Science", "test-tube"], ["Books", "books"]] as const;
function clubs(r: R, l: number): ClubsP {
  const [nc, nd, nk, fixed] = ([[3, 2, 2, false], [4, 2, 3, false], [5, 3, 4, false], [5, 3, 5, true], [6, 3, 6, true]] as const)[l - 1];
  const days = ["Monday", "Tuesday", "Wednesday"].slice(0, nd);
  for (;;) {
    const cl = shuffle(r, [...CLUBS]).slice(0, nc).map(([name, img]) => ({ name, img }));
    const sol = shuffle(r, Array.from({ length: nc }, (_, i) => i % nd));
    const kids = shuffle(r, NAMES).slice(0, nk).map((name) => {
      for (;;) { const a = int(r, 0, nc - 1), b = int(r, 0, nc - 1); if (sol[a] !== sol[b]) return { name, in: [a, b].sort() }; }
    });
    if (new Set(kids.map((k) => k.in.join())).size < nk) continue;
    const f = fixed ? { club: int(r, 0, nc - 1), day: 0 } : null;
    if (f) f.day = sol[f.club];
    const p = { clubs: cl, days, kids, fixed: f } as ClubsP;
    // count the timetables that work: there must be some, but not too many
    let ok = 0;
    const all = Math.pow(nd, nc);
    for (let m = 0; m < all; m++) { const d: number[] = []; let x = m; for (let i = 0; i < nc; i++) { d.push(x % nd); x = Math.floor(x / nd); } if (!clubsProblem(p, d)) ok++; }
    if (ok === 0 || ok > all / 4) continue;
    return { ...p, ...coach(`Give ${nc} clubs a day each (${days.join(", ")}) so no child has two clubs on the same day.`,
      ["Look for a child in two clubs. Those clubs need different days.", "Start with the club that shares children with the most other clubs.", "If you get stuck, change one club's day and check again."],
      "How did you know which clubs could share a day?") };
  }
}

/* ---------- Exactly right: two jugs with no marks, measure an exact amount ---------- */
export type JugsP = Coach & { a: number; b: number; target: number; best: number; what: string };
export function jugSteps(a: number, b: number, target: number) {
  const seen = new Map<string, number>([["0,0", 0]]);
  const q: [number, number][] = [[0, 0]];
  while (q.length) {
    const [x, y] = q.shift()!;
    const d = seen.get(`${x},${y}`)!;
    if (x === target || y === target) return d;
    const ab = Math.min(x, b - y), ba = Math.min(y, a - x);
    for (const [u, v] of [[a, y], [x, b], [0, y], [x, 0], [x - ab, y + ab], [x + ba, y - ba]]) if (!seen.has(`${u},${v}`)) { seen.set(`${u},${v}`, d + 1); q.push([u, v]); }
  }
  return -1;
}
const JUGS: [number, number, number][][] = [
  [[2, 5, 3], [3, 4, 1], [3, 5, 2], [3, 7, 4]],
  [[2, 5, 1], [3, 5, 1], [3, 4, 2], [4, 7, 1], [5, 7, 3]],
  [[3, 5, 4], [4, 7, 6], [3, 7, 2], [5, 8, 6], [5, 7, 4]],
  [[4, 7, 2], [4, 7, 5], [3, 7, 5], [5, 8, 1], [4, 9, 6], [5, 9, 6]],
  [[4, 9, 2], [5, 8, 4], [5, 9, 2], [6, 11, 2], [5, 7, 6], [4, 9, 7]],
];
function jugs(r: R, l: number): JugsP {
  const [a, b, target] = pick(r, JUGS[l - 1]);
  const what = pick(r, ["water for the bread dough", "juice for the punch", "water for the plant food", "paint for the mural"]);
  return { a, b, target, best: jugSteps(a, b, target), what, ...coach(`Measure exactly ${target} litres using only a ${a} L jug and a ${b} L jug with no marks. Fill, empty or pour one into the other.`,
    ["Pouring one jug into the other until it's full leaves an exact amount behind.", `What's left if you pour a full ${b} L jug into the ${a} L jug?`, "Write down what's in each jug after every move. Patterns show up."],
    "Which move was the clever one?") };
}

/* ---------- Across the river: the boat holds you and one (or two) things, and some can't be left together ---------- */
export type RiverP = Coach & { items: { name: string; img: string }[]; conflicts: [number, number, string][]; cap: number; best: number };
export function riverBest(n: number, conflicts: [number, number, string][], cap: number) {
  const full = (1 << n) - 1, goal = full | (1 << n);
  const safe = (bank: number) => !conflicts.some(([a, b]) => (bank >> a) & 1 && (bank >> b) & 1);
  const seen = new Map<number, number>([[0, 0]]);
  const q = [0];
  while (q.length) {
    const s = q.shift()!;
    if (s === goal) return seen.get(s)!;
    const far = (s >> n) & 1, items = s & full, here = far ? items : ~items & full;
    for (let m = 0; m <= full; m++) {
      if ((m & here) !== m) continue;
      let c = 0; for (let i = 0; i < n; i++) c += (m >> i) & 1;
      if (c > cap) continue;
      const ni = far ? items & ~m : items | m;
      const ns = ni | ((far ? 0 : 1) << n);
      if (!safe(far ? ni : ~ni & full)) continue;
      if (!seen.has(ns)) { seen.set(ns, seen.get(s)! + 1); q.push(ns); }
    }
  }
  return -1;
}
// Who can't be left alone with whom: "a eats b" pairs are given by index in the items list.
const RIVERS: { items: [string, string][]; conf: [number, number, string][]; cap: number }[][] = [
  [{ items: [["Dog", "dog"], ["Cookies", "cookie"], ["Ball", "ball"]], conf: [[0, 1, "the dog eats the cookies"]], cap: 1 },
   { items: [["Rabbit", "rabbit"], ["Carrots", "carrot"], ["Kite", "kite"]], conf: [[0, 1, "the rabbit eats the carrots"]], cap: 1 }],
  [{ items: [["Cat", "cat"], ["Goldfish", "fish"], ["Teddy", "teddy-bear"], ["Kite", "kite"]], conf: [[0, 1, "the cat eats the goldfish"]], cap: 1 },
   { items: [["Fox", "fox"], ["Duck", "duck"], ["Ball", "ball"], ["Books", "books"]], conf: [[0, 1, "the fox chases the duck"]], cap: 1 }],
  [{ items: [["Fox", "fox"], ["Rabbit", "rabbit"], ["Carrots", "carrot"]], conf: [[0, 1, "the fox chases the rabbit"], [1, 2, "the rabbit eats the carrots"]], cap: 1 },
   { items: [["Cat", "cat"], ["Mouse", "mouse"], ["Bread", "bread"]], conf: [[0, 1, "the cat chases the mouse"], [1, 2, "the mouse eats the bread"]], cap: 1 },
   { items: [["Snake", "snake"], ["Frog", "frog"], ["Beetle", "bug"]], conf: [[0, 1, "the snake eats the frog"], [1, 2, "the frog eats the beetle"]], cap: 1 }],
  [{ items: [["Rabbit", "rabbit"], ["Carrots", "carrot"], ["Herbs", "herb"], ["Ball", "ball"]], conf: [[0, 1, "the rabbit eats the carrots"], [0, 2, "the rabbit eats the herbs"]], cap: 1 },
   { items: [["Cat", "cat"], ["Goldfish", "fish"], ["Budgie", "bird"], ["Teddy", "teddy-bear"]], conf: [[0, 1, "the cat eats the goldfish"], [0, 2, "the cat chases the budgie"]], cap: 1 }],
  [{ items: [["Dog", "dog"], ["Cat", "cat"], ["Mouse", "mouse"], ["Bread", "bread"], ["Budgie", "bird"]], conf: [[0, 1, "the dog chases the cat"], [1, 2, "the cat chases the mouse"], [2, 3, "the mouse eats the bread"], [3, 4, "the budgie pecks the bread"]], cap: 2 },
   { items: [["Fox", "fox"], ["Duck", "duck"], ["Rabbit", "rabbit"], ["Mouse", "mouse"], ["Budgie", "bird"]], conf: [[0, 1, "the fox chases the duck"], [0, 2, "the fox chases the rabbit"], [0, 3, "the fox chases the mouse"], [0, 4, "the fox chases the budgie"]], cap: 2 }],
];
function river(r: R, l: number): RiverP {
  const s = pick(r, RIVERS[l - 1]);
  const items = s.items.map(([name, img]) => ({ name, img }));
  return { items, conflicts: s.conf, cap: s.cap, best: riverBest(items.length, s.conf, s.cap), ...coach(`River crossing: take ${items.map((i) => i.name).join(", ")} across. The boat holds you and ${s.cap === 1 ? "one thing" : "two things"}. Never leave: ${s.conf.map((c) => c[2]).join("; ")}.`,
    ["Which one is the troublemaker? Move it first.", "You're allowed to bring something back with you.", "Before you row, check what's left behind on that side."],
    "When did you have to bring something back, and why?") };
}

/* ---------- Holiday watering: a neighbour visits; the thirstiest plant sets the plan ---------- */
export type WaterP = Coach & { days: number; plants: { name: string; img: string; every: number }[]; busy: number[]; best: number };
// Days 1..days. You water on day 0 before you go and on day days+1 when you're back.
export function waterProblem(p: WaterP, visits: number[]) {
  const v = [0, ...[...visits].sort((a, b) => a - b), p.days + 1];
  for (const pl of p.plants) for (let i = 1; i < v.length; i++) if (v[i] - v[i - 1] > pl.every) return `The ${pl.name.toLowerCase()} goes dry: ${v[i] - v[i - 1]} days between waterings, and it can only last ${pl.every}.`;
  if (visits.some((d) => p.busy.includes(d))) return "The neighbour can't come on a busy day.";
  return "";
}
export function waterBest(p: WaterP) {
  const k = Math.min(...p.plants.map((x) => x.every));
  let last = 0, n = 0;
  while (p.days + 1 - last > k) {
    let d = last + k;
    while (p.busy.includes(d) && d > last) d--;
    if (d === last) return -1;
    last = d; n++;
  }
  return n;
}
function water(r: R, l: number): WaterP {
  const days = [6, 8, 10, 12, 14][l - 1];
  const PL = [["Tomatoes", "seedling", 2], ["Herbs", "herb", 3], ["Lemon tree", "lemon", 4], ["Cactus", "rock", 7], ["Sunflower", "sun", 2], ["Carrots", "carrot", 3]] as const;
  for (;;) {
    const plants = shuffle(r, [...PL]).slice(0, [1, 2, 3, 3, 4][l - 1]).map(([name, img, every]) => ({ name, img, every: every + (l === 1 ? 1 : 0) }));
    const busy = shuffle(r, Array.from({ length: days }, (_, i) => i + 1)).slice(0, [0, 1, 2, 3, 4][l - 1]).sort((a, b) => a - b);
    const p = { days, plants, busy, best: 0 } as WaterP;
    p.best = waterBest(p);
    if (p.best < 1) continue;
    return { ...p, ...coach(`Away ${days} days. Plants need water at least every so many days; a neighbour can visit but not on busy days. Fewest visits.`,
      ["Which plant gets thirsty soonest? That one decides.", "Make each visit as late as you can before that plant dries out.", "If that day is busy, go a day earlier."],
      "Why did only one plant really matter?", [p.best]) };
  }
}

/* ---------- Paint the room: area, then tins, rounding up ---------- */
export type PaintP = Coach & { walls: { w: number; h: number }[]; holes: { name: string; w: number; h: number }[]; holeCells: [number, number][]; coats: number; cover: number; price: number; area: number; tins: number };
function paint(r: R, l: number): PaintP {
  for (;;) {
    const walls = Array.from({ length: l >= 4 ? 2 : 1 }, () => ({ w: int(r, 3, 6), h: l >= 2 ? int(r, 2, 3) : 2 }));
    const holes = l >= 3 ? [pick(r, [{ name: "window", w: 2, h: 1 }, { name: "door", w: 1, h: 2 }])] : [];
    const coats = l >= 5 ? 2 : 1;
    const cover = pick(r, l >= 3 ? [4, 5, 6] : [5, 10]);
    const area = (walls.reduce((s, x) => s + x.w * x.h, 0) - holes.reduce((s, x) => s + x.w * x.h, 0)) * coats;
    const tins = Math.ceil(area / cover);
    if (area % cover === 0 && l >= 2) continue; // the rounding-up step is the point
    // the hole sits one square in from the left on the first wall: a door at the bottom, a window at the top
    const holeCells: [number, number][] = holes.flatMap((hl) => Array.from({ length: hl.w * hl.h }, (_, i) => [1 + (i % hl.w), hl.name === "door" ? walls[0].h - hl.h + Math.floor(i / hl.w) : Math.floor(i / hl.w)] as [number, number]));
    return { walls, holes, holeCells, coats, cover, price: int(r, 6, 12), area, tins, ...coach(`Paint ${walls.length === 1 ? "a wall" : "two walls"}${holes.length ? ` (not the ${holes[0].name})` : ""}${coats > 1 ? ", two coats" : ""}. Each tin covers ${cover} m². Work out the area, then the tins.`,
      ["Area of a wall is width times height.", holes.length ? `Take away the ${holes[0].name}, you don't paint that.` : "Add up every wall you're painting.", `A tin covers ${cover} m². If you'd need part of a tin, you still have to buy a whole one.`],
      "Why do you round up for paint, but not always for other things?", [area, tins]) };
  }
}

/* ---------- Theme park day: rides, queues and stars; the best day in the time you have ---------- */
export type RidesP = Coach & { rides: { name: string; img: string; min: number; stars: number }[]; time: number; best: number; need: number };
export function ridesBest(p: Pick<RidesP, "rides" | "time">) {
  let best = 0;
  for (let m = 0; m < 1 << p.rides.length; m++) {
    let t = 0, s = 0;
    for (let i = 0; i < p.rides.length; i++) if (m & (1 << i)) { t += p.rides[i].min; s += p.rides[i].stars; }
    if (t <= p.time) best = Math.max(best, s);
  }
  return best;
}
function rides(r: R, l: number): RidesP {
  const RD = [["Rocket loop", "rocket"], ["Log splash", "droplet"], ["Big wheel", "gear"], ["Ghost train", "candle"], ["Teacups", "spoon"], ["Bumper cars", "car"], ["Pirate ship", "compass"], ["Zip line", "kite"]] as const;
  const n = [4, 5, 6, 7, 8][l - 1];
  for (;;) {
    const list = shuffle(r, [...RD]).slice(0, n).map(([name, img]) => ({ name, img, min: int(r, 2, 9) * 5, stars: int(r, 1, 5) }));
    const total = list.reduce((s, x) => s + x.min, 0);
    const time = Math.round((total * [0.6, 0.55, 0.5, 0.45, 0.45][l - 1]) / 5) * 5;
    const p = { rides: list, time } as RidesP;
    const best = ridesBest(p);
    // greedy by stars alone should fall short from level 3, so the child has to weigh time too
    const greedy = [...list].sort((a, b) => b.stars - a.stars).reduce((acc, x) => (acc.t + x.min <= time ? { t: acc.t + x.min, s: acc.s + x.stars } : acc), { t: 0, s: 0 }).s;
    if (l >= 3 && greedy >= best) continue;
    const need = best - [2, 1, 1, 0, 0][l - 1];
    return { ...p, best, need, ...coach(`Theme park with ${time} minutes left. Each ride has a wait-and-ride time and a fun-star score. Get at least ${need} stars.`,
      ["Long queues eat your time. Is a 5-star ride worth it if it takes ages?", "Compare stars for the minutes they cost.", "Try swapping one long ride for two short ones."],
      "Did you pick the rides with the most stars? Why or why not?", [best]) };
  }
}

/* ---------- Shortest way: a town map with minutes on each path ---------- */
export type MapP = Coach & { places: { name: string; img: string; x: number; y: number }[]; roads: [number, number, number][]; from: number; to: number; via: number | null; best: number };
export function routeTime(p: MapP, path: number[]) {
  let t = 0;
  for (let i = 1; i < path.length; i++) { const e = p.roads.find(([a, b]) => (a === path[i - 1] && b === path[i]) || (b === path[i - 1] && a === path[i])); if (!e) return -1; t += e[2]; }
  return t;
}
function shortest(p: Pick<MapP, "places" | "roads">, from: number, to: number) {
  const d = p.places.map(() => Infinity); d[from] = 0;
  const done = new Set<number>();
  while (done.size < p.places.length) {
    let u = -1; for (let i = 0; i < d.length; i++) if (!done.has(i) && (u < 0 || d[i] < d[u])) u = i;
    if (d[u] === Infinity) break;
    done.add(u);
    for (const [a, b, w] of p.roads) { if (a === u && d[u] + w < d[b]) d[b] = d[u] + w; if (b === u && d[u] + w < d[a]) d[a] = d[u] + w; }
  }
  return d[to];
}
const TOWN = [["Home", "teddy-bear"], ["School", "bell"], ["Park", "tree"], ["Shop", "basket"], ["Library", "books"], ["Pool", "droplet"], ["Bakery", "bread"], ["Farm", "carrot"]] as const;
// Places sit on a 3 x 3 layout; roads join neighbours (and a few diagonals).
const SPOTS: [number, number][] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
function townmap(r: R, l: number): MapP {
  const n = [4, 5, 6, 7, 8][l - 1];
  for (;;) {
    const order = [0, 8, ...shuffle(r, [1, 2, 3, 4, 5, 6, 7]).slice(0, n - 2)];
    const names = [TOWN[0], TOWN[1], ...shuffle(r, TOWN.slice(2))].slice(0, n);
    const places = order.map((s, i) => ({ name: names[i][0], img: names[i][1], x: SPOTS[s][0], y: SPOTS[s][1] }));
    const roads: [number, number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = Math.abs(places[i].x - places[j].x), dy = Math.abs(places[i].y - places[j].y);
      // two diagonals across the same square would cross where there's no place: allow one
      const crosses = dx === 1 && dy === 1 && roads.some(([a, b]) => { const A = places[a], B = places[b]; return Math.abs(A.x - B.x) === 1 && Math.abs(A.y - B.y) === 1 && Math.min(A.x, B.x) === Math.min(places[i].x, places[j].x) && Math.min(A.y, B.y) === Math.min(places[i].y, places[j].y); });
      if (dx + dy === 1 || (dx === 1 && dy === 1 && !crosses && r() < 0.35)) roads.push([i, j, int(r, 2, 9)]);
    }
    const p = { places, roads } as MapP;
    const via = l >= 4 ? 2 : null;
    const best = via === null ? shortest(p, 0, 1) : shortest(p, 0, via) + shortest(p, via, 1);
    if (!isFinite(best)) continue;
    const direct = roads.find(([a, b]) => (a === 0 && b === 1) || (a === 1 && b === 0));
    if (direct && direct[2] === best) continue;
    // count the shortest paths' edges: want at least 2 legs
    if (best < 8) continue;
    return { ...p, from: 0, to: 1, via, best, ...coach(`Town map with minutes on each road. Walk from Home to School${via !== null ? `, stopping at the ${places[via].name}` : ""}, as fast as possible.`,
      ["The fewest roads isn't always the fastest. Add up the minutes.", "Try two different routes and compare the totals.", "Work out the quickest time to each place near home first, then build out from there."],
      "How did you know there wasn't a faster way?", [best]) };
  }
}

/* ---------- Split the bill: shared food split evenly, everyone pays for their own drink ---------- */
export type BillP = Coach & { friends: string[]; shared: { name: string; price: number }[]; own: number[]; coupon: number; owes: number[] };
function bill(r: R, l: number): BillP {
  const n = [2, 3, 3, 4, 5][l - 1];
  for (;;) {
    const friends = shuffle(r, NAMES).slice(0, n);
    const step = l >= 4 ? 50 : 100;
    const shared = Array.from({ length: l >= 3 ? 2 : 1 }, (_, i) => ({ name: ["Big pizza", "Garlic bread", "Salad"][i], price: int(r, 4, 14) * 100 }));
    const sharedTotal = shared.reduce((s, x) => s + x.price, 0);
    if (sharedTotal % (n * step) !== 0) continue;
    const own = l >= 3 ? friends.map(() => int(r, 2, 6) * step) : friends.map(() => 0);
    const coupon = l >= 5 ? n * int(r, 1, 2) * 100 : 0;
    if ((sharedTotal - coupon) % (n * step) !== 0 || sharedTotal - coupon <= 0) continue;
    const owes = own.map((o) => (sharedTotal - coupon) / n + o);
    return { friends, shared, own, coupon, owes, ...coach(`${n} friends split shared food evenly${l >= 3 ? " and each pays for their own drink" : ""}${coupon ? `, with ${cash(coupon)} off the shared food` : ""}. How much does each person pay?`,
      ["Add up the shared food first.", `Share that between ${n} people.`, l >= 3 ? "Then add each person's own drink to their share." : "Check: do all the amounts add up to the bill?"],
      "How can you check that everyone's amounts add up to the whole bill?", owes.map((x) => x / 100)) };
  }
}

/* ---------- Dinner at six: everything ready at the same moment. Work backwards ---------- */
export type DinnerP = Coach & { serve: number; dishes: { name: string; img: string; cook: number; rest: number; oven: boolean }[]; preheat: number };
export const dinnerStart = (p: DinnerP, i: number) => p.serve - p.dishes[i].cook - p.dishes[i].rest;
export const ovenOn = (p: DinnerP) => Math.min(...p.dishes.map((d, i) => (d.oven ? dinnerStart(p, i) : Infinity))) - p.preheat;
function dinner(r: R, l: number): DinnerP {
  const DS = [["Roast potatoes", "potato", true], ["Pie", "pie", true], ["Rice", "rice", false], ["Peas", "peas", false], ["Bread rolls", "bread", true], ["Soup", "spoon", false], ["Apple crumble", "apple", true]] as const;
  const n = [2, 2, 3, 3, 4][l - 1];
  const serve = 18 * 60; // always six o'clock, as the title and the story say
  const dishes = shuffle(r, [...DS]).slice(0, n).map(([name, img, oven]) => ({ name, img, oven, cook: int(r, l >= 3 ? 3 : 2, l >= 3 ? 16 : 10) * 5, rest: l >= 4 && oven ? pick(r, [0, 5, 10]) : 0 }));
  const preheat = l >= 5 && dishes.some((d) => d.oven) ? pick(r, [10, 15, 20]) : 0;
  return { serve, dishes, preheat, ...coach(`Dinner is at ${hm(serve)}. Set when each dish starts so it's all ready together${l >= 4 ? "; oven dishes rest before serving" : ""}${preheat ? `; the oven needs ${preheat} min to heat up first` : ""}.`,
    ["Start from dinner time and count back.", "A dish that takes longer has to start earlier.", "If you go back past the hour, the minutes wrap round: 6:00 minus 15 min is 5:45."],
    "Why does working backwards help here?", dishes.map((_, i) => hm(serve - dishes[i].cook - dishes[i].rest))) };
}

/* ---------- Cheapest tickets: singles, family tickets and group deals ---------- */
export type TicketsP = Coach & { adults: number; kids: number; adult: number; child: number; family: number; group: number; best: number; place: string };
export type TicketBuy = { adult: number; child: number; family: number; group: number };
// Does a set of tickets let everyone in? Family = up to 2 adults + 2 kids; group = any 6 people;
// a child may use an adult ticket.
export function ticketsCover(p: TicketsP, b: TicketBuy) {
  for (let g = 0; g <= b.group * 6; g++) for (let gk = 0; gk <= g; gk++) {
    const ga = g - gk;
    let a = p.adults - ga, k = p.kids - gk;
    if (a < 0 || k < 0) continue;
    a = Math.max(0, a - 2 * b.family); k = Math.max(0, k - 2 * b.family);
    if (a > b.adult) continue;
    if (k <= b.child + (b.adult - a)) return true;
  }
  return false;
}
export const ticketsCost = (p: TicketsP, b: TicketBuy) => b.adult * p.adult + b.child * p.child + b.family * p.family + b.group * p.group;
export function ticketsBest(p: TicketsP) {
  let best = Infinity;
  for (let g = 0; g <= (p.group ? 3 : 0); g++) for (let f = 0; f <= 4; f++) for (let a = 0; a <= p.adults; a++) for (let c = 0; c <= p.kids; c++) {
    const b = { adult: a, child: c, family: f, group: g };
    if (ticketsCover(p, b)) best = Math.min(best, ticketsCost(p, b));
  }
  return best;
}
function tickets(r: R, l: number): TicketsP {
  for (;;) {
    const adults = int(r, l >= 3 ? 2 : 1, l >= 4 ? 4 : 2), kids = int(r, 2, [2, 3, 4, 5, 6][l - 1]);
    const adult = int(r, 8, 14), child = int(r, 4, adult - 2);
    // Every level has a deal to spot (a level with only single tickets had nothing to work out).
    const family = 2 * adult + 2 * child - (l === 1 ? int(r, 5, 9) : int(r, 3, 8));
    const group = l >= 4 ? 6 * child + int(r, 2, 10) : 0;
    const p = { adults, kids, adult, child, family, group, place: pick(r, ["the zoo", "the science museum", "the aquarium", "the castle"]) } as TicketsP;
    p.best = ticketsBest(p);
    const singles = adults * adult + kids * child;
    if (p.best >= singles) continue;
    if (l >= 4 && p.best === ticketsBest({ ...p, group: 0 })) continue;
    return { ...p, ...coach(`${adults} adult${adults > 1 ? "s" : ""} and ${kids} children go to ${p.place}. Tickets: adult $${adult}, child $${child}, family (2 adults + 2 children) $${family}${group ? `, group (any 6 people) $${group}` : ""}. Find the cheapest way in.`,
      ["Work out what single tickets would cost. That's the price to beat.", "A family ticket is a bargain only if you fill it.", "Try a mix: a deal ticket for some people, singles for the rest."],
      "How did you know you'd found the cheapest way?", [p.best]) };
  }
}

/* ---------- Find the lost dog: clues on a park map narrow it to one square ---------- */
// A clue is stored as data so the screen and the tests can check any square against it.
export type LostClue = { kind: "row" | "col" | "left" | "right" | "above" | "below" | "next" | "notnext" | "dist" | "edge" | "inside"; m: number; d?: number; text: string };
export type LostP = Coach & { rows: number; cols: number; marks: { name: string; img: string; r: number; c: number }[]; dog: [number, number]; clues: LostClue[] };
const LANDMARKS = [["pond", "droplet"], ["big tree", "tree"], ["swings", "kite"], ["ice-cream van", "ice-cube"], ["bench", "rock"]] as const;
type Park = Pick<LostP, "rows" | "cols" | "marks">;
export function clueHolds(p: Park, k: LostClue, r: number, c: number) {
  const m = p.marks[k.m];
  const d = m ? Math.abs(r - m.r) + Math.abs(c - m.c) : 0;
  const edge = r === 0 || c === 0 || r === p.rows - 1 || c === p.cols - 1;
  switch (k.kind) {
    case "row": return r === m.r;
    case "col": return c === m.c;
    case "left": return c < m.c;
    case "right": return c > m.c;
    case "above": return r < m.r;
    case "below": return r > m.r;
    case "next": return d === 1;
    case "notnext": return d !== 1;
    case "dist": return d === k.d;
    case "edge": return edge;
    case "inside": return !edge;
  }
}
function lostClues(p: Park, dog: [number, number], l: number): LostClue[] {
  const [dr, dc] = dog;
  const all: LostClue[] = [];
  p.marks.forEach((m, i) => {
    if (dr === m.r) all.push({ kind: "row", m: i, text: `It's in the same row as the ${m.name}.` });
    if (dc === m.c) all.push({ kind: "col", m: i, text: `It's in the same column as the ${m.name}.` });
    if (dc < m.c) all.push({ kind: "left", m: i, text: `It's somewhere to the left of the ${m.name}.` });
    if (dc > m.c) all.push({ kind: "right", m: i, text: `It's somewhere to the right of the ${m.name}.` });
    if (dr < m.r) all.push({ kind: "above", m: i, text: `It's somewhere above the ${m.name} on the map.` });
    if (dr > m.r) all.push({ kind: "below", m: i, text: `It's somewhere below the ${m.name} on the map.` });
    const d = Math.abs(dr - m.r) + Math.abs(dc - m.c);
    if (d === 1) all.push({ kind: "next", m: i, text: `It's right next to the ${m.name}.` });
    if (l >= 4 && d > 1) all.push({ kind: "notnext", m: i, text: `It's not right next to the ${m.name}.` });
    if (l >= 5 && d > 1) all.push({ kind: "dist", m: i, d, text: `It's exactly ${d} steps from the ${m.name}, walking along the squares.` });
  });
  const edge = dr === 0 || dc === 0 || dr === p.rows - 1 || dc === p.cols - 1;
  if (l >= 3) all.push(edge ? { kind: "edge", m: -1, text: "It's at the edge of the park." } : { kind: "inside", m: -1, text: "It's not at the edge of the park." });
  return all;
}
export function lostCandidates(p: Park, clues: LostClue[]) {
  const out: [number, number][] = [];
  for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) if (!p.marks.some((m) => m.r === r && m.c === c) && clues.every((k) => clueHolds(p, k, r, c))) out.push([r, c]);
  return out;
}
function lost(r: R, l: number): LostP {
  const size = [3, 4, 4, 5, 5][l - 1];
  const nm = [2, 2, 3, 3, 4][l - 1];
  const [minC, maxC] = ([[2, 2], [2, 3], [3, 3], [3, 4], [4, 5]] as const)[l - 1];
  for (;;) {
    const cells = shuffle(r, Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size] as [number, number]));
    const marks = shuffle(r, [...LANDMARKS]).slice(0, nm).map(([name, img], i) => ({ name, img, r: cells[i][0], c: cells[i][1] }));
    const park = { rows: size, cols: size, marks };
    const dog = cells[nm];
    const chosen: LostClue[] = [];
    let cand = lostCandidates(park, chosen).length;
    for (const k of shuffle(r, lostClues(park, dog, l))) {
      if (cand === 1) break;
      const next = lostCandidates(park, [...chosen, k]).length;
      if (next < cand) { chosen.push(k); cand = next; }
    }
    if (cand !== 1 || chosen.length < minC || chosen.length > maxC) continue;
    // every clue is needed: dropping any one leaves more than one square
    if (chosen.some((_, i) => lostCandidates(park, chosen.filter((__, j) => j !== i)).length === 1)) continue;
    return { ...park, dog, clues: chosen, ...coach(`Park map ${size} x ${size} with landmarks; ${chosen.length} clues say where the lost dog is. Find its square.`,
      ["Take one clue at a time and cross out the squares it rules out.", "A row goes across, a column goes up and down.", "Use the clue that rules out the most squares first."],
      "Which clue helped you most, and why?") };
  }
}
export const lostBroken = (p: LostP, r: number, c: number) => p.clues.find((k) => !clueHolds(p, k, r, c))?.text ?? "";

/* ---------- Laundry line-up: one washer, one dryer; the order changes when you finish ---------- */
export type LaundryP = Coach & { loads: { name: string; img: string; wash: number; dry: number }[]; best: number };
export function laundryEnd(p: Pick<LaundryP, "loads">, order: number[]) {
  let w = 0, d = 0;
  for (const i of order) { w += p.loads[i].wash; d = Math.max(d, w) + p.loads[i].dry; }
  return d;
}
function perms(n: number): number[][] {
  const go = (xs: number[]): number[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => go([...xs.slice(0, i), ...xs.slice(i + 1)]).map((q) => [x, ...q])));
  return go(Array.from({ length: n }, (_, i) => i));
}
function laundry(r: R, l: number): LaundryP {
  const LD = [["Towels", "sponge"], ["School shirts", "feather"], ["Football kit", "ball"], ["Bedsheets", "star"], ["Jeans", "tool"]] as const;
  const n = [2, 3, 3, 4, 5][l - 1];
  for (;;) {
    const loads = shuffle(r, [...LD]).slice(0, n).map(([name, img]) => ({ name, img, wash: int(r, 2, 8) * 5, dry: int(r, 2, 8) * 5 }));
    const ends = perms(n).map((o) => laundryEnd({ loads }, o));
    const best = Math.min(...ends);
    const worst = Math.max(...ends);
    if (worst - best < 15) continue;
    // the order they're listed in shouldn't already be best
    if (laundryEnd({ loads }, loads.map((_, i) => i)) === best) continue;
    return { loads, best, ...coach(`${n} loads of washing, one washer and one dryer. Each load washes, then dries. Choose the order so everything is done soonest.`,
      ["The dryer sits idle until the first load is washed. Which load should go first?", "Start with a load that washes quickly.", "End with a load that dries quickly, so the last dry is short."],
      "Which load did you put first, and why?") };
  }
}

export const SOLVE2 = { lemonade, seats, clubs, jugs, river, water, paint, rides, townmap, bill, dinner, tickets, lost, laundry };
