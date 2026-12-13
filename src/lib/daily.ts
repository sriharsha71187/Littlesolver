// The daily floor: which exhibits are open today and their numbers.
// Same date -> same kinds of exhibit for every child (families can compare notes),
// while the numbers are tuned to each child's level in that skill.
// Pure functions only, so the server (Sol's answer guard) can rebuild any day.
import { esc, int, num, pick, rng, shuffle, type Coach } from "./rand";
import { GAME, gameFor } from "./catalog";
export { rng };

export type Strand = "solve" | "estimate" | "number" | "logic" | "space" | "memory" | "attention" | "world" | "ai" | "money" | "data" | "fair" | "build" | "fake" | "challenge";
export type Levels = Record<Strand, number>; // 1 (easiest) .. 5
export type GalleryId = "solve" | "warm" | "core" | "logic" | "space" | "memory" | "attention" | "world" | "ai" | "money" | "data" | "fair" | "build" | "fake" | "challenge";

export const STRANDS: Strand[] = ["solve", "money", "estimate", "number", "data", "logic", "fair", "space", "build", "world", "fake", "ai", "challenge", "memory", "attention"];
export const STRAND_NAMES: Record<Strand, string> = {
  solve: "Problem solving",
  estimate: "Estimating",
  number: "Number sense",
  logic: "Logic and patterns",
  space: "Shapes and space",
  memory: "Memory",
  attention: "Focus",
  world: "How the world works",
  ai: "AI skills",
  money: "Money and choices",
  data: "Data detective",
  fair: "Fair or not?",
  build: "Build and fix",
  fake: "Real or fake?",
  challenge: "Challenge",
};

export function startLevels(age: number): Levels {
  const l = Math.min(5, Math.max(1, age - 6)); // 7 -> 1, 8 -> 2, 9 -> 3, 10 -> 4, 11 and up -> 5
  // AI and Real or fake start a level lower, until 12: by then kids start everything at the top.
  const soft = age >= 12 ? 5 : Math.max(1, l - 1);
  // Challenge puzzles are contest-style and run older: 10 -> 1 ... 14 -> 5.
  const ch = Math.min(5, Math.max(1, age - 9));
  return { solve: l, estimate: l, number: l, logic: l, space: l, memory: l, attention: l, world: l, ai: soft, money: l, data: l, fair: l, build: l, fake: soft, challenge: ch };
}



/* ---------- gallery 1: estimation ---------- */
export type WarmPuzzle = Coach & {
  kind: "jar" | "tray"; count: number; max: number; thing: string; things: string; title: string; line: string; palette: number;
};
const JAR_THINGS: [string, string][] = [["marble", "marbles"], ["button", "buttons"], ["bead", "beads"], ["gumball", "gumballs"]];
const TRAY_THINGS: [string, string][] = [["seed", "seeds"], ["star", "stars"], ["sprinkle", "sprinkles"], ["pebble", "pebbles"]];
const EST_RANGE = [[20, 45], [40, 85], [70, 140], [110, 210], [160, 300]];

