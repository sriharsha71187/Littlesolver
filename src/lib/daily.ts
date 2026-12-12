// The daily floor: which exhibits are open today and their numbers.
// Same date -> same kinds of exhibit for every child (families can compare notes),
// while the numbers are tuned to each child's level in that skill.
// Pure functions only, so the server (Sol's answer guard) can rebuild any day.

export type Strand = "estimate" | "number" | "world" | "ai";
export type Levels = Record<Strand, number>; // 1 (easiest) .. 5
export type GalleryId = "warm" | "core" | "world" | "ai";

export const STRANDS: Strand[] = ["estimate", "number", "world", "ai"];
export const STRAND_NAMES: Record<Strand, string> = {
  estimate: "Estimating",
  number: "Number sense",
  world: "How the world works",
  ai: "AI skills",
};

export function startLevels(age: number): Levels {
  const l = Math.min(5, Math.max(1, age - 6)); // 7 -> 1, 8 -> 2, 9 -> 3, 10 -> 4, 11 -> 5
  return { estimate: l, number: l, world: l, ai: Math.max(1, l - 1) };
}

/* ---------- seeded randomness ---------- */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
function shuffle<T>(r: () => number, xs: T[]) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const num = (n: number) => `\\b${n}\\b`;

/* ---------- coach material that travels with every exhibit ---------- */
type Coach = { hints: string[]; followup: string; forbid: string[]; brief: string };

/* ---------- gallery 1: estimation ---------- */
export type WarmPuzzle = Coach & {
  kind: "jar" | "tray"; count: number; max: number; thing: string; things: string; title: string; line: string; palette: number;
};
const JAR_THINGS: [string, string][] = [["marble", "marbles"], ["button", "buttons"], ["bead", "beads"], ["gumball", "gumballs"]];
const TRAY_THINGS: [string, string][] = [["seed", "seeds"], ["star", "stars"], ["sprinkle", "sprinkles"], ["pebble", "pebbles"]];
const EST_RANGE = [[20, 45], [40, 85], [70, 140], [110, 210], [160, 300]];

function warm(date: string, level: number): WarmPuzzle {
  const r = rng(`${date}:warm:${level}`);
  const kind = rng(`${date}:warm-kind`)() < 0.5 ? "jar" : "tray";
  const [lo, hi] = EST_RANGE[level - 1];
  const count = int(r, lo, hi);
  const max = Math.ceil((count * 2.2) / 10) * 10;
  const [thing, things] = pick(r, kind === "jar" ? JAR_THINGS : TRAY_THINGS);
  const title = kind === "jar" ? "Guess the jar" : "The busy tray";
  const line = kind === "jar" ? `How many ${things}? Don't count them all.` : `How many ${things} on the tray? No counting every one.`;
  const hints = kind === "jar"
    ? ["Try counting just one row.", "How many rows tall is the pile?", "Rows times the number in one row gets you close."]
    : ["Imagine cutting the tray into equal parts.", "Count the ones in one part only.", "One part times the number of parts gets you close."];
  return {
    kind, count, max, thing, things, title, line, palette: int(r, 0, 3), hints,
    followup: kind === "jar" ? "How could you check your guess without counting every one?" : "Would smaller or bigger parts make your guess better?",
    forbid: [num(count)],
    brief: kind === "jar" ? `A jar of ${things} in neat rows.` : `${things} scattered on a tray.`,
  };
}

/* ---------- gallery 2: number sense ---------- */
export type SharesPuzzle = Coach & { kind: "shares"; items: number; slices: number; friends: number; food: "pizza" | "pie"; each: number; left: number };
export type BalancePuzzle = Coach & { kind: "balance"; target: number; weights: number[]; ways: number; leftBlocks: number[] };
export type CorePuzzle = SharesPuzzle | BalancePuzzle;

