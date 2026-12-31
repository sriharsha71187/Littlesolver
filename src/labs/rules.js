// The science behind each lab as plain functions: five levels, the choices a child has, and what happens.
// Nothing here draws anything, so e2e/labs.spec.ts can try every choice at every level and prove that
// each one has an answer, starts unsolved, and isn't solved by most guesses.
//   lab.levels[l - 1]    the level's data
//   lab.knobs(l)         controls: { k, label, opts } to pick from, or { k, label, min, max, step, unit } to slide
//   lab.start(l)         the choices the lab opens with
//   lab.check(l, s)      { ok, say, ... }: what happens, in words, plus numbers for the picture
//   lab.states(l)        every choice, for labs that aren't knobs

const sum = (a) => a.reduce((x, y) => x + y, 0);
const and = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const values = (k) => (k.opts ? k.opts.map((_, i) => i) : Array.from({ length: Math.round((k.max - k.min) / k.step) + 1 }, (_, i) => +(k.min + i * k.step).toFixed(3)));
export function* knobStates(ks, s = {}) {
  if (!ks.length) { yield { ...s }; return; }
  for (const v of values(ks[0])) yield* knobStates(ks.slice(1), { ...s, [ks[0].k]: v });
}
const bits = (n) => Array.from({ length: 1 << n }, (_, b) => Array.from({ length: n }, (_, i) => (b >> i) & 1));

/* ================================================ the first five, as data and functions their scenes use */
// 8 x 6 floor. o: 0 is a "\" mirror, 1 is a "/" mirror, seen from above. w: wall squares.
export const LIGHT = [
  { sun: [0, 1], t: [5, 4], m: [[5, 1, 1]], w: [[3, 3], [3, 4], [3, 5]] },
  { sun: [0, 1], t: [6, 1], m: [[2, 1, 1], [2, 4, 1], [6, 4, 0]], w: [[4, 0], [4, 1], [4, 2], [4, 3]] },
  { sun: [0, 4], t: [7, 3], m: [[2, 4, 0], [2, 1, 0], [5, 1, 1], [5, 3, 1]], w: [[3, 3], [3, 4], [3, 5], [4, 3]] },
  { sun: [0, 2], t: [7, 0], m: [[1, 2, 1], [1, 5, 1], [4, 5, 0], [4, 3, 0], [6, 3, 0], [6, 0, 1]], w: [[2, 0], [2, 1], [2, 2], [5, 4], [5, 5], [3, 3]] },
  { sun: [0, 3], t: [6, 2], m: [[3, 5, 0], [1, 3, 0], [1, 1, 0], [3, 1, 0], [7, 2, 0], [7, 5, 0], [5, 2, 0]], w: [[5, 4], [2, 3], [5, 1], [4, 4], [1, 0], [4, 1]] },
];
export function trace(L, o) {
  let [x, z] = L.sun, dx = 1, dz = 0; const pts = [[x, z]], hits = [];
  for (let i = 0; i < 60; i++) {
    x += dx; z += dz;
    if (x < 0 || x > 7 || z < 0 || z > 5) return { pts: [...pts, [x - dx * 0.5, z - dz * 0.5]], hits, end: "edge" };
    if (L.w.some((w) => w[0] === x && w[1] === z)) return { pts: [...pts, [x - dx * 0.5, z - dz * 0.5]], hits, end: "wall" };
    if (x === L.t[0] && z === L.t[1]) return { pts: [...pts, [x, z]], hits, end: "plant" };
    const m = L.m.findIndex((q) => q[0] === x && q[1] === z);
    if (m >= 0) { pts.push([x, z]); hits.push(m); [dx, dz] = o[m] ? [-dz, -dx] : [dz, dx]; }
  }
  return { pts, hits, end: "edge" };
}
// phase: 0 new, .25 first quarter, .5 full, .75 last quarter. live: the sky picture follows the Moon.
export const MOON = [
  { p: 0.5, live: true, when: "the night of the school fair" }, { p: 0.25, live: true, when: "Mia's birthday" }, { p: 0.12, live: false, when: "the camping trip" },
  { p: 0.62, live: false, when: "the night the power went out" }, { p: 0.5, live: false, when: "a photo from the beach", later: 7 },
];
export const LIFT = [{ w: 40, p: 20, rope: 20 }, { w: 60, p: 20, rope: 12 }, { w: 90, p: 20, rope: 12, f: 1 }, { w: 80, p: 20, rope: 10, f: 1 }, { w: 140, p: 20, rope: 16, f: 1 }];
export const H = 4;
export const liftOk = (L, n, f) => L.w / n <= L.p * f && n * H <= L.rope;
export const liftBest = (L) => { for (let f = 1; f <= 3; f++) for (let n = 1; n <= 4; n++) if (liftOk(L, n, f)) return f; };
export const STUFF = { iron: ["Pins", 0x4b5563], sand: ["Sand", 0xd9b26a], cork: ["Corks", 0xb9814f], salt: ["Salt", 0xffffff] };
export const MIX = [{ has: ["sand", "salt"], wet: true }, { has: ["iron", "sand", "salt"], wet: true }, { has: ["sand", "salt"], wet: false }, { has: ["iron", "sand", "salt"], wet: false }, { has: ["iron", "cork", "sand", "salt"], wet: false }];
export const TOOL = { magnet: "Magnet", water: "Add water", spoon: "Skim the top", filter: "Pour through paper", sun: "Leave in the sun" };
export const names = (a) => and(a.map((x) => STUFF[x][0].toLowerCase()));
// One step of the plan. Returns the new jar, what came out, and why it went wrong if it did.
export function mixStep(st, tool) {
  const has = [...st.has], solid = has.filter((x) => x !== "salt"), take = (x) => ({ has: has.filter((q) => q !== x), wet: st.wet, out: [x] });
  if (tool === "magnet") return has.includes("iron") ? take("iron") : { ...st, out: [], bad: "The magnet came up empty. Nothing left in the jar is magnetic." };
  if (tool === "water") return st.wet ? { ...st, out: [], bad: "There's already water in the jar." } : { has, wet: true, out: [] };
  if (tool === "spoon") return st.wet && has.includes("cork") ? take("cork") : { ...st, out: [], bad: st.wet ? "Nothing is floating, so there's nothing to skim." : "Skimming only works when something floats. The jar is dry." };
  if (tool === "filter") { if (!st.wet) return { ...st, out: [], bad: "Everything is dry, so it all just sits on the paper." }; if (!solid.length) return { ...st, out: [], bad: "It all ran straight through. There was nothing for the paper to catch." }; if (solid.length > 1) return { ...st, out: [], bad: `The paper caught the ${names(solid)} together. They're still mixed.` }; return take(solid[0]); }
  if (!st.wet) return { ...st, out: [], bad: "The sun dries up water, and there isn't any in the jar." };
  return solid.length ? { ...st, out: [], bad: `The water dried up and left the salt stuck in with the ${names(solid)}.` } : { has: [], wet: false, out: ["salt"] };
}
// n floors, b budget, c coins for braces on one floor
export const QUAKE = [{ n: 2, b: 7, c: 1 }, { n: 4, b: 15, c: 1 }, { n: 4, b: 17, c: 2 }, { n: 5, b: 18, c: 1 }, { n: 5, b: 18, c: 1, tank: 1 }];
export const BASE = [["Narrow", 1.1, 0], ["Medium", 1.6, 2], ["Wide", 2.2, 5]], BR = [["None", 1], ["Bottom half", 1.7], ["Every floor", 2.6]];
export const qCost = (L, w, b) => L.n * 2 + BASE[w][2] + [0, Math.ceil(L.n / 2), L.n][b] * L.c;
export const qSway = (n, w, b, tank) => (n / (BASE[w][1] * BR[b][1])) * (tank ? 1.3 : 1);