function warm(date: string, level: number, want?: string): WarmPuzzle {
  const r = rng(`${date}:warm:${level}`);
  const kind = want === "jar" || want === "tray" ? want : dayNumber(date) % 2 === 0 ? "jar" : "tray";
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
export type RulePuzzle = Coach & { kind: "rules"; m: number; b: number; rule: string; feeds: number; first: number; tests: number[]; min: number };
export type CorePuzzle = SharesPuzzle | BalancePuzzle;

// The rule machine: a secret "times m, then add b" rule. Find it from examples, then use it.
const RULES: [number, number][][] = [
  [[1, 2], [1, 3], [1, 4], [1, 5]],
  [[1, 6], [1, 8], [1, 10], [2, 0]],
  [[3, 0], [4, 0], [5, 0], [1, -2], [1, -3]],
  [[2, 1], [2, 3], [3, -1], [10, 0]],
  [[3, 2], [4, -1], [2, -3], [5, 1], [10, -1]],
];
export const applyRule = (m: number, b: number, x: number) => m * x + b;
export function ruleWords(m: number, b: number) {
  const parts: string[] = [];
  if (m === 2) parts.push("double it");
  else if (m !== 1) parts.push(`times ${m}`);
  if (b > 0) parts.push(`add ${b}`);
  if (b < 0) parts.push(`take away ${-b}`);
  return parts.join(", then ");
}

function rules(date: string, level: number): RulePuzzle {
  const r = rng(`${date}:rules:${level}`);
  const [m, b] = pick(r, RULES[level - 1]);
  const min = b < 0 ? Math.ceil(-b / m) : 0;
  const first = int(r, Math.max(min, 1), Math.max(min, 1) + 2);
  const pool = shuffle(r, Array.from({ length: 10 }, (_, i) => i + Math.max(min, 2)).filter((x) => x !== first));
  const tests = [pool[0], pool[1], level >= 3 ? int(r, 15, level >= 5 ? 50 : 25) : pool[2]].sort((a, z) => a - z);
  const outs = tests.map((t) => applyRule(m, b, t));
  return {
    kind: "rules", m, b, rule: ruleWords(m, b), feeds: [6, 6, 5, 5, 4][level - 1], first, tests, min,
    hints: ["Feed it numbers in order: 1, then 2, then 3.", "When the number in goes up by 1, how much does the number out go up?", "Is the machine adding, multiplying, or doing both?"],
    followup: "Good. Could you invent a rule that is hard to guess in three tries?",
    forbid: [...outs.map(num), `\\btimes ${m}\\b`, ...(b ? [`\\b(add|plus|minus|take away|subtract) ${Math.abs(b)}\\b`] : []), ...(m === 2 ? ["\\bdoubl"] : [])],
    brief: `A number machine with a secret rule (in times ${m}, then add ${b}). The child feeds numbers in, then predicts outputs for ${tests.join(", ")}.`,
  };
}

function core(date: string, level: number, want?: string): CorePuzzle {
  const r = rng(`${date}:core:${level}`);
  // The number room alternates fair shares and the balance, so the same game never comes two days running.
  const kind = want === "shares" || want === "balance" ? want : dayNumber(date) % 2 === 0 ? "shares" : "balance";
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

/* ---------- logic: who has which pet ---------- */
// A small logic grid. Clues are generated until exactly one answer fits, then trimmed to the fewest needed.
export const PETS = ["dog", "cat", "fish", "rabbit", "turtle"] as const;
export type Pet = (typeof PETS)[number];
export type PetClue = { kid: number; pet: Pet; has: boolean };
export type PetsPuzzle = Coach & { kind: "pets"; kids: string[]; pets: Pet[]; answer: Pet[]; clues: PetClue[] };
const KIDS = ["Mia", "Leo", "Ana", "Sam", "Kai", "Zoe", "Raj", "Ivy"];

function perms<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}
const fits = (p: Pet[], cs: PetClue[]) => cs.every((c) => (p[c.kid] === c.pet) === c.has);

function pets(date: string, level: number): PetsPuzzle {
  const r = rng(`${date}:pets:${level}`);
  const n = level >= 4 ? 4 : 3;
  const kids = shuffle(r, KIDS).slice(0, n);
  const petList = shuffle(r, [...PETS]).slice(0, n);
  const answer = shuffle(r, petList);
  const all = perms(petList);
  // Negative clues make the child reason; lower levels get one "has" clue to start from.
  const pool: PetClue[] = shuffle(r, kids.flatMap((_, k) => petList.filter((p) => p !== answer[k]).map((p) => ({ kid: k, pet: p, has: false }))));
  const clues: PetClue[] = level <= 2 ? [{ kid: int(r, 0, n - 1), pet: "dog", has: true }] : [];
  if (clues.length) clues[0].pet = answer[clues[0].kid];
  for (const c of pool) {
    if (all.filter((p) => fits(p, clues)).length === 1) break;
    clues.push(c);
  }
  // Trim: drop any clue the answer doesn't need.
  for (let i = clues.length - 1; i >= 0; i--) {
    const without = clues.filter((_, j) => j !== i);
    if (all.filter((p) => fits(p, without)).length === 1) clues.splice(i, 1);
  }
  return {
    kind: "pets", kids, pets: petList, answer, clues: shuffle(r, clues),
    hints: ["Start with a clue that says someone does NOT have a pet. Cross it off.", "Look for a row with only one pet left. That one must be theirs.", "Once a pet is taken, nobody else can have it. Cross it off for everyone else."],
    followup: "Which clue helped most, and why?",
    forbid: kids.map((k, i) => `${k}.{0,20}\\b${answer[i]}`),
    brief: `A logic grid: ${n} children, ${n} pets, clues say who does or doesn't have each pet.`,
  };
}

export function clueText(p: PetsPuzzle, c: PetClue) {
  return c.has ? `${p.kids[c.kid]} has the ${c.pet}.` : `${p.kids[c.kid]} does not have the ${c.pet}.`;
}

export type LogicPuzzle = RulePuzzle | PetsPuzzle;
function logic(date: string, level: number, want?: string): LogicPuzzle {
  const kind = want === "rules" || want === "pets" ? want : dayNumber(date) % 2 === 0 ? "rules" : "pets";
  return kind === "rules" ? rules(date, level) : pets(date, level);
}

/* ---------- space: pack the crate ---------- */
// A rectangle cut into pieces. The child fits them back in with no gaps; rotation from level 3.
export type Cell = [number, number]; // [col, row]
export type Piece = { id: number; cells: Cell[] }; // cells normalised to start at 0,0
export type CratePuzzle = Coach & { kind: "crate"; w: number; h: number; pieces: Piece[]; rotate: boolean };

export function normalise(cells: Cell[]): Cell[] {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my] as Cell).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
export const rotateCells = (cells: Cell[]): Cell[] => normalise(cells.map(([x, y]) => [-y, x] as Cell));