function core(date: string, level: number): CorePuzzle {
  const r = rng(`${date}:core:${level}`);
  const kind = rng(`${date}:core-kind`)() < 0.55 ? "shares" : "balance";
  if (kind === "shares") {
    for (let tries = 0; tries < 50; tries++) {
      const slices = pick(r, level <= 2 ? [4, 6] : level <= 4 ? [6, 8] : [8, 10]);
      const items = int(r, 2, Math.min(5, 2 + level));
      const friends = int(r, 3, Math.min(8, 4 + level));
      const total = items * slices;
      if (total % friends === 0 || total < friends * 2) continue;
      const each = Math.floor(total / friends), left = total % friends;
      return {
        kind, items, slices, friends, food: pick(r, ["pizza", "pie"] as const), each, left,
        hints: [`What would make ${items} ${items === 1 ? "one" : "of them"} easier to share?`, "Each press gives every plate one slice. Keep going.", "It stopped with slices left. Why can't it give one more round?"],
        followup: `Good idea. Harder one: could all ${friends} friends get an equal bit of the leftover slices?`,
        forbid: [`\\b${each} (slices? )?each\\b`, `\\b${left} (slices? )?(are )?left\\b`, `\\beach gets? ${each}\\b`],
        brief: `${items} round ${"foods"} cut into ${slices}, shared by ${friends} friends.`,
      };
    }
  }
  const sets = [[1, 2], [1, 2, 3], [1, 2, 5], [2, 3, 5], [2, 5, 10]];
  const weights = sets[level - 1];
  const target = int(r, [5, 8, 11, 17, 25][level - 1], [9, 14, 19, 29, 45][level - 1]);
  const a = int(r, 1, Math.max(1, Math.floor(target / 2)));
  return {
    kind: "balance", target, weights, ways: level >= 3 ? 2 : 1, leftBlocks: [a, target - a],
    hints: ["What does the left side weigh in total?", `Start with your biggest weight that still fits.`, "If it tips too far, swap one weight for smaller ones."],
    followup: "Could you make it level a different way, with fewer weights?",
    forbid: [num(target)],
    brief: `A balance scale; the left pan holds blocks; the child adds weights of ${weights.join(", ")} to the right pan.`,
  };
}

/* ---------- gallery 3a: world wing races ---------- */
export type Lane = { id: string; label: string; icon: string; rate: number };
export type WorldPuzzle = Coach & { kind: "race"; race: string; title: string; object: string; unit: string; lanes: Lane[]; question: string; door: string; doorLine: string };

const RACES = [
  {
    race: "melt", title: "The melting race", object: "ice-cube", unit: "min", door: "The melting race", doorLine: "Which ice cube gives up first?",
    lanes: [
      { id: "sun", label: "In the sun", icon: "sun", rate: 4 },
      { id: "water", label: "In warm water", icon: "droplet", rate: 2 },
      { id: "salt", label: "With salt", icon: "salt", rate: 6 },
      { id: "shade", label: "In the shade", icon: "shade", rate: 10 },
      { id: "towel", label: "Wrapped in a towel", icon: "towel", rate: 16 },
    ],
    question: "Why did the slowest one last so long?",
    hints: ["Think about where ice melts fastest at home.", "What is touching each cube? Air, water, sun, cloth?", "Which things bring heat in, and which keep it out?"],
  },
  {
    race: "dry", title: "The drying race", object: "droplet", unit: "hr", door: "The drying race", doorLine: "Which wet sock dries first?",
    lanes: [
      { id: "windy", label: "Sunny and windy", icon: "sun-with-face", rate: 2 },
      { id: "sun", label: "In the sun", icon: "sun", rate: 3 },
      { id: "shade", label: "In the shade", icon: "shade", rate: 6 },
      { id: "bag", label: "Rolled up in a bag", icon: "basket", rate: 20 },
      { id: "radiator", label: "On a radiator", icon: "thermometer", rate: 2.5 },
    ],
    question: "What does wind do to help a sock dry?",
    hints: ["Where does the water in a wet sock go?", "Think about warm air and moving air.", "Which sock has nowhere for the water to escape?"],
  },
  {
    race: "sprout", title: "The sprouting race", object: "seedling", unit: "days", door: "The sprouting race", doorLine: "Which bean wakes up first?",
    lanes: [
      { id: "warmwet", label: "Warm and damp", icon: "droplet", rate: 3 },
      { id: "coldwet", label: "Damp in the fridge", icon: "ice-cube", rate: 12 },
      { id: "warmdry", label: "Warm but dry", icon: "sun", rate: 30 },
      { id: "dark", label: "Damp in a dark cupboard", icon: "shade", rate: 4 },
    ],
    question: "Did light matter as much as you thought? Why?",
    hints: ["What does a seed need to start growing?", "Which bean has water and warmth?", "Light helps leaves. Does a seed underground see light?"],
  },
] as const;