/* ------------------------------------------------ bee: carry pollen between flowers of the same kind */
// f: [x, z, kind, needs seeds]. The bee sets a seed only when she lands with pollen from the same kind.
const KIND = ["poppy", "daisy", "bluebell"];
export const bee = {
  KIND,
  levels: [
    { hive: [0, 5], f: [[2, 4, 0, 1], [5, 1, 0], [4, 5, 1], [7, 3, 1]], max: 12 },
    { hive: [0, 0], f: [[2, 1, 0, 1], [6, 1, 0], [3, 4, 1, 1], [6, 4, 1]], max: 19 },
    { hive: [0, 3], f: [[2, 1, 0, 1], [4, 3, 0, 1], [2, 5, 1, 1], [6, 5, 1], [7, 1, 0]], max: 17.5 },
    { hive: [0, 0], f: [[1, 3, 0, 1], [4, 1, 0, 1], [3, 5, 1, 1], [6, 4, 1, 1], [7, 0, 2, 1], [7, 2, 2]], max: 27 },
    { hive: [3, 0], f: [[0, 2, 0, 1], [2, 5, 0, 1], [1, 4, 1, 1], [4, 3, 1, 1], [5, 5, 2, 1], [7, 3, 2, 1], [6, 1, 0]], max: 36, home: true },
  ],
  fly(l, path) {
    const L = this.levels[l - 1], seeds = new Set(), steps = []; let at = L.hive, left = L.max, has = null, out = false;
    for (const i of path) {
      const f = L.f[i], d = Math.hypot(f[0] - at[0], f[1] - at[1]); if (d > left + 1e-6) { out = true; break; }
      left -= d; at = f; const set = has === f[2]; if (set) seeds.add(i); has = f[2]; steps.push({ i, set, has });
    }
    const back = Math.hypot(at[0] - L.hive[0], at[1] - L.hive[1]);
    return { seeds, steps, left, has, out, back };
  },
  start: () => [],
  check(l, path) {
    const L = this.levels[l - 1], r = this.fly(l, path), want = L.f.map((f, i) => (f[3] ? i : -1)).filter((i) => i >= 0), miss = want.filter((i) => !r.seeds.has(i));
    if (r.out) return { ...r, ok: false, say: "She ran out of energy. Look for a shorter way round." };
    if (miss.length) return { ...r, ok: false, say: `The ${KIND[L.f[miss[0]][2]]} with the ring has no seeds yet. She has to arrive with pollen from another ${KIND[L.f[miss[0]][2]]}.` };
    if (L.home && r.back > r.left + 1e-6) return { ...r, ok: false, say: "All the flowers are done, but she's too tired to get home. Save some energy." };
    return { ...r, ok: true, say: `${want.length === 1 ? "The flower has" : `All ${want.length} flowers have`} seeds, in ${path.length} stops.` };
  },
  *states(l) {
    const L = this.levels[l - 1], go = function* (p) { yield p; if (p.length >= 9) return; for (let i = 0; i < L.f.length; i++) if (p[p.length - 1] !== i && p.filter((x) => x === i).length < 2 && !bee.fly(l, [...p, i]).out) yield* go([...p, i]); };
    yield* go([]);
  },
};