function crate(date: string, level: number): CratePuzzle {
  const r = rng(`${date}:crate:${level}`);
  const [w, h, maxSize] = [[3, 2, 3], [3, 3, 3], [4, 3, 4], [4, 4, 4], [5, 4, 5]][level - 1];
  for (let attempt = 0; attempt < 200; attempt++) {
    const owner: number[][] = Array.from({ length: h }, () => Array(w).fill(-1));
    const pieces: Cell[][] = [];
    let ok = true;
    for (let y = 0; y < h && ok; y++) for (let x = 0; x < w && ok; x++) {
      if (owner[y][x] !== -1) continue;
      const id = pieces.length, cells: Cell[] = [[x, y]];
      owner[y][x] = id;
      const size = int(r, 2, maxSize);
      while (cells.length < size) {
        const opts: Cell[] = [];
        for (const [cx, cy] of cells) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && owner[ny][nx] === -1) opts.push([nx, ny]);
        }
        if (!opts.length) break;
        const [nx, ny] = pick(r, opts);
        owner[ny][nx] = id;
        cells.push([nx, ny]);
      }
      if (cells.length < 2) ok = false;
      pieces.push(cells);
    }
    if (!ok || pieces.length < 3) continue;
    const rotate = level >= 3;
    return {
      kind: "crate", w, h, rotate,
      pieces: shuffle(r, pieces.map((cells, id) => {
        let c = normalise(cells);
        if (rotate) for (let k = int(r, 0, 3); k > 0; k--) c = rotateCells(c);
        return { id, cells: c };
      })),
      hints: ["Start with the biggest or oddest-shaped piece.", "Corners are hard to fill. Which piece fits a corner?", rotate ? "Try turning a piece. Some only fit one way round." : "Count the empty squares. Which piece has that many?"],
      followup: "Which piece was hardest to place, and how did you find its spot?",
      forbid: [],
      brief: `A ${w} by ${h} crate to fill with ${pieces.length} shaped pieces, no gaps${rotate ? ", pieces can be turned" : ""}.`,
    };
  }
  throw new Error("crate generation failed");
}

/* ---------- memory: remember the path ---------- */
// Tiles light up one by one; the child taps them back in order (a Corsi-style working-memory task).
export type MemoryPuzzle = Coach & { kind: "path"; size: number; rounds: number[][] };
function memory(date: string, level: number): MemoryPuzzle {
  const r = rng(`${date}:path:${level}`);
  const size = level >= 4 ? 5 : 4;
  const len = [3, 4, 5, 6, 7][level - 1];
  const rounds = [len, len, len + 1].map((n) => {
    const seq: number[] = [];
    while (seq.length < n) { const t = int(r, 0, size * size - 1); if (seq[seq.length - 1] !== t && !seq.includes(t)) seq.push(t); }
    return seq;
  });
  return {
    kind: "path", size, rounds,
    hints: ["Say the path out loud as it lights up, like a story.", "Look for a shape: does the path make a line, a zigzag, a corner?", "Group the steps in twos or threes. Chunks are easier to hold."],
    followup: "What trick did you use to remember the path?",
    forbid: [],
    brief: `Tiles on a ${size} by ${size} grid light up in order; the child repeats the path. Paths of ${len} to ${len + 1} steps.`,
  };
}