function world(date: string, level: number): WorldPuzzle {
  const r = rng(`${date}:world:${level}`);
  const R = pick(rng(`${date}:world-kind`), RACES);
  const n = Math.min(R.lanes.length, level <= 2 ? 3 : 4);
  const lanes = shuffle(r, [...R.lanes]).slice(0, n);
  const winner = [...lanes].sort((a, b) => a.rate - b.rate)[0];
  return {
    kind: "race", race: R.race, title: R.title, object: R.object, unit: R.unit, lanes, question: R.question, door: R.door, doorLine: R.doorLine,
    hints: [...R.hints],
    followup: "Where have you seen that happen at home?",
    forbid: [`${esc(winner.label.toLowerCase())}.{0,20}(first|wins|fastest)`, `(first|winner|fastest).{0,20}${esc(winner.label.toLowerCase())}`],
    brief: `${R.title}: ${lanes.map((l) => l.label).join(", ")}. The child ranks which finishes first.`,
  };
}

/* ---------- gallery 3b: AI wing ---------- */
export type SorterItem = { img: string; truth: string; says: string; pct: number; tint?: boolean };
export type SorterPuzzle = Coach & { kind: "sorter"; a: string; b: string; aImg: string; bImg: string; items: SorterItem[]; fixedPct: number; examples: [number, number] };
export type Fact = { text: string; wrong: string; right: number; unit: string };
export type FactPuzzle = Coach & { kind: "facts"; claims: { text: string; ok: boolean; right?: number; unit?: string }[] };
export type AiPuzzle = SorterPuzzle | FactPuzzle;

const PAIRS = [
  { a: "pizza", b: "cookie", aImg: "pizza", bImg: "cookie" },
  { a: "coin", b: "cookie", aImg: "coin", bImg: "cookie" },
  { a: "apple", b: "ball", aImg: "apple", bImg: "dice" },
  { a: "sun", b: "star", aImg: "sun", bImg: "star" },
] as const;
const FACTS: { level: number; ok: string; wrong: string; right: number; unit: string }[] = [
  { level: 1, ok: "A week has 7 days.", wrong: "A spider has 6 legs.", right: 8, unit: "legs" },
  { level: 1, ok: "A triangle has 3 sides.", wrong: "A cat has 3 ears.", right: 2, unit: "ears" },
  { level: 2, ok: "There are 12 months in a year.", wrong: "An hour has 100 minutes.", right: 60, unit: "minutes" },
  { level: 2, ok: "Water freezes at 0 degrees Celsius.", wrong: "An octopus has 6 arms.", right: 8, unit: "arms" },
  { level: 3, ok: "A day has 24 hours.", wrong: "A minute has 100 seconds.", right: 60, unit: "seconds" },
  { level: 3, ok: "Insects have 6 legs.", wrong: "A hexagon has 8 sides.", right: 6, unit: "sides" },
  { level: 4, ok: "Water boils at 100 degrees Celsius at sea level.", wrong: "A year has 300 days.", right: 365, unit: "days" },
  { level: 4, ok: "There are 100 centimetres in a metre.", wrong: "A dozen eggs is 10 eggs.", right: 12, unit: "eggs" },
  { level: 5, ok: "Light from the Sun takes about 8 minutes to reach Earth.", wrong: "A kilogram is 100 grams.", right: 1000, unit: "grams" },
  { level: 5, ok: "Most adults have 32 teeth.", wrong: "A leap year has 364 days.", right: 366, unit: "days" },
];
const TRUE_EXTRA = ["A square has 4 corners.", "Bees make honey.", "The Moon goes around the Earth.", "Plants need light to make food.", "Ice is frozen water.", "Sound travels through air."];