/* ------------------------------------------------ hide: camouflage */
const COL = ["Sand", "Brown", "Grey", "Green", "Black"], PAT = ["Plain", "Spots", "Stripes"];
const hideC = { k: "c", label: "Skin", opts: COL }, hideM = { k: "m", label: "Marks", opts: COL }, hideP = { k: "p", label: "Pattern", opts: PAT };
export const hide = {
  COL, PAT,
  levels: [
    { at: [{ n: "desert", c: [0], p: 0 }], ks: [hideC] },
    { at: [{ n: "forest floor", c: [1, 4], p: 1 }], ks: [hideC, hideP], m: 4 },
    { at: [{ n: "tree bark", c: [2, 4], p: 2 }], ks: [hideC, hideM, hideP] },
    { at: [{ n: "tree bark", c: [2, 3], p: 2 }, { n: "reeds", c: [3, 0], p: 2 }], ks: [hideC, hideM, hideP] },
    { at: [{ n: "tree bark", c: [2, 4], p: 2 }, { n: "pebbles", c: [2, 0], p: 1 }, { n: "reeds", c: [3, 2], p: 2 }], ks: [hideC, hideM, hideP] },
  ],
  knobs(l) { return this.levels[l - 1].ks; },
  start: (l) => ({ c: l === 1 ? 3 : 0, m: l === 2 ? 4 : 1, p: 0 }),
  // how badly the gecko stands out in one place: skin counts twice as much as marks or pattern
  look(l, s, a) { const L = this.levels[l - 1], m = s.p === 0 || l === 1 ? s.c : s.m ?? L.m, p = m === s.c ? 0 : s.p; return { // marks in the skin's own colour can't be seen
      skin: a.c.includes(s.c) ? 0 : 2, mark: a.c.includes(m) ? 0 : 1, pat: l === 1 || p === a.p ? 0 : 1 }; },
  check(l, s) {
    const L = this.levels[l - 1], lim = L.at.length > 1 ? 1 : 0, each = L.at.map((a) => this.look(l, s, a)), bad = each.findIndex((e) => e.skin + e.mark + e.pat > lim);
    if (bad < 0) return { ok: true, bad, each, say: L.at.length > 1 ? `The hawk flew over ${L.at.length} times and saw nothing.` : `The hawk looked straight at the ${L.at[0].n} and flew on.` };
    const e = each[bad], n = L.at[bad].n;
    return { ok: false, bad, each, say: `Spotted in the ${n}! ${e.skin ? `Its skin colour isn't found there.${L.at.length > 1 ? " Which colour is in every place?" : ""}` : e.pat ? `The ${PAT[s.p].toLowerCase()} pattern gave it away.` : "Its marks are the wrong colour."}` };
  },
};

/* ------------------------------------------------ heart: plan a workout */
export const MOVE = [["Rest", 70], ["Walk", 100], ["Jog", 140], ["Sprint", 185]];
export const heart = {
  MOVE,
  levels: [
    { n: 4, zone: [110, 130], need: 3 },
    { n: 5, zone: [120, 150], need: 3 },
    { n: 6, zone: [120, 150], need: 3, end: 100 },
    { n: 6, zone: [120, 150], need: 3, end: 100, cap: 150 },
    { n: 7, zone: [130, 155], need: 4, end: 95, cap: 155 },
  ],
  start: () => [],
  beats(plan) { let h = 70; return plan.map((a) => (h = Math.round(h + (MOVE[a][1] - h) / 2))); },
  check(l, plan) {
    const L = this.levels[l - 1], b = this.beats(plan), inZ = b.filter((x) => x >= L.zone[0] && x <= L.zone[1]).length, last = b[b.length - 1], top = Math.max(...b), out = { b, inZ };
    if (L.cap && top > L.cap) return { ...out, ok: false, say: `Too fast in minute ${b.indexOf(top) + 1}: ${top} beats. Keep it to ${L.cap} or less.` };
    if (inZ < L.need) return { ...out, ok: false, say: `${inZ === 0 ? "No minutes" : inZ === 1 ? "Only 1 minute" : `Only ${inZ} minutes`} in the green zone. The heart takes time to speed up and slow down.` };
    if (L.end && last > L.end) return { ...out, ok: false, say: `It finished at ${last} beats a minute. Leave time to cool down to ${L.end}.` };
    return { ...out, ok: true, say: `${inZ} minutes in the green zone${L.end ? `, and calm again at ${last} beats a minute` : ""}.` };
  },
  *states(l) { const n = this.levels[l - 1].n; for (let i = 0; i < 4 ** n; i++) yield Array.from({ length: n }, (_, k) => Math.floor(i / 4 ** k) % 4); },
};

/* ------------------------------------------------ joints: build a robot that moves like you */
const JT = [["Fixed", 1], ["Hinge", 2], ["Swivel", 2], ["Ball", 4]], CAN = [[0, 0], [1, 0], [0, 1], [1, 1]];
const PART = {
  elbow: { n: "Elbow", job: "lift a cup to its mouth", need: [1, 0] }, neck: { n: "Neck", job: "shake its head for no", need: [0, 1] }, shoulder: { n: "Shoulder", job: "draw a big circle in the air", need: [1, 1] },
  knee: { n: "Knee", job: "kick a ball", need: [1, 0], load: 1 }, wrist: { n: "Wrist", job: "turn a key", need: [0, 1] }, hip: { n: "Hip", job: "step forwards and sideways", need: [1, 1] }, back: { n: "Backplate", job: "protect the wires, never move", need: [0, 0], load: 1 },
};
export const joints = {
  JT, PART, CAN,
  levels: [{ p: ["elbow", "neck"], b: 4 }, { p: ["shoulder", "elbow", "neck"], b: 8 }, { p: ["shoulder", "elbow", "wrist"], b: 9 }, { p: ["shoulder", "neck", "knee", "back"], b: 9 }, { p: ["shoulder", "elbow", "wrist", "hip", "knee"], b: 14 }],
  knobs(l) { return this.levels[l - 1].p.map((p) => ({ k: p, label: PART[p].n, opts: JT.map((j) => j[0]) })); },
  start(l) { return Object.fromEntries(this.levels[l - 1].p.map((p) => [p, p === "back" ? 1 : 0])); },
  cost: (s) => sum(Object.values(s).map((j) => JT[j][1])),
  check(l, s) {
    const L = this.levels[l - 1], cost = this.cost(s);
    for (const p of L.p) {
      const P = PART[p], c = CAN[s[p]], bend = P.need[0] && !c[0], turn = P.need[1] && !c[1];
      if (bend || turn) return { ok: false, cost, part: p, say: `The ${P.n.toLowerCase()} can't ${P.job}. ${bend && turn ? "It has to bend and turn." : bend ? "It has to bend." : "It has to turn."}` };
      if (P.load && (c[0] > P.need[0] || c[1] > P.need[1])) return { ok: false, cost, part: p, say: p === "back" ? "The backplate flaps about. It should never move." : "The knee wobbles sideways and the robot falls over. It moves in too many ways." };
    }
    if (cost > L.b) return { ok: false, cost, say: `Everything moves, but it costs ${cost} coins and you have ${L.b}. Which joint moves more than it needs to?` };
    return { ok: true, cost, say: `Every joint does its job, for ${cost} of ${L.b} coins.` };
  },
};

/* ------------------------------------------------ mud: plants hold a hill together */
// Rain runs down 4 rows of 5 patches. to[r][c] is the patch below. Bare soil adds mud; a plant takes 3 away.
export const mud = {
  levels: [
    { to: [[1, 1, 2, 3, 3], [1, 2, 2, 2, 3], [0, 2, 2, 2, 4]], home: [2], lim: 13, n: 2 },
    { to: [[0, 0, 2, 4, 4], [0, 1, 1, 3, 4], [1, 1, 2, 3, 3]], home: [1, 3], lim: 5, n: 3 },
    { to: [[1, 1, 1, 3, 4], [0, 2, 2, 2, 4], [0, 1, 1, 3, 4]], home: [1, 4], lim: 4, n: 4 },
    { to: [[0, 1, 3, 3, 3], [1, 1, 2, 4, 4], [0, 2, 2, 3, 3]], home: [2, 3], lim: 4, n: 4 },
    { to: [[1, 1, 2, 2, 4], [0, 0, 3, 3, 3], [1, 1, 2, 2, 4]], home: [1, 2], lim: 1, n: 5 },
  ],
  start: () => [],
  flow(l, plants) {
    const L = this.levels[l - 1], g = []; let inn = [2, 2, 2, 2, 2];
    for (let r = 0; r < 4; r++) { const out = inn.map((w, c) => (w === 0 ? 0 : plants.includes(r * 5 + c) ? Math.max(0, w - 3) : w + 1)); g.push(out); inn = [0, 0, 0, 0, 0]; if (r < 3) out.forEach((w, c) => (inn[L.to[r][c]] += w)); }
    return g;
  },
  check(l, plants) {
    const L = this.levels[l - 1], g = this.flow(l, plants), hit = L.home.map((c) => g[3][c]), bad = hit.findIndex((x) => x > L.lim);
    if (bad >= 0) return { ok: false, g, hit, bad, say: `${hit[bad]} buckets of mud hit ${L.home.length > 1 ? `the ${bad ? "right" : "left"} house` : "the house"}. ${L.lim} is the most it can take. Where do the streams join up?` };
    return { ok: true, g, hit, bad, say: `Only ${and(hit.map(String))} ${hit.length === 1 && hit[0] === 1 ? "bucket" : "buckets"} of mud came down. The roots held the hill.` };
  },
  *states(l) { const n = this.levels[l - 1].n, go = function* (from, p) { yield p; if (p.length < n) for (let i = from; i < 20; i++) yield* go(i + 1, [...p, i]); }; yield* go(0, []); },
};

/* ------------------------------------------------ rain: the water cycle */
// Ten fields from the sea inland. More sun makes a bigger cloud (wets more fields) that rains sooner.
const SUNS = ["Mild", "Warm", "Hot"], WINDS = ["1", "2", "3", "4", "5"];
export const rain = {
  SUNS,
  levels: [
    { farm: [6], dry: [], sun: 0 },
    { farm: [5, 6], dry: [], start: { sun: 0, wind: 0 } },
    { farm: [4, 5], dry: [3] },
    { farm: [4, 5, 6], dry: [], hill: 7 },
    { farm: [3, 4], dry: [2, 5], hill: 8, low: 1 },
  ],
  knobs(l) { const w = { k: "wind", label: "Wind", opts: WINDS }; return l === 1 ? [w] : [{ k: "sun", label: "Sun", opts: SUNS }, w]; },
  start: (l) => ({ sun: l === 1 ? 0 : l === 4 ? 0 : 2, wind: l === 4 ? 1 : l === 1 ? 0 : 4 }),
  wet(l, s) { const L = this.levels[l - 1], sun = s.sun ?? L.sun, size = sun + 1; let a = 2 * (s.wind + 1) - sun; const hill = L.hill != null && a + size > L.hill; if (hill) a = L.hill - size; return { from: a, size, hill, f: Array.from({ length: size }, (_, i) => a + i) }; },
  check(l, s) {
    const L = this.levels[l - 1], w = this.wet(l, s), miss = L.farm.filter((x) => !w.f.includes(x)), oops = L.dry.filter((x) => w.f.includes(x));
    if (miss.length === L.farm.length) return { ...w, ok: false, say: w.from > L.farm[0] ? "The cloud blew right past the farm before it rained." : "It rained too soon, before the cloud got to the farm." };
    if (miss.length) return { ...w, ok: false, say: `Part of the farm is still dry. ${w.size < L.farm.length ? "This cloud is too small. What makes more water rise from the sea?" : "The cloud needs to be in a slightly different place."}` };
    if (oops.length) return { ...w, ok: false, say: "The farm got its rain, but so did the hay next door. Hay has to stay dry." };
    return { ...w, ok: true, say: w.hill ? "The cloud met the mountain, cooled down and rained on the farm." : `Sea, cloud, rain: ${L.farm.length === 1 ? "the field is" : `all ${L.farm.length} fields are`} watered.` };
  },
};

/* ------------------------------------------------ fossils: lower layers are older */
const FOS = ["Trilobite", "Fern", "Fish", "Ammonite", "Dinosaur claw", "Mammoth tusk"];
export const fossils = {
  FOS,
  // each cliff is listed from the bottom layer up; the same fossil means the same age
  levels: [
    { c: [[0, 3, 5]] }, { c: [[0, 2, 1, 4]], tilt: 0.2 }, { c: [[0, 2, 3], [3, 4]] }, { c: [[0, 2, 4], [2, 1, 4], [4, 5]] }, { c: [[2, 3, 4], [0, 2, 1], [1, 3], [4, 5]], tilt: 0.14 },
  ],
  all(l) { return [...new Set(this.levels[l - 1].c.flat())].sort((a, b) => ((a * 7 + 3) % 11) - ((b * 7 + 3) % 11)); },
  start: () => [],
  check(l, order) {
    if (order.length < this.all(l).length) return { ok: false, pair: [], say: "Place every fossil first." };
    for (const [i, c] of this.levels[l - 1].c.entries()) for (let k = 1; k < c.length; k++) if (order.indexOf(c[k - 1]) > order.indexOf(c[k])) return { ok: false, cliff: i, pair: [c[k - 1], c[k]], say: `Look at ${this.levels[l - 1].c.length > 1 ? `cliff ${"ABCD"[i]}` : "the cliff"} again. Which is deeper, the ${FOS[c[k - 1]].toLowerCase()} or the ${FOS[c[k]].toLowerCase()}?` };
    return { ok: true, say: `That's the right order, from the ${FOS[order[0]].toLowerCase()} up to the ${FOS[order[order.length - 1]].toLowerCase()}.` };
  },
  *states(l) { const go = function* (p, r) { if (!r.length) yield p; for (const x of r) yield* go([...p, x], r.filter((y) => y !== x)); }; yield* go([], this.all(l)); },
};

/* ------------------------------------------------ spin: day and night */
const CITY = { Nairobi: [-1, 37], Quito: [0, -78], Delhi: [28, 77], London: [51, 0], Tokyo: [36, 140], Cairo: [30, 31] };
const near = (h, t, tol) => Math.abs(((h - t + 36) % 24) - 12) <= tol;
export const spin = {
  CITY,
  levels: [
    { c: ["Nairobi"], goal: "Make it noon in Nairobi.", ok: (t) => near(t.Nairobi, 12, 1), from: 0 },
    { c: ["Quito"], goal: "Make it midnight in Quito.", ok: (t) => near(t.Quito, 0, 1), from: 14 },
    { c: ["Delhi"], goal: "Make it sunrise in Delhi.", ok: (t) => near(t.Delhi, 6, 1), from: 9 },
    { c: ["Delhi", "Quito"], goal: "Aarav in Delhi and Sofia in Quito want a call. Make it daytime in Delhi and just after sunrise in Quito.", ok: (t) => near(t.Quito, 7, 1) && t.Delhi > 6 && t.Delhi < 18, from: 2 },
    { c: ["Cairo", "Tokyo", "Quito"], goal: "Make it sunset in Cairo, dark in Tokyo and light in Quito.", ok: (t) => near(t.Cairo, 18, 1), from: 5 },
  ],
  knobs: () => [{ k: "h", label: "Turn Earth", min: 0, max: 23, step: 1 }],
  start(l) { return { h: this.levels[l - 1].from }; },
  times(l, s) { return Object.fromEntries(this.levels[l - 1].c.map((c) => [c, (s.h + CITY[c][1] / 15 + 48) % 24])); },
  word: (t) => (near(t, 12, 2) ? "the middle of the day" : near(t, 0, 2.01) ? "the middle of the night" : near(t, 6, 1) ? "sunrise" : near(t, 18, 1) ? "sunset" : t > 6 && t < 12 ? "morning" : t >= 12 && t < 18 ? "afternoon" : t >= 18 ? "evening, and dark" : "before dawn, and dark"),
  check(l, s) {
    const L = this.levels[l - 1], t = this.times(l, s), w = L.c.map((c) => `${this.word(t[c])} in ${c}`), ok = L.ok(t);
    return { ok, t, say: ok ? `It's ${and(w)}.` : `Right now it's ${and(w)}.${l === 3 && near(t.Delhi, 18, 1.5) ? " Delhi is turning into the dark, not out of it." : ""}` };
  },
};

/* ------------------------------------------------ seasons: a tilted Earth going round the Sun */
const rad = Math.PI / 180, TILT = [0, 23, 60];
export const seasons = {
  TILT, LAT: { Chicago: 42, Sydney: -34 },
  // at: 0 is where the North Pole leans furthest from the Sun (December), then on round the orbit in months
  levels: [
    { c: "Chicago", goal: "Put Earth where Chicago has its longest day.", ok: (a) => a === 6, from: 1 },
    { c: "Sydney", goal: "Put Earth where it's the middle of summer in Sydney.", ok: (a) => a === 0, from: 8 },
    { c: "Chicago", goal: "Put Earth where day and night are the same length everywhere.", ok: (a) => a % 6 === 3, from: 11 },
    { c: "Sydney", goal: "It's Sydney's autumn: day and night are equal, and the days are getting shorter. Where is Earth?", ok: (a) => a === 3, from: 7 },
    { c: "Chicago", goal: "Invent a planet where the Sun never sets on midsummer's day in Chicago.", ok: (a, t) => t === 2 && a === 6, from: 9, tilt: 1 },
  ],
  knobs(l) { const m = { k: "at", label: "Place on the orbit", min: 0, max: 11, step: 1 }; return l === 5 ? [{ k: "tilt", label: "Tilt", opts: ["None", "Like Earth", "Huge"] }, m] : [m]; },
  start(l) { return { at: this.levels[l - 1].from, tilt: 1 }; },
  day(lat, s) { const dec = -TILT[s.tilt] * rad * Math.cos((s.at / 6) * Math.PI), x = -Math.tan(lat * rad) * Math.tan(dec); return x <= -1 ? 24 : x >= 1 ? 0 : (Math.acos(x) / Math.PI) * 24; },
  check(l, s0) {
    const s = { tilt: 1, ...s0 }, L = this.levels[l - 1], h = this.day(this.LAT[L.c], s), ok = L.ok(s.at, s.tilt), hh = Math.round(h * 2) / 2, up = this.day(this.LAT[L.c], { ...s, at: (s.at + 1) % 12 }) > h;
    if (ok) return { ok, h, say: l === 5 ? "With a huge tilt, Chicago leans so far over that it never turns into the dark." : l === 3 ? "Neither pole leans towards the Sun, so everywhere gets 12 hours of light." : `${L.c} gets ${hh} hours of daylight here${l === 4 ? ", and a little less each day" : ""}.` };
    return { ok, h, say: `${L.c} gets ${hh} hours of daylight here${l === 5 ? (s.tilt === 0 ? ". With no tilt, it's the same all year." : ".") : `, and the days are getting ${up ? "longer" : "shorter"}.`}` };
  },
};

/* ------------------------------------------------ eclipse: three things in a line */
// ang: eighths of the way round, 0 is between Sun and Earth. h: how far above or below the line.
const HS = ["High", "A bit high", "Level", "A bit low", "Low"];
export const eclipse = {
  levels: [
    { goal: "Make the Moon hide the Sun, so it goes dark in the daytime.", want: "total", ks: 1, from: [2, 2, 0] },
    { goal: "Make the full moon turn dark red, by putting it in Earth's shadow.", want: "lunar", ks: 1, from: [1, 2, 0] },
    { goal: "The Moon's path is tilted. Hide the whole Sun anyway.", want: "total", ks: 2, from: [3, 0, 0] },
    { goal: "Take just a bite out of the Sun.", want: "bite", ks: 2, from: [6, 4, 0] },
    { goal: "Make a ring of fire: the Sun with its middle covered.", want: "ring", ks: 3, from: [5, 1, 0] },
  ],
  knobs(l) { return [{ k: "ang", label: "Moon's place", min: 0, max: 7, step: 1 }, { k: "h", label: "Height", opts: HS }, { k: "far", label: "Distance", opts: ["Close", "Far"] }].slice(0, this.levels[l - 1].ks); },
  start(l) { const f = this.levels[l - 1].from; return { ang: f[0], h: f[1], far: f[2] }; },
  see: (s) => (s.ang === 0 ? (s.h === 2 ? (s.far ? "ring" : "total") : s.h === 1 || s.h === 3 ? "bite" : "miss") : s.ang === 4 ? (s.h === 2 ? "lunar" : s.h === 1 || s.h === 3 ? "lbite" : "lmiss") : "none"),
  check(l, s0) {
    const L = this.levels[l - 1], s = { h: 2, far: 0, ...s0 }, r = this.see(s), ok = r === L.want;
    const T = { total: "The Moon covers the whole Sun. It goes dark, and the stars come out.", ring: "The Moon is too far away to cover the Sun, so a bright ring shows round it.", bite: "The Moon covers part of the Sun, like a bite from a biscuit.", miss: `The Moon is on the right side, but its shadow passes ${s.h < 2 ? "above" : "below"} Earth.`, lunar: "The Moon is inside Earth's shadow, and it glows dark red.", lbite: "Only the edge of the Moon is in Earth's shadow.", lmiss: `The Moon passes ${s.h < 2 ? "above" : "below"} Earth's shadow. It's just a full moon.`, none: "The Sun, Earth and Moon aren't in a line, so nothing gets covered." };
    return { ok, r, say: T[r] };
  },
};

/* ------------------------------------------------ orbit: how fast to throw a satellite */
// Distances in Earth radii, speeds in km/s. 7.9 km/s circles the ground itself.
const V1 = 7.9, RS = [1.3, 1.6, 2.0, 2.6];
export const orbit = {
  V1, RS,
  levels: [
    { goal: "Launch it fast enough to stay up, but not so fast that it leaves Earth.", r: 0, lo: 1.05, hi: 3.2 },
    { goal: "Make its path a perfect circle.", r: 0, lo: 1.22, hi: 1.4 },
    { goal: "It starts higher up this time. Make its path a perfect circle.", r: 2, lo: 1.88, hi: 2.15 },
    { goal: "Swing it out to the far ring.", r: 0, lo: 2.25, hi: 2.75, ring: 2.5 },
    { goal: "Its path must touch both rings.", r: null, near: 1.6, ring: 2.6 },
  ],
  knobs(l) { const v = { k: "v", label: "Speed", min: 4, max: 11, step: 0.25, unit: " km/s" }; return l === 5 ? [{ k: "r", label: "Start height", opts: ["Low", "Middle", "High", "Highest"] }, v] : [v]; },
  start(l) { return { r: this.levels[l - 1].r ?? 0, v: l === 3 ? 8.5 : 5 }; },
  far(r0, v) { const e = 2 / r0 - (v / V1) ** 2; return e <= 0.02 ? Infinity : 2 / e - r0; },
  check(l, s0) {
    const L = this.levels[l - 1], s = { r: L.r, ...s0 }, r0 = RS[s.r], r1 = this.far(r0, s.v), out = { r0, r1 };
    if (r1 < 1.03) return { ...out, ok: false, say: "Too slow. It curved down and hit the air before it got round." };
    if (r1 > 12) return { ...out, ok: false, say: "Too fast. It flew off into space and won't come back." };
    if (l === 5) { const a = Math.min(r0, r1), b = Math.max(r0, r1), ok = Math.abs(a - L.near) < 0.16 && Math.abs(b - L.ring) < 0.3; return { ...out, ok, say: ok ? "One path, touching both rings, again and again, with no engine running." : `It went round, but its path ${Math.abs(a - L.near) >= 0.16 ? "misses the near ring" : b < L.ring ? "doesn't reach the far ring" : "goes past the far ring"}.` }; }
    const ok = r1 >= L.lo && r1 <= L.hi;
    return { ...out, ok, say: ok ? `At ${s.v} km/s it ${l === 1 ? "falls all the way round Earth without ever landing" : l === 4 ? "swings out to the far ring and back" : "keeps the same height all the way round"}.` : r1 > L.hi ? (l === 1 ? "It stays up, but it swings a very long way out." : `It swings out too far${l === 4 ? "" : " on the other side"}. Try a little slower.`) : `It dips too low on the other side. Try a little faster.` };
  },
};

/* ------------------------------------------------ rocket: push, weight and fuel */
export const rocket = {
  levels: [
    { cargo: 10, t: 2, goal: 160, b: 99 },
    { cargo: 10, goal: 160, b: 14 },
    { cargo: 20, goal: 115, b: 17 },
    { cargo: 10, goal: 280, b: 21, drop: 1 },
    { cargo: 30, goal: 95, b: 19, drop: 1 },
  ],
  knobs(l) { const L = this.levels[l - 1], e = { k: "e", label: "Engines", opts: ["1", "2", "3", "4"] }, t = { k: "t", label: "Fuel tanks", opts: ["1", "2", "3", "4", "5"] }; return l === 1 ? [e] : L.drop ? [e, t, { k: "d", label: "Empty tanks", opts: ["Keep", "Drop +2"] }] : [e, t]; },
  start(l) { return { e: 0, t: l === 1 ? 2 : l === 2 ? 4 : 1, d: 0 }; },
  fly(l, s0) {
    const L = this.levels[l - 1], s = { d: 0, t: L.t, ...s0 }, e = s.e + 1, t = s.t + 1, m0 = L.cargo + t * 10 + e * 5, push = e * 30, cost = e * 3 + t * 2 + (s.d ? 2 : 0); let v = 0, m = m0;
    for (let i = 0; i < t; i++) { v += Math.log(m / (m - 8)); m -= 8; if (s.d) m -= 2; }
    return { m0, push, cost, km: push > m0 ? Math.round((v * v * 400) / 5) * 5 : 0, e, t, drop: s.d };
  },
  check(l, s) {
    const L = this.levels[l - 1], f = this.fly(l, s);
    if (f.push <= f.m0) return { ...f, ok: false, say: `It never left the ground. It weighs ${f.m0} tonnes, and the engines can only push ${f.push}.` };
    if (f.km < L.goal) return { ...f, ok: false, say: `It ran out of fuel at ${f.km} km. The goal is ${L.goal} km.` };
    if (f.cost > L.b) return { ...f, ok: false, say: `It got there, but it cost ${f.cost} coins and you have ${L.b}. What could you take off?` };
    return { ...f, ok: true, say: `Up it went, to ${f.km} km${L.b < 99 ? `, for ${f.cost} of ${L.b} coins` : ""}.` };
  },
};

/* ------------------------------------------------ telescope: two lenses, the right distance apart */
export const telescope = {
  levels: [
    { F: [30], E: [5], goal: "Saturn is a blur. Slide the tube until it's sharp." },
    { F: [40], E: [10, 5], mag: [8, 99], goal: "Get a sharp view, at least 8 times bigger." },
    { F: [20, 40, 60], E: [10], mag: [6, 99], goal: "Get a sharp view, at least 6 times bigger." },
    { F: [20, 40, 60], E: [10, 5, 4], mag: [10, 99], tube: 45, goal: "Get it sharp and at least 10 times bigger. The box is only 45 cm long." },
    { F: [20, 30, 40, 60], E: [10, 5, 2], mag: [15, 99], tube: 35, goal: "Get it sharp and at least 15 times bigger, in a 35 cm box." },
  ],
  knobs(l) { const L = this.levels[l - 1], ks = []; if (L.F.length > 1) ks.push({ k: "f", label: "Front lens", opts: L.F.map((x) => `${x} cm`) }); if (L.E.length > 1) ks.push({ k: "e", label: "Eyepiece", opts: L.E.map((x) => `${x} cm`) }); return [...ks, { k: "tube", label: "Tube length", min: 20, max: 80, step: 1, unit: " cm" }]; },
  start: () => ({ f: 0, e: 0, tube: 60 }),
  check(l, s0) {
    const L = this.levels[l - 1], s = { f: 0, e: 0, ...s0 }, F = L.F[s.f], E = L.E[s.e], want = F + E, off = s.tube - want, mag = F / E, out = { F, E, off, mag, blur: Math.abs(off) };
    if (Math.abs(off) > 1) return { ...out, ok: false, say: `Blurry. The tube is too ${off > 0 ? "long" : "short"} for these two lenses.` };
    if (L.mag && mag < L.mag[0]) return { ...out, ok: false, say: `It's sharp, but only ${+mag.toFixed(1)} times bigger. You need ${L.mag[0]}.` };
    if (L.tube && s.tube > L.tube) return { ...out, ok: false, say: `Sharp and big enough, but it's ${s.tube} cm long. The box is ${L.tube} cm.` };
    return { ...out, ok: true, say: `Saturn, ${+mag.toFixed(1)} times bigger, rings and all.` };
  },
};

/* ------------------------------------------------ melt: every material has its own melting point */
const M = { ice: ["Ice", 0, 100], choc: ["Chocolate", 34, 999], wax: ["Beeswax", 63, 999], sugar: ["Sugar", 186, 999], butter: ["Butter", 35, 999], tin: ["Tin", 232, 9999], lead: ["Lead", 327, 9999], zinc: ["Zinc", 420, 907], water: ["Water", 0, 100], alc: ["Alcohol", -114, 78] };
const WORD = ["solid", "liquid", "gas"];
export const melt = {
  M, WORD,
  levels: [
    { j: ["ice", "choc"], want: [1, 0], t: [-20, 80, 5], goal: "Melt the ice but keep the chocolate solid." },
    { j: ["choc", "wax"], want: [1, 0], t: [0, 100, 5], goal: "Melt the chocolate but keep the beeswax solid." },
    { j: ["water", "wax", "sugar"], want: [1, 1, 0], t: [0, 200, 5], goal: "Melt the beeswax. Keep the sugar solid, and don't let the water boil away." },
    { j: ["tin", "lead", "zinc"], want: [1, 1, 0], t: [100, 500, 10], goal: "Melt the tin and the lead, but keep the zinc solid." },
    { j: ["water", "alc"], t: [0, 120, 5], cool: 1, goal: "Hot steam and alcohol gas are mixed. Set two coolers: turn only the water to liquid in the first, then the alcohol in the second." },
  ],
  state: (id, t) => (t < M[id][1] ? 0 : t < M[id][2] ? 1 : 2),
  knobs(l) { const L = this.levels[l - 1], r = { min: L.t[0], max: L.t[1], step: L.t[2], unit: "°C" }; return L.cool ? [{ k: "a", label: "First cooler", ...r }, { k: "b", label: "Second cooler", ...r }] : [{ k: "t", label: "Heat", ...r }]; },
  start(l) { const L = this.levels[l - 1]; return L.cool ? { a: 120, b: 120 } : { t: L.t[0] }; },
  check(l, s) {
    const L = this.levels[l - 1];
    if (L.cool) {
      const first = [this.state("water", s.a), this.state("alc", s.a)], second = [this.state("water", s.b), this.state("alc", s.b)], out = { first, second };
      if (first[0] === 0) return { ...out, ok: false, say: "The water froze solid in the first pipe and blocked it." };
      if (first[0] === 2) return { ...out, ok: false, say: "Nothing dripped in the first cooler. It's still too hot for water to turn to liquid." };
      if (first[1] === 1) return { ...out, ok: false, say: "Both turned to liquid in the first cooler, so they're still mixed." };
      if (second[1] === 2) return { ...out, ok: false, say: "The water came out, but the alcohol is still a gas after the second cooler." };
      return { ...out, ok: true, say: `Water dripped out at ${s.a}°C and alcohol at ${s.b}°C. That's distilling.` };
    }
    const st = L.j.map((x) => this.state(x, s.t)), bad = st.findIndex((x, i) => x !== L.want[i]);
    if (bad >= 0) return { ok: false, st, say: `At ${s.t}°C the ${M[L.j[bad]][0].toLowerCase()} ${st[bad] === 2 ? "boiled away" : `is ${st[bad] === 0 ? "still solid" : "liquid too"}`}. ${st[bad] < L.want[bad] ? "It needs more heat." : "That's too hot."}` };
    return { ok: true, st, say: `At ${s.t}°C, ${and(L.j.map((x, i) => `the ${M[x][0].toLowerCase()} is ${WORD[st[i]]}`))}.` };
  },
};

/* ------------------------------------------------ chute: air pushes back */
const SIZE = [["Tiny", 1], ["Small", 2], ["Medium", 4], ["Big", 8], ["Huge", 16]];
export const chute = {
  SIZE,
  levels: [
    { m: 4, H: 120, vmax: 7, tmax: 24, ks: 1 },
    { m: 9, H: 120, vmax: 8, tmax: 20, ks: 1 },
    { m: 4, H: 120, vmax: 7, wind: 2, x: 80, ks: 2 },
    { m: 9, H: 180, vmax: 6, wind: 2, x: 90, ks: 2 },
    { m: 4, H: 120, vmax: 6, tmax: 26, wind: 3, x: 90, mars: 1, ks: 2 },
  ],
  knobs(l) { return [{ k: "a", label: "Parachute", opts: SIZE.map((x) => x[0]) }, { k: "x", label: "Drop it at", min: 0, max: 100, step: 10, unit: " m" }].slice(0, this.levels[l - 1].ks); },
  start: () => ({ a: 0, x: 0 }),
  check(l, s0) {
    const L = this.levels[l - 1], s = { x: 0, ...s0 }, A = SIZE[s.a][1], v = 10 * Math.sqrt((L.m * (L.mars ? 0.5 : 1)) / A / 2) * (L.mars ? 1.41 : 1), t = L.H / v, land = s.x + (L.wind || 0) * t, out = { v, t, land };
    if (v > L.vmax) return { ...out, ok: false, say: `Crunch. It hit at ${Math.round(v)} metres a second. The eggs can take ${L.vmax}.` };
    if (L.tmax && t > L.tmax) return { ...out, ok: false, say: `Soft landing, but it took ${Math.round(t)} seconds. It has to be down in ${L.tmax}.` };
    if (L.x != null && Math.abs(land - L.x) > 8) return { ...out, ok: false, say: `The wind carried it ${Math.round(land - s.x)} m, so it landed ${Math.round(Math.abs(land - L.x))} m ${land > L.x ? "past" : "short of"} the camp.` };
    return { ...out, ok: true, say: `Down safely at ${Math.round(v)} metres a second, after ${Math.round(t)} seconds. No broken eggs.` };
  },
};

/* ------------------------------------------------ magnets: a train held together by poles */
// c: M a magnet car, F a magnet car that's bolted down, I an iron car. o: 1 is turned round. j: + must pull together, - must push apart
export const magnets = {
  levels: [
    { c: "MMM", o: [0, 1, 0], j: "++", max: 1 },
    { c: "FMMM", o: [1, 0, 1, 0], j: "+++", max: 3 },
    { c: "MMMM", o: [0, 0, 0, 0], j: "+-+", max: 2 },
    { c: "FMMIM", o: [0, 0, 1, 0, 1], j: "-+++", max: 2 },
    { c: "MMMFMM", o: [0, 1, 0, 0, 1, 0], j: "+-+-+", max: 3 },
  ],
  start(l) { return [...this.levels[l - 1].o]; },
  // how two neighbours act on each other: 1 pull, -1 push
  pull(l, o, i) { const c = this.levels[l - 1].c; return c[i] === "I" || c[i + 1] === "I" ? 1 : o[i] === o[i + 1] ? 1 : -1; },
  check(l, o) {
    const L = this.levels[l - 1], js = [...L.j].map((_, i) => this.pull(l, o, i)), bad = js.findIndex((x, i) => x !== (L.j[i] === "+" ? 1 : -1)), flips = o.filter((x, i) => x !== L.o[i]).length;
    if (bad >= 0) return { ok: false, js, bad, flips, say: js[bad] > 0 ? `Cars ${bad + 1} and ${bad + 2} snapped together, but they need a gap. Same poles push apart.` : `Cars ${bad + 1} and ${bad + 2} pushed each other away. Two of the same pole are facing.` };
    if (flips > L.max) return { ok: false, js, bad, flips, say: `It works, but you turned ${flips} cars round. Can you do it by turning ${L.max === 1 ? "just 1" : L.max}?` };
    return { ok: true, js, bad, flips, say: `Every car is where it should be, with ${flips === 1 ? "1 car" : `${flips} cars`} turned round.` };
  },
  states(l) { const L = this.levels[l - 1]; return bits(L.c.length).filter((o) => o.every((x, i) => L.c[i] === "M" || x === L.o[i])); },
};

/* ------------------------------------------------ tug: pulls add up */
const DIR = ["→", "↗", "↑", "↖", "←", "↙", "↓", "↘"], vec = (d, n) => [n * Math.cos((d * Math.PI) / 4), n * Math.sin((d * Math.PI) / 4)];
export const tug = {
  DIR,
  // t: [strength, directions it can pull in]; go: direction of the dock; sea: [direction, strength]; min: pull needed
  levels: [
    { t: [[2, [2, 3, 4]], [2, [0, 6, 7]]], go: 1, min: 2 },
    { t: [[3, [1, 2, 3]], [3, [5, 6, 7]]], go: 0, min: 4 },
    { t: [[3, [0, 1, 2]], [3, [2, 3, 4]]], go: 0, sea: [6, 3], min: 2.9 },
    { t: [[4, [1, 2, 3]], [2, [5, 6, 7]], [2, [0, 6, 7]]], go: 0, min: 5 },
    { t: [[3, [0, 2, 4]], [4, [2, 4, 6]], [3, [1, 3, 5]]], go: 2, sea: [0, 2.12], min: 5 },
  ],
  knobs(l) { return this.levels[l - 1].t.map(([n, d], i) => ({ k: "abc"[i], label: `Tug ${"ABC"[i]}, pulls ${n}`, opts: d.map((x) => DIR[x]) })); },
  start(l) { return Object.fromEntries(this.levels[l - 1].t.map((_, i) => ["abc"[i], 1])); },
  sum(l, s) { const L = this.levels[l - 1], vs = L.t.map(([n, d], i) => vec(d[s["abc"[i]]], n)); if (L.sea) vs.push(vec(...L.sea)); return { vs, x: sum(vs.map((v) => v[0])), y: sum(vs.map((v) => v[1])) }; },
  check(l, s) {
    const L = this.levels[l - 1], r = this.sum(l, s), n = Math.hypot(r.x, r.y), g = vec(L.go, 1), al = r.x * g[0] + r.y * g[1], off = Math.abs(r.x * g[1] - r.y * g[0]), out = { ...r, n };
    if (n < 0.6) return { ...out, ok: false, say: "The pulls cancel out, so the ship stays still." };
    if (al <= 0 || off / n > 0.26) return { ...out, ok: false, say: `The ship drifted the wrong way.${L.sea ? " Don't forget the current is pushing too." : " Part of each pull is going sideways."}` };
    if (al < L.min) return { ...out, ok: false, say: "It's heading the right way, but too slowly. The boats are wasting pull against each other." };
    return { ...out, ok: true, say: "All the pulls add up to one straight line into the dock." };
  },
};

/* ------------------------------------------------ bump: a moving cart hands on its push */
const FL = [["Ice", 0.5], ["Wood", 1], ["Carpet", 2.5]];
export const bump = {
  FL,
  levels: [
    { M: 4, box: [2.4, 4.2], m: 4, floor: 1, ks: ["v"] },
    { M: 4, box: [5, 6.6], floor: 1, ks: ["m", "v"], vmax: 4 },
    { M: 8, box: [3, 4.2], floor: 2, ks: ["m", "v"] },
    { M: 2, box: [6, 7], floor: 0, ks: ["m", "v"], mmax: 1 },
    { M: 8, box: [5.5, 6.5], ks: ["m", "v", "f"], vmax: 3 },
  ],
  knobs(l) { const L = this.levels[l - 1], K = { m: { k: "m", label: "Cart weighs", opts: ["1 kg", "2 kg", "4 kg", "8 kg"].slice(0, (L.mmax ?? 3) + 1) }, v: { k: "v", label: "Speed", opts: ["1", "2", "3", "4", "5"].slice(0, L.vmax ?? 5) }, f: { k: "f", label: "Floor", opts: FL.map((x) => x[0]) } }; return L.ks.map((k) => K[k]); },
  start: (l) => ({ m: l === 4 ? 1 : 3, v: 0, f: 1 }),
  check(l, s0) {
    const L = this.levels[l - 1], m = L.m ?? 2 ** s0.m, v = s0.v + 1, f = FL[L.floor ?? s0.f][1], v2 = (m * v) / (m + L.M), d = Math.round(((v2 * v2 * 1.35) / f) * 10) / 10, out = { m, v, v2, d }, mid = d < L.box[0];
    if (d >= L.box[0] && d <= L.box[1]) return { ...out, ok: true, say: `They rolled ${d} m together and stopped in the bay.` };
    return { ...out, ok: false, say: mid ? `They only rolled ${d} m. The parked cart is heavy, so it needs a bigger push.` : `Too far: they rolled ${d} m and went past the bay.` };
  },
};

/* ------------------------------------------------ wind: a turbine for the village */
const BL = [[2, 0.8], [3, 1], [6, 1.1]], TL = [["Flat", 0.15], ["Slight", 1], ["Half", 0.55], ["Edge on", 0]], LN = [["Short", 1], ["Medium", 2], ["Long", 3]];
export const wind = {
  BL, TL, LN,
  levels: [
    { w: 1, need: 4, fix: { b: 1, n: 1 }, ks: ["t"] },
    { w: 1, need: 8, fix: { b: 1 }, ks: ["n", "t"] },
    { w: 1, need: 3, cost: 6, ks: ["b", "n", "t"], start: { b: 2, n: 2, t: 0 } },
    { w: 2, need: 8, max: 5, ks: ["b", "n", "t"], start: { b: 2, n: 2, t: 1 } },
    { w: 2, need: 9, max: 4, cost: 10, ks: ["b", "n", "t"], start: { b: 1, n: 2, t: 1 } },
  ],
  knobs(l) { const K = { b: { k: "b", label: "Blades", opts: BL.map((x) => String(x[0])) }, n: { k: "n", label: "Length", opts: LN.map((x) => x[0]) }, t: { k: "t", label: "Blade tilt", opts: TL.map((x) => x[0]) } }; return this.levels[l - 1].ks.map((k) => K[k]); },
  start(l) { const L = this.levels[l - 1]; return { b: 0, n: 0, t: 0, ...L.fix, ...L.start }; },
  check(l, s0) {
    const L = this.levels[l - 1], s = { ...s0, ...L.fix }, len = LN[s.n][1], e = TL[s.t][1], b = BL[s.b], lamps = Math.floor(len * len * L.w * e * b[1] + 0.01), strain = +(len * L.w * e).toFixed(1), cost = b[0] * len, out = { lamps, strain, cost, spin: e * b[1] * L.w };
    if (L.max && strain > L.max) return { ...out, ok: false, broke: 1, say: "Crack! In this gale, long blades at that tilt spin too hard. Calm them down." };
    if (lamps < L.need) return { ...out, ok: false, say: lamps === 0 ? "It hardly turns. The wind needs a slanted blade to push against." : `${lamps} ${lamps === 1 ? "lamp is" : "lamps are"} lit. The village needs ${L.need}.` };
    if (L.cost && cost > L.cost) return { ...out, ok: false, say: `Bright enough, but it uses ${cost} m of blade and you have ${L.cost} m.` };
    return { ...out, ok: true, say: `${lamps} lamps lit${L.cost ? `, using ${cost} m of blade` : ""}. The village can see again.` };
  },
};

/* ------------------------------------------------ sound: long, loose and thick means low */
// pitch = tightness / (length x thickness), in steps of 60 wobbles a second
const LEN = [["Full", 4], ["¾", 3], ["Half", 2], ["¼", 1]], TI = [["Loose", 1], ["Firm", 1.5], ["Tight", 2]];
export const sound = {
  LEN, TI,
  levels: [
    { s: [{ w: 1, want: 240 }], ks: ["n"] },
    { s: [{ w: 1, want: 180 }], ks: ["n", "t"] },
    { s: [{ w: 1, want: 240 }, { w: 2, want: 240 }], ks: ["n"] },
    { s: [{ w: 1, want: 240 }, { w: 2, want: 180 }], ks: ["n", "t"] },
    { s: [{ w: 1, want: 180 }, { w: 2, want: 240 }, { w: 3, want: 160 }], ks: ["n", "t"] },
  ],
  knobs(l) { const L = this.levels[l - 1], many = L.s.length > 1; return L.s.flatMap((_, i) => [{ k: `n${i}`, label: `${many ? `String ${i + 1} length` : "Length"}`, opts: LEN.map((x) => x[0]) }, ...(L.ks.includes("t") ? [{ k: `t${i}`, label: many ? `String ${i + 1} pull` : "Pull", opts: TI.map((x) => x[0]) }] : [])]); },
  start(l) { return Object.fromEntries(this.knobs(l).map((k) => [k.k, 0])); },
  hz(l, s, i) { return Math.round((480 * TI[s[`t${i}`] ?? 0][1]) / (LEN[s[`n${i}`]][1] * this.levels[l - 1].s[i].w)); },
  check(l, s) {
    const L = this.levels[l - 1], hz = L.s.map((_, i) => this.hz(l, s, i)), bad = hz.findIndex((h, i) => Math.abs(h - L.s[i].want) > 3);
    if (bad >= 0) return { ok: false, hz, bad, say: `${L.s.length > 1 ? `String ${bad + 1}` : "That note"} is too ${hz[bad] > L.s[bad].want ? "high" : "low"}: ${hz[bad]} wobbles a second, not ${L.s[bad].want}.` };
    return { ok: true, hz, bad, say: `${L.s.length > 1 ? "All in tune" : "In tune"}: ${and(hz.map(String))} wobbles a second.` };
  },
};

export const RULES = { bee, hide, heart, joints, mud, rain, fossils, spin, seasons, eclipse, orbit, rocket, telescope, melt, chute, magnets, tug, bump, wind, sound };
export const statesOf = (lab, l) => (lab.states ? lab.states(l) : knobStates(lab.knobs(l)));

// The first five keep their own shapes; this gives the tests the same view of them as the rest.
const five = {
  light: { start: (l) => LIGHT[l - 1].m.map((m) => m[2]), states: (l) => bits(LIGHT[l - 1].m.length), check: (l, o) => ({ ok: trace(LIGHT[l - 1], o).end === "plant" }) },
  moon: { start: (l) => (l === 3 ? 20 : 4), states: () => Array.from({ length: 30 }, (_, i) => i), check: (l, d) => { const L = MOON[l - 1]; let o = d / 29.5 - ((L.p + (L.later || 0) / 29.5) % 1); o -= Math.round(o); return { ok: Math.abs(o) * 29.5 <= 1.6 }; } },
  lift: { start: () => [1, 1], states: (l) => [1, 2, 3, 4].flatMap((n) => (LIFT[l - 1].f ? [1, 2, 3] : [1]).map((f) => [n, f])), check: (l, [n, f]) => ({ ok: liftOk(LIFT[l - 1], n, f) && (!LIFT[l - 1].f || f <= liftBest(LIFT[l - 1])) }) },
  unmix: { start: () => [], *states(l) { const L = MIX[l - 1], n = L.has.length + (L.wet ? 0 : 1), go = function* (p) { if (p.length === n) yield p; else for (const t of Object.keys(TOOL)) if (!p.includes(t)) yield* go([...p, t]); }; yield* go([]); }, check: (l, p) => { let st = { has: MIX[l - 1].has, wet: MIX[l - 1].wet }; for (const t of p) { const r = mixStep(st, t); if (r.bad) return { ok: false }; st = r; } return { ok: !st.has.length }; } },
  quake: { start: (l) => [0, 0, QUAKE[l - 1].tank ? 1 : 0], states: (l) => [0, 1, 2].flatMap((w) => [0, 1, 2].flatMap((b) => (QUAKE[l - 1].tank ? [0, 1] : [0]).map((t) => [w, b, t]))), check: (l, [w, b, t]) => { const L = QUAKE[l - 1]; return { ok: qSway(L.n, w, b, L.tank && t) <= 1.3 && qCost(L, w, b) <= L.b }; } },
};
export const ALL = { ...five, ...RULES };