/* ---------- attention: find them all ---------- */
export type SpotItem = { img: string; flip: boolean; target: boolean; x: number; y: number; rot: number };
export type AttentionPuzzle = Coach & { kind: "spot"; ask: string; items: SpotItem[]; targets: number };
const CRITTERS = ["fish", "turtle", "rabbit", "cat", "dog"];
function attention(date: string, level: number): AttentionPuzzle {
  const r = rng(`${date}:spot:${level}`);
  const total = [16, 20, 25, 30, 36][level - 1];
  const targets = [4, 5, 5, 6, 7][level - 1];
  const main = pick(r, ["fish", "turtle"]);
  const facing = level >= 3; // from level 3 the target differs only by which way it faces
  const ask = facing ? `Tap every ${main} facing left.` : `Tap every ${main}.`;
  const others = CRITTERS.filter((c) => c !== main);
  const items: Omit<SpotItem, "x" | "y">[] = [];
  for (let i = 0; i < targets; i++) items.push({ img: main, flip: facing ? false : r() < 0.5, target: true, rot: 0 });
  while (items.length < total) {
    const lookAlike = facing && r() < 0.55;
    items.push({ img: lookAlike ? main : pick(r, others), flip: lookAlike ? true : r() < 0.5, target: false, rot: 0 });
  }
  // Lay them on a loose grid with a little jitter so rows don't guide the eye.
  const cols = Math.ceil(Math.sqrt(total * 1.2));
  const cells = shuffle(r, Array.from({ length: cols * Math.ceil(total / cols) }, (_, i) => i)).slice(0, total);
  const rows = Math.ceil(total / cols);
  const placed: SpotItem[] = shuffle(r, items).map((it, i) => ({
    ...it, rot: int(r, -18, 18),
    x: ((cells[i] % cols) + 0.5 + (r() - 0.5) * 0.4) / cols,
    y: (Math.floor(cells[i] / cols) + 0.5 + (r() - 0.5) * 0.4) / rows,
  }));
  return {
    kind: "spot", ask, items: placed, targets,
    hints: ["Search in rows, left to right, like reading.", "Look only at the shape first, then check which way it faces.", "Count how many you've found. Are any left in the corners?"],
    followup: "How did you make sure you didn't miss any?",
    forbid: [`\\b${targets}\\b`],
    brief: `A busy picture of animals; the child must find every target: ${ask}`,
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

function world(date: string, level: number, want?: string): WorldPuzzle {
  const r = rng(`${date}:world:${level}`);
  const R = RACES.find((x) => x.race === want) ?? RACES[dayNumber(date) % RACES.length];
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
// The AI wing teaches when to use AI and how to ask it well. The AI here is simulated:
// it behaves the same way every time, so the exhibit (not Sol) can check the child's work.

export type Owner = "me" | "ai" | "adult" | "tool";
export const OWNERS: { id: Owner; name: string; sub: string; img: string }[] = [
  { id: "me", name: "Me", sub: "my own brain", img: "brain" },
  { id: "ai", name: "AI helper", sub: "a chat or picture AI", img: "robot" },
  { id: "adult", name: "A grown-up", sub: "parent or teacher", img: "adult" },
  { id: "tool", name: "A plain tool", sub: "calculator, map, app", img: "tool" },
];

type JobKind = "feel" | "own" | "choose" | "learn" | "ideas" | "explain" | "feedback" | "exact" | "fact" | "safe";
// Who can do each kind of job well. The first is the best fit.
export const JOB_OK: Record<JobKind, Owner[]> = {
  feel: ["me"], own: ["me"], choose: ["me"], learn: ["me"],
  ideas: ["ai", "me"], explain: ["ai", "tool", "adult"], feedback: ["ai", "adult"],
  exact: ["tool", "me"], fact: ["tool"], safe: ["adult"],
};
// What happens when the job goes to a helper that doesn't fit. Shown, never scored as a red cross.
export const JOB_MISS: Record<JobKind, Partial<Record<Owner, string>>> = {
  feel: { ai: "It reads like a card for anyone. Only you know what you feel.", adult: "It's nice, but it's their words now, not yours.", tool: "A tool can't know what you feel." },
  own: { ai: "It works, but now it's AI's idea, not yours.", adult: "Now it's their idea, not yours.", tool: "No tool can invent your idea." },
  choose: { ai: "AI doesn't know you or your friends. Its pick is a guess.", adult: "They picked well, but this was your call.", tool: "No tool knows what you like." },
  learn: { ai: "Done fast. But at the quiz, it's in AI's head, not yours.", adult: "Now they know it. You still don't.", tool: "A tool can look it up. You still have to learn it." },
  ideas: { adult: "They helped, but that took a lot of their time. AI gives lots of ideas fast.", tool: "A calculator or a map has no ideas to give." },
  explain: { me: "You're stuck because you don't know it yet. This is a good time to ask." },
  feedback: { me: "It's hard to spot gaps in your own work. A second reader helps.", tool: "A spell checker finds typos, not whether it's good." },
  exact: { ai: "AI is usually right with sums, but it can slip. A calculator never does.", adult: "They can, but a calculator is quicker and sure." },
  fact: { me: "Nobody knows that from memory. Look it up.", ai: "AI might be out of date or guessing. An app has the real answer.", adult: "They'd look it up in an app anyway." },
  safe: { me: "Money, private details and risky things need a grown-up's OK.", ai: "Never give AI or a website private details or money. Ask a grown-up.", tool: "Money, private details and risky things need a grown-up's OK." },
};

export type Job = { id: string; text: string; kind: JobKind; good: string };
export type PlanPuzzle = Coach & { kind: "plan"; title: string; line: string; img: string; jobs: Job[] };

// The first four jobs of each project always mix: one for me, one for AI, one for a tool, one for a grown-up.
const PROJECTS: { title: string; line: string; img: string; jobs: Omit<Job, "id">[] }[] = [
  {
    title: "Grandma's birthday card", line: "Five jobs. Who should do each one?", img: "gift",
    jobs: [
      { text: "Say what you love about Grandma", kind: "feel", good: "Grandma reads it twice. It sounds just like you." },
      { text: "Get 10 ideas for the front of the card", kind: "ideas", good: "Ten ideas in seconds. You only need one." },
      { text: "Add up the stickers: 1.20 and 0.85", kind: "exact", good: "2.05. No doubt about it." },
      { text: "Buy the card online", kind: "safe", good: "A grown-up pays safely." },
      { text: "Pick the idea Grandma would like best", kind: "choose", good: "You know her best. Good pick." },
      { text: "Explain what 'anniversary' means", kind: "explain", good: "Now you know the word, and can use it." },
    ],
  },
  {
    title: "The volcano model", line: "A school project. Who should do each job?", img: "test-tube",
    jobs: [
      { text: "Learn how a volcano erupts, for Friday's quiz", kind: "learn", good: "At the quiz you explain it in your own words." },
      { text: "Explain the word 'magma' in simple words", kind: "explain", good: "Magma is melted rock underground. Got it." },
      { text: "Measure 200 ml of vinegar", kind: "exact", good: "Exactly 200 ml. Fizz time." },
      { text: "Use the hot glue gun", kind: "safe", good: "A grown-up handles the hot part. No burns." },
      { text: "Get ideas for building the model", kind: "ideas", good: "Paper, clay or a bottle? Lots to pick from." },
      { text: "Choose which model you will build", kind: "choose", good: "You picked the one you can really make." },
    ],
  },
  {
    title: "The class picnic", line: "You're the planner. Who should do each job?", img: "basket",
    jobs: [
      { text: "Pick games your friends will love", kind: "choose", good: "You know your friends. Everyone joins in." },
      { text: "Think up 10 picnic games", kind: "ideas", good: "Ten games in seconds. Some are great, some are silly." },
      { text: "Find out if it will rain on Saturday", kind: "fact", good: "The weather app says sunny. Picnic on." },
      { text: "Share your home address in the class chat", kind: "safe", good: "A grown-up shares it the safe way, or not at all." },
      { text: "Work out sandwiches: 12 kids, 2 each", kind: "exact", good: "24 sandwiches. Nobody goes hungry." },
      { text: "Check your invitation for confusing bits", kind: "feedback", good: "You fix one confusing line before it goes out." },
    ],
  },
  {
    title: "A story for the school paper", line: "It's your story. Who should do each job?", img: "books",
    jobs: [
      { text: "Come up with your story's big idea", kind: "own", good: "It's your idea, and it shows." },
      { text: "Get 5 name ideas for the dragon", kind: "ideas", good: "Ember, Pip, Smudge... you choose." },
      { text: "Count the words: the limit is 300", kind: "exact", good: "287 words. Just under." },
      { text: "Put a photo of your friend in it", kind: "safe", good: "A grown-up asks your friend's family first." },
      { text: "Get feedback on your first draft", kind: "feedback", good: "You find two bits to make clearer." },
      { text: "Write the ending", kind: "own", good: "An ending only you could have written." },
    ],
  },
];

export const JOB_COUNT = [4, 4, 5, 5, 6];

function plan(date: string, level: number): PlanPuzzle {
  const r = rng(`${date}:plan:${level}`);
  const P = pick(rng(`${date}:ai-pair`), PROJECTS);
  const n = JOB_COUNT[level - 1];
  const jobs = shuffle(r, P.jobs.slice(0, n).map((j, i) => ({ ...j, id: `j${i}` })));
  return {
    kind: "plan", title: P.title, line: P.line.replace("Five", ["Four", "Four", "Five", "Five", "Six"][level - 1]), img: P.img, jobs,
    hints: ["For each job, ask: do I need to learn this, or feel this, myself?", "Is it about exact numbers or today's facts? A plain tool is sure.", "Money, private details or anything risky? That needs a grown-up."],
    followup: "Which job would you never give to an AI, and why?",
    forbid: [],
    brief: `A planning board for "${P.title}". The child gives each job to Me, AI helper, a grown-up or a plain tool, then runs the plan.`,
  };
}

// Ask it well: get a picture AI to draw a target postcard. Anything left out of the request, it guesses.
export type Card = { thing: string; count: number; size: "big" | "small"; place: string; time: "day" | "night" };
export type CardKey = keyof Card;
export const THINGS: { id: string; one: string; many: string; img: string }[] = [
  { id: "rocket", one: "rocket", many: "rockets", img: "rocket" },
  { id: "apple", one: "apple", many: "apples", img: "apple" },
  { id: "star", one: "star", many: "stars", img: "star" },
  { id: "cookie", one: "cookie", many: "cookies", img: "cookie" },
  { id: "robot", one: "robot", many: "robots", img: "robot" },
  { id: "pizza", one: "pizza", many: "pizzas", img: "pizza" },
];
export const PLACES = ["sea", "park", "desert", "snow"] as const;
export const CARD_KEYS: CardKey[] = ["thing", "place", "count", "time", "size"];
export type AskPuzzle = Coach & { kind: "ask"; target: Card; checks: CardKey[]; who: string };

function ask(date: string, level: number): AskPuzzle {
  const r = rng(`${date}:ask:${level}`);
  const target: Card = {
    thing: pick(r, THINGS).id, count: int(r, 2, level >= 4 ? 6 : 4), size: r() < 0.5 ? "big" : "small",
    place: pick(r, PLACES), time: r() < 0.5 ? "day" : "night",
  };
  const checks = CARD_KEYS.slice(0, level + 1 > 5 ? 5 : level + 1);
  return {
    kind: "ask", target, checks, who: pick(r, ["Grandma", "your teacher", "your cousin", "a pen pal"]),
    hints: ["Look at the postcard. What is in it, and where is it?", "Anything you leave out, the AI guesses. Which details did it guess?", "Add the missing words, like how many, day or night, big or small."],
    followup: "Next time you ask an AI for something, what will you remember to say?",
    forbid: [],
    brief: `A picture AI must draw a postcard; the child writes the request. Details that matter: ${checks.join(", ")}.`,
  };
}

const NUMS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
// Reads a child's request the way a simple picture AI might: it picks out the words it knows.
export function readRequest(text: string): Partial<Card> {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9 ]/g, " ")} `;
  const out: Partial<Card> = {};
  for (const th of THINGS) {
    if (new RegExp(` (${th.many}|${th.one}s?)( |$)`).test(t) || (th.id === "cookie" && / biscuits? /.test(t))) { out.thing = th.id; break; }
  }
  const n = t.match(/ (\d{1,2}|one|two|three|four|five|six|seven|eight|nine) /);
  if (n) out.count = /\d/.test(n[1]) ? Number(n[1]) : NUMS[n[1]];
  else if (out.thing && / (a|an) [a-z ]{0,20}?(rocket|apple|star|cookie|robot|pizza|biscuit) /.test(t)) out.count = 1;
  if (/ (sea|ocean|water|beach|waves?) /.test(t)) out.place = "sea";
  else if (/ (park|grass|garden|field|trees?) /.test(t)) out.place = "park";
  else if (/ (desert|sand|sandy|dunes?|cactus) /.test(t)) out.place = "desert";
  else if (/ (snow|snowy|ice|icy|winter) /.test(t)) out.place = "snow";
  if (/ (night|dark|evening|nighttime|midnight) /.test(t)) out.time = "night";
  else if (/ (day|daytime|sunny|morning|afternoon|sun) /.test(t)) out.time = "day";
  if (/ (big|large|huge|giant|enormous) /.test(t)) out.size = "big";
  else if (/ (small|tiny|little|mini) /.test(t)) out.size = "small";
  return out;
}

// What the simulated AI draws: what was asked, plus a guess for everything else.
// Guesses for the details that matter never land on the target, so luck can't stand in for a clear request.
export function draw(req: Partial<Card>, target: Card, seed: string): { card: Card; guessed: CardKey[] } {
  const r = rng(seed);
  const guessed = CARD_KEYS.filter((k) => req[k] === undefined);
  const other = <T,>(xs: readonly T[], not: T) => pick(r, xs.filter((x) => x !== not));
  const card: Card = {
    thing: req.thing ?? other(THINGS.map((t) => t.id), target.thing),
    count: Math.min(9, Math.max(1, req.count ?? other([1, 2, 3, 4, 5, 6], target.count))),
    size: req.size ?? (target.size === "big" ? "small" : "big"),
    place: req.place ?? other(PLACES, target.place),
    time: req.time ?? (target.time === "day" ? "night" : "day"),
  };
  return { card, guessed };
}

export type AiPuzzle = PlanPuzzle | AskPuzzle;

function ai(date: string, level: number, want?: string): AiPuzzle {
  const kind = want === "plan" || want === "ask" ? want : dayNumber(date) % 2 === 0 ? "plan" : "ask";
  return kind === "plan" ? plan(date, level) : ask(date, level);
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

// Today's line-up. Problem solving (one real-world problem with several steps) opens every day; the
// other two rooms are drawn from the eight skill rooms, and the three come in a random order.
// The skill rooms never repeat from yesterday, so two days in a row always look different. Each day
// depends on the day before, so the chain is walked forward from a fixed start date (cached).
export const ROOMS: GalleryId[] = ["solve", "money", "warm", "core", "data", "logic", "fair", "space", "build", "world", "fake", "ai", "challenge", "memory", "attention"];
// Memory and Focus stay in free play but no longer come up in the daily visit: the visit is about
// real-world thinking, not brain training.
// Challenge isn't in the skill-room draw either: it joins the visit for older kids (see withChallenge).
const SKILL_ROOMS = ROOMS.filter((g) => g !== "solve" && g !== "memory" && g !== "attention" && g !== "challenge");
export const ROOM_MINUTES: Record<GalleryId, number> = { solve: 7, warm: 4, core: 6, logic: 5, space: 5, memory: 4, attention: 3, world: 5, ai: 5, money: 5, data: 5, fair: 5, build: 5, fake: 5, challenge: 6 };
const LINEUP_START = dayNumber("2026-01-01");
const skills = new Map<number, GalleryId[]>();
function skillsFor(n: number): GalleryId[] {
  if (n <= LINEUP_START) return shuffle(rng(`lineup:${n}`), SKILL_ROOMS).slice(0, 2);
  const hit = skills.get(n);
  if (hit) return hit;
  let prev = skillsFor(LINEUP_START);
  let from = LINEUP_START + 1;
  for (let k = n - 1; k > LINEUP_START; k--) { const c = skills.get(k); if (c) { prev = c; from = k + 1; break; } }
  for (let k = from; k <= n; k++) {
    prev = shuffle(rng(`lineup:${k}`), SKILL_ROOMS.filter((g) => !prev.includes(g))).slice(0, 2);
    skills.set(k, prev);
  }
  return prev;
}
export function lineUp(date: string): GalleryId[] {
  const n = dayNumber(date);
  return shuffle(rng(`order:${n}`), ["solve" as GalleryId, ...skillsFor(n)]);
}
// For kids aged 10 and up, every other day the Challenge room takes the place of one skill room.
export function withChallenge(date: string, order: GalleryId[]) {
  if (dayNumber(date) % 2) return order;
  const k = order.findLastIndex((g) => g !== "solve");
  return order.map((g, i) => (i === k ? "challenge" : g));
}
export const GALLERY_STRAND: Record<GalleryId, Strand> = { solve: "solve", warm: "estimate", core: "number", logic: "logic", space: "space", memory: "memory", attention: "attention", world: "world", ai: "ai", money: "money", data: "data", fair: "fair", build: "build", fake: "fake", challenge: "challenge" };

export function roomInfo(day: Day, g: GalleryId): { name: string; img: string; line: string } {
  const info = GAME[day.picks[g]];
  if (info?.isNew) return { name: info.name, img: info.img, line: info.line };
  if (g === "warm") return { name: day.warm.title, img: day.warm.kind === "jar" ? "jar" : "seedling", line: "Estimate it" };
  if (g === "core") {
    const c = day.core;
    return c.kind === "shares" ? { name: "Fair shares", img: c.food === "pizza" ? "pizza" : "cookie", line: "Share it fairly" }
      : { name: "Level the scale", img: "balance-scale", line: "Balance it" };
  }
  if (g === "logic") return day.logic.kind === "rules" ? { name: "The rule machine", img: "gear", line: "Crack the rule" } : { name: "Who has which pet?", img: "dog", line: "Use the clues" };
  if (g === "space") return { name: "Pack the crate", img: "basket", line: "No gaps allowed" };
  if (g === "memory") return { name: "Remember the path", img: "brain", line: "Watch, then repeat" };
  if (g === "attention") return { name: "Find them all", img: "magnifier", line: "Don't miss one" };
  if (g === "world") return { name: day.world.title, img: day.world.object, line: day.world.doorLine };
  return day.ai.kind === "plan" ? { name: "Who should do it?", img: "robot", line: "Me, AI or a grown-up?" } : { name: "Ask it well", img: "speech-balloon", line: "Get AI to draw it" };
}

export type Day = {
  date: string; floor: number; floorName: string; order: GalleryId[]; picks: Record<GalleryId, string>;
  solve: Coach; warm: WarmPuzzle; core: CorePuzzle; logic: LogicPuzzle; space: CratePuzzle; memory: MemoryPuzzle; attention: AttentionPuzzle; world: WorldPuzzle; ai: AiPuzzle;
  money: Coach; data: Coach; fair: Coach; build: Coach; fake: Coach; challenge: Coach;
  souvenir: (typeof SOUVENIRS)[number]; dinner: string;
};

// Problem solving games are all newer games, so their real clues come from makeGame (see sol.ts).
const SOLVE_COACH: Coach = { brief: "A real-world problem with more than one step.", hints: ["What do you need to find out first?", "Write down what you know.", "Check your answer against every part of the problem."], followup: "What did you work out first?", forbid: [] };
// The real-world rooms are all newer games too; makeGame builds their real clues.
const ROOM_COACH = (brief: string): Coach => ({ brief, hints: ["Read the problem again slowly.", "What do you know for sure?", "Check your answer makes sense in real life."], followup: "How would you do this at home?", forbid: [] });

export function dayNumber(date: string) {
  return Math.floor(Date.parse(date + "T12:00:00Z") / 86400000);
}

// force picks the game for a room (free play, and Sol rebuilding the exact puzzle a child sees).
// challenge: the child is old enough for the Challenge room in their daily visit (10 and up).
export function buildDay(date: string, levels: Levels, force: Partial<Record<GalleryId, string>> = {}, challenge = false): Day {
  const n = dayNumber(date);
  const picks = Object.fromEntries(ROOMS.map((g) => [g, force[g] ?? gameFor(g, n)])) as Record<GalleryId, string>;
  const c = core(date, levels.number, picks.core);
  const dinner = c.kind === "shares"
    ? `If ${c.friends} of us share ${c.items} ${c.food}s cut into ${c.slices}, what do we do with the extra slices?`
    : `How many different ways can you make ${c.target} using only ${c.weights.join("s, ")}s?`;
  return {
    date, floor: (n % 9) + 1, floorName: FLOORS[n % FLOORS.length], order: challenge ? withChallenge(date, lineUp(date)) : lineUp(date), picks,
    solve: SOLVE_COACH, warm: warm(date, levels.estimate, picks.warm), core: c, logic: logic(date, levels.logic, picks.logic), space: crate(date, levels.space),
    memory: memory(date, levels.memory), attention: attention(date, levels.attention), world: world(date, levels.world, picks.world), ai: ai(date, levels.ai, picks.ai),
    money: ROOM_COACH("A real choice about money."), data: ROOM_COACH("Reading or making a chart."), fair: ROOM_COACH("Is a game or a share-out fair?"),
    build: ROOM_COACH("Test a build, change one thing, test again."), fake: ROOM_COACH("Is this message or picture real?"), challenge: ROOM_COACH("A contest-style puzzle: try, check, try again."),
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