function ai(date: string, level: number): AiPuzzle {
  const r = rng(`${date}:ai:${level}`);
  if (rng(`${date}:ai-kind`)() < 0.5) {
    const P = pick(rng(`${date}:ai-pair`), PAIRS);
    const slips = level >= 3 ? 2 : 1;
    const items: SorterItem[] = [
      { img: P.aImg, truth: P.a, says: P.a, pct: int(r, 93, 99) },
      { img: P.bImg, truth: P.b, says: P.b, pct: int(r, 86, 96) },
      { img: P.bImg, truth: P.b, says: P.a, pct: int(r, 88, 95), tint: true },
    ];
    if (slips === 2) items.push({ img: P.aImg, truth: P.a, says: P.b, pct: int(r, 71, 84), tint: true });
    return {
      kind: "sorter", a: P.a, b: P.b, aImg: P.aImg, bImg: P.bImg, items: shuffle(r, items), fixedPct: int(r, 78, 90), examples: [int(r, 5, 8), int(r, 1, 3)],
      hints: ["Read each label. Does it match the picture?", "Look closely at the ones that look a little different.", "Very sure does not always mean right."],
      followup: "Why do you think more examples helped the sorter?",
      forbid: [],
      brief: `A sorter labels ${P.a}s and ${P.b}s with a confidence percent; ${slips} label${slips > 1 ? "s are" : " is"} wrong.`,
    };
  }
  const pool = FACTS.filter((f) => Math.abs(f.level - level) <= 1);
  const wrong = pick(r, pool);
  const oks = shuffle(r, [...pool.filter((f) => f !== wrong).map((f) => f.ok), ...TRUE_EXTRA]).slice(0, 2);
  const claims = shuffle(r, [...oks.map((t) => ({ text: t, ok: true })), { text: wrong.wrong, ok: false, right: wrong.right, unit: wrong.unit }]);
  return {
    kind: "facts", claims,
    hints: ["Read each one slowly. Which one would you check?", "Picture the real thing and count in your head.", "A chatbot can sound sure and still be wrong."],
    followup: "How could you check a fact like that if nobody was around?",
    forbid: [num(wrong.right), esc(wrong.wrong.slice(0, 12))],
    brief: "A chatbot made three claims; one is wrong. The child finds and fixes it.",
  };
}

/* ---------- the floor ---------- */
const FLOORS = ["The North Hall", "The Glass Hall", "The Long Gallery", "The Round Room", "The Garden Wing", "The Clock Tower", "The Map Room", "The Tall Hall", "The Lantern Room"];
const SOUVENIRS = [
  { img: "magnifier", name: "The magnifier", line: "You looked closely today." },
  { img: "glowing-star", name: "The star", line: "Another visit in your passport." },
  { img: "compass", name: "The compass", line: "You found your own way." },
  { img: "light-bulb", name: "The light bulb", line: "An idea of yours, in your own words." },
  { img: "puzzle", name: "The puzzle piece", line: "One more piece of the museum." },
  { img: "books", name: "The guidebook", line: "You know this floor now." },
];

export type Day = {
  date: string; floor: number; floorName: string;
  warm: WarmPuzzle; core: CorePuzzle; world: WorldPuzzle; ai: AiPuzzle;
  souvenir: (typeof SOUVENIRS)[number]; dinner: string;
};

export function dayNumber(date: string) {
  return Math.floor(Date.parse(date + "T12:00:00Z") / 86400000);
}

export function buildDay(date: string, levels: Levels): Day {
  const n = dayNumber(date);
  const c = core(date, levels.number);
  const dinner = c.kind === "shares"
    ? `If ${c.friends} of us share ${c.items} ${c.food}s cut into ${c.slices}, what do we do with the extra slices?`
    : `How many different ways can you make ${c.target} using only ${c.weights.join("s, ")}s?`;
  return {
    date, floor: (n % 9) + 1, floorName: FLOORS[n % FLOORS.length],
    warm: warm(date, levels.estimate), core: c, world: world(date, levels.world), ai: ai(date, levels.ai),
    souvenir: SOUVENIRS[n % SOUVENIRS.length], dinner,
  };
}

export function coachFor(day: Day, g: GalleryId): Coach {
  return day[g];
}

/* ---------- levelling: small steps, never a visible score ---------- */
export type Outcome = { strand: Strand; clues: number; good: boolean };
export function nextLevels(levels: Levels, out: Outcome): Levels {
  const cur = levels[out.strand];
  let to = cur;
  if (out.good && out.clues === 0) to = cur + 1;
  else if (!out.good && out.clues >= 2) to = cur - 1;
  return { ...levels, [out.strand]: Math.min(5, Math.max(1, to)) };
}
