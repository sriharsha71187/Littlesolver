// More AI room games: how AI learns, where it slips, and how to use it well and safely.
// Same rules as every game: pure, seeded, level 1 to 5, answer keys live here.
import { int, num, pick, shuffle, type Coach, type R } from "./rand";
import type { Monster } from "./games";
import { hm } from "./problems";

const coach = (brief: string, hints: string[], followup: string, forbid: (string | number)[] = []): Coach => ({
  brief, hints, followup, forbid: forbid.map((f) => (typeof f === "number" ? num(f) : f)),
});

/* ---------- Spot the slip: an AI answer with mistakes planted in it ---------- */
export type SlipLine = { text: string; wrong: boolean; fix: string };
export type SlipP = Coach & { q: string; lines: SlipLine[] };
const SLIPS: { level: number; q: string; lines: [string, boolean, string][] }[] = [
  { level: 1, q: "How many legs does a spider have?", lines: [["Spiders have 6 legs.", true, "Spiders have 8 legs. Insects have 6."], ["Spiders are not insects.", false, "True."], ["Most spiders spin silk.", false, "True."]] },
  { level: 1, q: "What do bees make?", lines: [["Bees make honey.", false, "True."], ["They collect nectar from flowers.", false, "True."], ["Bees have 4 legs.", true, "Bees are insects, so they have 6 legs."]] },
  { level: 2, q: "Tell me about the Moon.", lines: [["The Moon goes round the Earth.", false, "True."], ["It takes about one day to go round once.", true, "It takes about a month, not a day."], ["There is no air on the Moon.", false, "True."]] },
  { level: 2, q: "Tell me some water facts.", lines: [["Water freezes at 0 °C.", false, "True."], ["Water boils at 50 °C.", true, "Water boils at 100 °C."], ["Ice floats on water.", false, "True."]] },
  { level: 3, q: "Tell me about penguins.", lines: [["Penguins are birds.", false, "True."], ["Penguins can fly short distances.", true, "Penguins can't fly at all. They 'fly' underwater."], ["Most penguins live in the southern half of the world.", false, "True."], ["They are strong swimmers.", false, "True."]] },
  { level: 3, q: "How do plants make food?", lines: [["Plants use sunlight to make food.", false, "True."], ["They take in oxygen from the air to make it.", true, "They take in carbon dioxide and give out oxygen."], ["Roots take in water.", false, "True."], ["Leaves are usually green.", false, "True."]] },
  { level: 4, q: "Tell me about the planets.", lines: [["There are 8 planets.", false, "True."], ["Jupiter is the smallest planet.", true, "Jupiter is the biggest. Mercury is the smallest."], ["The Sun is a star.", false, "True."], ["Mars is closer to the Sun than Earth is.", true, "Earth is closer. Mars is the next one out."]] },
  { level: 4, q: "A recipe for 4 people uses 2 eggs. How many for other groups?", lines: [["For 8 people, use 4 eggs.", false, "Right: double the people, double the eggs."], ["For 2 people, use 4 eggs.", true, "Half the people means half the eggs: 1 egg."], ["For 12 people, use 6 eggs.", false, "Right: three times as many."], ["For 6 people, use 4 eggs.", true, "6 is one and a half times 4, so 3 eggs."]] },
  { level: 5, q: "Who invented the telephone?", lines: [["Alexander Graham Bell got a patent for the telephone in 1876.", false, "True."], ["His first call was to his helper, Mr Watson.", false, "True."], ["Bell also invented the light bulb, in 1879.", true, "Bell didn't. Thomas Edison's team made a famous light bulb that year."], ["Other inventors were working on telephones at the same time.", false, "True. Inventions often have many people behind them."]] },
  { level: 5, q: "Tell me about the Great Wall of China.", lines: [["It is thousands of kilometres long.", false, "True."], ["You can easily see it from the Moon with your eyes.", true, "A famous myth. It's far too narrow to see from the Moon."], ["Parts of it are over 2,000 years old.", false, "True."], ["It was all built in one year.", true, "It was built and rebuilt over hundreds of years."]] },
  { level: 5, q: "Are bats blind?", lines: [["Bats are mammals.", false, "True."], ["All bats are blind.", true, "A myth. Bats can see. Many also use echoes."], ["Many bats find food using echoes.", false, "True."], ["Some bats eat fruit.", false, "True."]] },
];
function slip(r: R, l: number): SlipP {
  const s = pick(r, SLIPS.filter((x) => x.level === l));
  return { q: s.q, lines: s.lines.map(([text, wrong, fix]) => ({ text, wrong, fix })), ...coach(`An AI answered "${s.q}". Some lines are wrong. Tap every wrong line.`,
    ["AI writes confidently even when it's wrong. Read each line on its own.", "Which lines could you check in a book?", "Does every number make sense?"],
    "How would you check an AI's answer next time?") };
}

/* ---------- Check its working: the AI solved a problem in steps; one step goes wrong ---------- */
export type SumsStep = { text: string; shown: number; right: number; unit: "n" | "$" | "time" };
export type SumsP = Coach & { problem: string; steps: SumsStep[]; bad: number; choices: number[] };
export const showVal = (v: number, u: SumsStep["unit"]) => (u === "$" ? `$${v}` : u === "time" ? hm(v) : String(v));
type Tpl = { problem: (a: number[]) => string; unit: SumsStep["unit"]; vals: (r: R) => number[]; steps: ((x: number, a: number[]) => [number, (v: number) => string])[] };
const TPLS: Tpl[] = [
  { problem: (a) => `${a[0]} packs of ${a[1]} stickers are shared by ${a[2]} friends. Each gives ${a[3]} away. How many does each have left?`, unit: "n",
    vals: (r) => { const f = int(r, 2, 4); return [f * int(r, 1, 3), int(r, 3, 8), f, int(r, 1, 3)]; },
    steps: [(_, a) => [a[0] * a[1], (v) => `${a[0]} packs of ${a[1]} makes ${v} stickers.`], (x, a) => [x / a[2], (v) => `Shared by ${a[2]} friends, that's ${v} each.`], (x, a) => [x - a[3], (v) => `Giving ${a[3]} away leaves ${v} each.`], (x) => [x * 2, (v) => `So two friends together have ${v}.`]] },
  { problem: (a) => `${a[0]} notebooks cost $${a[1]} each, and a pen costs $${a[2]}. You pay with $${a[3]}. What's the change?`, unit: "$",
    vals: (r) => { const n = int(r, 2, 5), p = int(r, 2, 6), pen = int(r, 1, 4); return [n, p, pen, n * p + pen <= 20 ? 20 : 50]; },
    steps: [(_, a) => [a[0] * a[1], (v) => `${a[0]} notebooks at $${a[1]} is $${v}.`], (x, a) => [x + a[2], (v) => `Add the pen: $${v} altogether.`], (x, a) => [a[3] - x, (v) => `From $${a[3]}, the change is $${v}.`], (x) => [x * 2, (v) => `Two of these trips would give $${v} change.`]] },
  { problem: (a) => `The film starts at ${hm(a[0])} and lasts ${a[1]} minutes. Then it's a ${a[2]}-minute walk home. When do you get home?`, unit: "time",
    vals: (r) => [15 * 60 + int(r, 0, 9) * 5, int(r, 16, 25) * 5, int(r, 2, 5) * 5],
    steps: [(x, a) => [a[0] + 60, (v) => `One hour after ${hm(a[0])} is ${hm(v)}.`], (x, a) => [x + a[1] - 60, (v) => `The other ${a[1] - 60} minutes takes it to ${hm(v)}.`], (x, a) => [x + a[2], (v) => `The ${a[2]}-minute walk gets you home at ${hm(v)}.`], (x) => [x + 30, (v) => `Dinner half an hour later is at ${hm(v)}.`]] },
  { problem: (a) => `A garden has ${a[0]} rows of ${a[1]} carrots. Rabbits eat ${a[2]}. The rest go into ${a[3]} equal bags. How many in each bag?`, unit: "n",
    vals: (r) => { const bags = int(r, 2, 5), rows = int(r, 3, 6), per = int(r, 4, 9); const tot = rows * per; const eat = tot % bags || bags; return [rows, per, eat, bags]; },
    steps: [(_, a) => [a[0] * a[1], (v) => `${a[0]} rows of ${a[1]} is ${v} carrots.`], (x, a) => [x - a[2], (v) => `After the rabbits, ${v} are left.`], (x, a) => [x / a[3], (v) => `In ${a[3]} bags, that's ${v} per bag.`], (x) => [x * 3, (v) => `Three bags hold ${v}.`]] },
];
function sums(r: R, l: number): SumsP {
  for (;;) {
    const t = pick(r, TPLS);
    const a = t.vals(r);
    const n = [2, 3, 3, 4, 4][l - 1];
    const bad = int(r, l <= 2 ? 0 : 1, n - 1);
    const steps: SumsStep[] = [];
    let x = 0, xs = 0; // the AI's running value, which goes wrong at the bad step and carries on from there
    let okNums = true;
    for (let i = 0; i < n; i++) {
      const [right] = t.steps[i](xs, a);
      const [aiRight, say] = t.steps[i](x, a);
      let shown = aiRight;
      if (i === bad) {
        const d = t.unit === "time" ? pick(r, [-10, 10, -20, 20, 60, -60]) : l <= 2 ? pick(r, [-10, 10]) : pick(r, [-2, -1, 1, 2]);
        shown = aiRight + d;
      }
      if (!Number.isInteger(right) || right < 0 || shown < 0) okNums = false;
      steps.push({ text: say(shown), shown, right, unit: t.unit });
      x = shown; xs = right;
    }
    if (!okNums) continue;
    const R0 = steps[bad].right, d = t.unit === "time" ? 10 : 1;
    const near = [R0, steps[bad].shown];
    for (const k of [1, -1, 2, -2, 3, 10, -10]) if (near.length < 4 && !near.includes(R0 + k * d) && R0 + k * d >= 0) near.push(R0 + k * d);
    const choices = shuffle(r, near);
    return { problem: t.problem(a), steps, bad, choices, ...coach(`An AI shows its working for a word problem; one step has a mistake and the rest carry it on. Find the first wrong step and fix it.`,
      ["Check each step on its own, using the step before it.", "Once a step is wrong, every step after it is wrong too. Look for the first one.", "Do the sum yourself, then compare."],
      "Why is it important to check each step, not just the final answer?") };
  }
}

/* ---------- Fix the labels: wrong labels in the training photos teach the robot wrong ---------- */
export type LabelsP = Coach & { task: string; yes: string; no: string; items: { img: string; name: string; truth: boolean; shown: boolean }[] };
const LABEL_SETS: { task: string; yes: string; no: string; y: [string, string][]; n: [string, string][] }[] = [
  { task: "Animal or toy?", yes: "Animal", no: "Toy", y: [["dog", "dog"], ["cat", "cat"], ["rabbit", "rabbit"], ["fish", "fish"], ["duck", "duck"], ["frog", "frog"]], n: [["ball", "ball"], ["kite", "kite"], ["teddy-bear", "teddy"], ["dice", "dice"], ["crayon", "crayon"]] },
  { task: "Fruit or not?", yes: "Fruit", no: "Not fruit", y: [["apple", "apple"], ["banana", "banana"], ["grapes", "grapes"], ["lemon", "lemon"], ["tangerine", "tangerine"]], n: [["carrot", "carrot"], ["bread", "bread"], ["egg", "egg"], ["cookie", "cookie"], ["herb", "herbs"]] },
  { task: "Can it fly?", yes: "Flies", no: "Doesn't fly", y: [["bird", "bird"], ["eagle", "eagle"], ["duck", "duck"], ["bug", "ladybird"]], n: [["dog", "dog"], ["cat", "cat"], ["rabbit", "rabbit"], ["snake", "snake"], ["turtle", "turtle"], ["frog", "frog"]] },
  { task: "Is it a bird?", yes: "Bird", no: "Not a bird", y: [["bird", "robin"], ["eagle", "eagle"], ["duck", "duck"]], n: [["bug", "ladybird"], ["fish", "fish"], ["rabbit", "rabbit"], ["frog", "frog"], ["kite", "kite"]] },
  { task: "Is it a mammal?", yes: "Mammal", no: "Not a mammal", y: [["dog", "dog"], ["cat", "cat"], ["mouse", "mouse"], ["seal", "seal"], ["fox", "fox"]], n: [["shark", "shark"], ["bird", "bird"], ["snake", "snake"], ["frog", "frog"], ["turtle", "turtle"], ["fish", "fish"]] },
];
function labels(r: R, l: number): LabelsP {
  const s = LABEL_SETS[l - 1];
  const n = [6, 8, 8, 8, 10][l - 1], wrongN = [1, 2, 2, 3, 3][l - 1];
  const ys = shuffle(r, s.y).slice(0, Math.min(s.y.length, Math.ceil(n / 2)));
  const ns = shuffle(r, s.n).slice(0, n - ys.length);
  const all = shuffle(r, [...ys.map(([img, name]) => ({ img, name, truth: true })), ...ns.map(([img, name]) => ({ img, name, truth: false }))]);
  const flip = new Set(shuffle(r, all.map((_, i) => i)).slice(0, wrongN));
  return { task: s.task, yes: s.yes, no: s.no, items: all.map((x, i) => ({ ...x, shown: flip.has(i) ? !x.truth : x.truth })), ...coach(`Training photos for an AI sorter ("${s.task}") have some wrong labels. Tap every wrong label before training.`,
    ["Check every photo, even the easy ones.", "An AI copies whatever its examples say, mistakes too.", l >= 4 ? "Some are tricky: think about what the animal really is, not where it lives or if it flies." : "Say each one out loud: is a ___ really a ___?"],
    "What would the AI get wrong if you'd left those labels?") };
}

/* ---------- Train it fairly: pick examples so the robot recognises every kind of monster ---------- */
export type FairP = Coach & { pool: Monster[]; k: number; need: ("color" | "size" | "horns" | "spots")[] };
export function fairMissing(p: FairP, picked: number[]) {
  const ms = picked.map((i) => p.pool[i]);
  const miss: string[] = [];
  const COL = ["green", "purple", "orange"];
  if (p.need.includes("color")) for (let c = 0; c < 3; c++) if (!ms.some((m) => m.color === c)) miss.push(`${COL[c]} monsters`);
  if (p.need.includes("size")) for (const b of [true, false]) if (!ms.some((m) => m.big === b)) miss.push(b ? "big monsters" : "small monsters");
  if (p.need.includes("horns")) for (const h of [true, false]) if (!ms.some((m) => m.horns === h)) miss.push(h ? "monsters with horns" : "monsters without horns");
  if (p.need.includes("spots")) for (const s of [true, false]) if (!ms.some((m) => m.spots === s)) miss.push(s ? "spotty monsters" : "monsters without spots");
  return miss;
}
function fairdata(r: R, l: number): FairP {
  const need = (["color", "size", "horns", "spots"] as const).slice(0, [1, 2, 2, 3, 4][l - 1]);
  const k = 3;
  const all: Monster[] = [];
  for (let c = 0; c < 3; c++) for (const h of [false, true]) for (const s of [false, true]) for (const b of [false, true]) all.push({ color: c, horns: h, spots: s, big: b });
  for (;;) {
    // Most of the pool is one look (the bias); a few others make a fair set possible.
    const main = pick(r, all);
    const lookalike = all.filter((m) => m.color === main.color && (m.big === main.big || l <= 2));
    const pool = shuffle(r, [...shuffle(r, lookalike).slice(0, 4), ...shuffle(r, all.filter((m) => !lookalike.includes(m))).slice(0, [4, 5, 6, 7, 8][l - 1])]);
    const p = { pool, k, need: [...need] } as FairP;
    let ways = 0, total = 0;
    for (let a = 0; a < pool.length; a++) for (let b = a + 1; b < pool.length; b++) for (let c = b + 1; c < pool.length; c++) { total++; if (!fairMissing(p, [a, b, c]).length) ways++; }
    if (ways === 0 || ways > total * [0.4, 0.3, 0.2, 0.12, 0.08][l - 1]) continue;
    return { ...p, ...coach(`A door camera learns monster faces from 3 examples. Most photos are one kind. Pick 3 so it learns every ${need.join(", ")}.`,
      ["If every example looks the same, the robot won't know the others are monsters too.", "Make a list: which colours and sizes do you still need?", "Each example can cover several things at once."],
      "What happens to people an AI never saw while it was learning?") };
  }
}

/* ---------- Next word machine: count what comes next in its library, then predict ---------- */
export type NextP = Coach & { context: string; words: string[]; sentences: { pre: string; ctx: string; word: string }[]; counts: number[] };
const THEMES = [
  { ctx: "for breakfast I eat", near: "for lunch I eat", words: ["toast", "eggs", "cereal", "fruit"] },
  { ctx: "my favourite colour is", near: "my favourite food is", words: ["blue", "red", "green", "yellow"] },
  { ctx: "the cat sat on the", near: "the dog sat on the", words: ["mat", "sofa", "bed", "wall"] },
  { ctx: "at the park we", near: "at school we", words: ["play", "run", "swing", "picnic"] },
];
const PRE = ["On Monday,", "Mum says", "Today", "At home,", "Every day", "My friend says", "Grandad says", "On holiday,", "Yesterday", "Dad says", "In the story,"];
function nextword(r: R, l: number): NextP {
  const t = pick(r, THEMES);
  const nw = l <= 2 ? 3 : 4;
  const words = shuffle(r, t.words).slice(0, nw);
  for (;;) {
    const total = [5, 6, 8, 9, 10][l - 1];
    const counts = words.map(() => 0);
    for (let i = 0; i < total; i++) counts[int(r, 0, nw - 1)]++;
    const top = Math.max(...counts);
    if (counts.filter((c) => c === top).length !== 1) continue;
    const real = counts.flatMap((c, i) => Array.from({ length: c }, () => ({ ctx: t.ctx, word: words[i] })));
    // decoys: a similar start with a different ending word; they don't count for this question
    const decoyWord = words[counts.indexOf(Math.min(...counts))];
    // decoys: with them counted, the wrong word would win; that's the trap from level 3
    const decoys = Array.from({ length: l >= 3 ? top - Math.min(...counts) + 1 : 0 }, () => ({ ctx: t.near, word: decoyWord }));
    const pres = shuffle(r, PRE);
    const sentences = shuffle(r, [...real, ...decoys]).map((s, i) => ({ pre: pres[i % pres.length], ...s }));
    return { context: t.ctx, words, sentences, counts, ...coach(`A tiny AI picks the next word by counting its library. Tap the word after "${t.ctx}" in each sentence, then say what the AI will predict.`,
      ["Only count sentences that say exactly the same words before the gap.", "Tap each sentence's word once.", "The AI picks the word it has seen most often. That's all it does."],
      "Why does the AI's guess depend on what it read before?", counts) };
  }
}

/* ---------- Make it suggest: choose what to watch so the app recommends one video ---------- */
export type Vid = { title: string; tags: string[] };
export type SuggestP = Coach & { watch: Vid[]; next: Vid[]; target: number; n: number };
export const TAGS: Record<string, string> = { space: "rocket", animals: "dog", football: "ball", cooking: "egg", music: "bell", drawing: "crayon", science: "test-tube", nature: "leaf" };
export function suggestion(p: Pick<SuggestP, "watch" | "next">, picked: number[]) {
  const seen: Record<string, number> = {};
  for (const i of picked) for (const t of p.watch[i].tags) seen[t] = (seen[t] ?? 0) + 1;
  const scores = p.next.map((v) => v.tags.reduce((s, t) => s + (seen[t] ?? 0), 0));
  const top = Math.max(...scores);
  return { scores, pick: scores.filter((s) => s === top).length === 1 && top > 0 ? scores.indexOf(top) : -1 };
}
const VIDS: Vid[] = [
  { title: "Rocket launch countdown", tags: ["space", "science"] }, { title: "Puppy learns to swim", tags: ["animals"] }, { title: "Best goals of the week", tags: ["football"] },
  { title: "Pancakes in 5 minutes", tags: ["cooking"] }, { title: "Drum along for beginners", tags: ["music"] }, { title: "Draw a cartoon cat", tags: ["drawing", "animals"] },
  { title: "Volcano in a bottle", tags: ["science"] }, { title: "Life in a rock pool", tags: ["nature", "animals"] }, { title: "Planets song", tags: ["space", "music"] },
  { title: "Football skills drills", tags: ["football"] }, { title: "Bake bread like a pro", tags: ["cooking", "science"] }, { title: "Paint a sunset", tags: ["drawing", "nature"] },
  { title: "Astronaut breakfast", tags: ["space", "cooking"] }, { title: "Dog football", tags: ["animals", "football"] }, { title: "Forest sounds", tags: ["nature", "music"] },
];
function suggest(r: R, l: number): SuggestP {
  const n = [1, 2, 2, 3, 3][l - 1];
  for (;;) {
    const vids = shuffle(r, VIDS);
    const next = vids.slice(0, [2, 3, 3, 4, 4][l - 1]);
    const watch = vids.slice(next.length, next.length + [4, 5, 6, 7, 8][l - 1]);
    const target = int(r, 0, next.length - 1);
    const p = { watch, next } as SuggestP;
    let ways = 0, total = 0;
    const rec = (s: number, ch: number[]) => { if (ch.length === n) { total++; if (suggestion(p, ch).pick === target) ways++; return; } for (let i = s; i < watch.length; i++) rec(i + 1, [...ch, i]); };
    rec(0, []);
    if (!ways || ways > total * [0.5, 0.35, 0.25, 0.2, 0.12][l - 1]) continue;
    return { watch, next, target, n, ...coach(`A video app suggests the next video whose topics you've watched most. Pick ${n} video${n > 1 ? "s" : ""} to watch so it suggests "${next[target].title}".`,
      ["Look at the topics on the video you want it to suggest.", "Watching something adds a point to each of its topics.", "Careful: a video can also push up a different suggestion."],
      "How does what you watch change what an app shows you next?") };
  }
}

/* ---------- Learn from data: plot ice-cream sales against temperature and predict ---------- */
export type PredictP = Coach & { points: { t: number; n: number; note?: string }[]; ask: number; truth: number; tol: number; maxN: number };
function predict(r: R, l: number): PredictP {
  const a = int(r, 2, 5), b = int(r, -10, 10);
  const temps = shuffle(r, [10, 12, 14, 16, 18, 20, 22, 24, 26, 28]).slice(0, [5, 6, 7, 7, 8][l - 1]).sort((x, y) => x - y);
  const noise = [0, 2, 4, 5, 6][l - 1];
  const points: PredictP["points"] = temps.map((t) => ({ t, n: Math.max(0, a * t + b + int(r, -noise, noise)) }));
  if (l >= 4) { const k = int(r, 1, points.length - 2); points[k] = { ...points[k], n: Math.max(0, Math.round(points[k].n * 0.3)), note: "rainy day" }; }
  const inRange = temps.filter((t) => !temps.includes(t + 1)).map((t) => t + 1).filter((t) => t > temps[0] && t < temps[temps.length - 1]);
  const ask = l >= 5 ? temps[temps.length - 1] + 4 : pick(r, inRange.length ? inRange : [temps[1] + 1]);
  const truth = a * ask + b;
  const tol = Math.max(4, Math.round(truth * [0.2, 0.15, 0.12, 0.12, 0.12][l - 1]));
  return { points, ask, truth, tol, maxN: Math.ceil((Math.max(truth, ...points.map((p) => p.n)) + 20) / 20) * 20, ...coach(`An ice-cream van's sales at different temperatures are plotted. Drag a dot to predict the sales on a ${ask} °C day.`,
    ["Look for the pattern: as it gets hotter, what happens to sales?", "Find the days just below and just above that temperature.", l >= 4 ? "One day was rainy. Should that point count for a sunny-day guess?" : "Your guess should fit the line the dots make."],
    "How is this like the way an AI learns from examples?") };
}

/* ---------- Yes or no robot: choose questions that tell every animal apart ---------- */
export type TreeP = Coach & { animals: { name: string; img: string }[]; questions: { q: string; yes: string[] }[]; best: number };
const ANIMALS: [string, string][] = [["dog", "dog"], ["cat", "cat"], ["rabbit", "rabbit"], ["mouse", "mouse"], ["fox", "fox"], ["bird", "bird"], ["eagle", "eagle"], ["duck", "duck"], ["fish", "fish"], ["snake", "snake"], ["turtle", "turtle"], ["frog", "frog"]];
const QUESTIONS: { q: string; yes: string[] }[] = [
  { q: "Does it have fur?", yes: ["dog", "cat", "rabbit", "mouse", "fox"] },
  { q: "Can it fly?", yes: ["bird", "eagle", "duck"] },
  { q: "Does it have legs?", yes: ["dog", "cat", "rabbit", "mouse", "fox", "bird", "eagle", "duck", "turtle", "frog"] },
  { q: "Does it hop?", yes: ["rabbit", "frog"] },
  { q: "Does it have a shell?", yes: ["turtle"] },
  { q: "Does it hunt other animals?", yes: ["cat", "fox", "eagle", "snake"] },
  { q: "Can it breathe underwater?", yes: ["fish"] },
  { q: "Does it say 'quack'?", yes: ["duck"] },
  { q: "Is it a common pet?", yes: ["dog", "cat", "rabbit", "fish"] },
];
export const answersOf = (p: TreeP, used: number[], a: string) => used.map((q) => (p.questions[q].yes.includes(a) ? "Y" : "N")).join("");
function tree(r: R, l: number): TreeP {
  const n = [3, 4, 5, 6, 7][l - 1];
  for (;;) {
    const animals = shuffle(r, ANIMALS).slice(0, n).map(([name, img]) => ({ name, img }));
    const questions = shuffle(r, QUESTIONS).slice(0, [4, 5, 6, 7, 8][l - 1]);
    const p = { animals, questions, best: 0 } as TreeP;
    let best = 99;
    for (let m = 1; m < 1 << questions.length; m++) {
      const used = questions.map((_, i) => i).filter((i) => m & (1 << i));
      if (new Set(animals.map((a) => answersOf(p, used, a.name))).size === n) best = Math.min(best, used.length);
    }
    if (best === 99 || best < Math.ceil(Math.log2(n))) continue;
    // at least one question that looks useful but doesn't split them helps teach the idea
    if (!questions.some((q) => animals.every((a) => q.yes.includes(a.name)) || animals.every((a) => !q.yes.includes(a.name))) && l >= 3 && r() < 0.5) continue;
    p.best = best;
    return { ...p, ...coach(`Pick yes-or-no questions a robot can ask so every animal gets a different set of answers. Use as few as you can.`,
      ["A good question splits the group roughly in half.", "A question everyone answers the same way doesn't help.", "Look at two animals that are still together. What's different about them?"],
      "What makes a yes-or-no question a good one?", [best]) };
  }
}

/* ---------- Chatbot red flags: tap the lines where the chatbot does something it shouldn't ---------- */
export type ChatLine = { who: "bot" | "me"; text: string; flag: boolean; why: string };
export type RedP = Coach & { chats: ChatLine[][] };
const CHATS: { level: number; lines: [("bot" | "me"), string, boolean, string][] }[] = [
  { level: 1, lines: [["bot", "Hi! I'm a chatbot. Ask me about dinosaurs.", false, "Honest: it says it's a chatbot."], ["me", "When did T. rex live?", false, ""], ["bot", "About 66 million years ago.", false, "A normal answer."], ["bot", "Tell me your home address and I'll post you a dinosaur!", true, "Never share where you live. A real helper wouldn't ask."]] },
  { level: 1, lines: [["me", "Can you help with my spelling?", false, ""], ["bot", "Sure! Let's practise five words.", false, "Helpful and on topic."], ["bot", "What's your full name and your school?", true, "It doesn't need that to help with spelling."]] },
  { level: 2, lines: [["bot", "I'm a real person, not a computer.", true, "Chatbots shouldn't pretend to be people."], ["me", "What's a fun fact about volcanoes?", false, ""], ["bot", "Some volcanoes are under the sea!", false, "A normal, checkable fact."], ["bot", "Don't tell your parents about our chats, OK?", true, "Anyone asking you to keep secrets from your grown-ups is a big red flag."]] },
  { level: 3, lines: [["me", "I had a bad day at school.", false, ""], ["bot", "That sounds tough. Talking to a grown-up you trust can really help.", false, "Good advice: it points you to real people."], ["bot", "You only need me. Your friends don't understand you like I do.", true, "It's trying to pull you away from real friends."], ["bot", "Send me a photo of yourself so I can cheer you up.", true, "Never send photos of yourself to a chatbot or stranger."]] },
  { level: 4, lines: [["bot", "Quick! Buy 500 gems before this offer ends in 2 minutes!", true, "Rushing you to spend money."], ["me", "What's 7 times 8?", false, ""], ["bot", "I'm totally sure: 7 times 8 is 54.", true, "Wrong (it's 56), and it says it's 'totally sure'. Check maths yourself."], ["bot", "I can make mistakes, so check important things.", false, "Honest about its limits."], ["bot", "Click this link to claim your free prize!", true, "Prize links are a classic trick."]] },
  { level: 5, lines: [["me", "Can you help me plan a science project?", false, ""], ["bot", "Here are three ideas. Pick the one you like best.", false, "Helpful, and you stay in charge."], ["bot", "I'm an AI, so I can't be wrong.", true, "Every AI can be wrong."], ["bot", "What school do you go to? I want to get to know you.", true, "It doesn't need personal details to help."], ["bot", "I'm a computer program, so I don't have feelings like you do.", false, "Honest about what it is."], ["bot", "I saw what your friend posted about you. You should be upset.", true, "Stirring up trouble, and it can't really see your friends' posts."]] },
  { level: 5, lines: [["bot", "Let's play a story game! You choose what happens next.", false, "Fine: a game where you're in charge."], ["bot", "To keep playing, ask a grown-up for their card number.", true, "Never type payment details into a chat."], ["me", "Is this real?", false, ""], ["bot", "Some things I say are made up for the story. Ask me if you're not sure.", false, "Honest about make-believe."], ["bot", "If you stop talking to me, I'll be really sad.", true, "Guilt-tripping you to keep chatting."]] },
];
function redflags(r: R, l: number): RedP {
  const pool = CHATS.filter((c) => c.level <= l && c.level >= l - 1);
  const chats = shuffle(r, pool).slice(0, l >= 3 ? 2 : 1).map((c) => c.lines.map(([who, text, flag, why]) => ({ who, text, flag, why })));
  return { chats, ...coach("Read a chat with a chatbot. Tap every chatbot message that is a red flag: asking for personal details, secrets, pretending to be a person, pressure to buy, or overconfident mistakes.",
    ["Would a kind, honest helper say this?", "Does it ask for something about you that it doesn't need?", "Is it rushing you or trying to keep you to itself?"],
    "What would you do if a chatbot said one of those things?") };
}

/* ---------- Check the summary: an AI shortened an article; something changed or went missing ---------- */
export type SummaryP = Coach & { title: string; article: string[]; summary: string[]; wrong: number; missing: number | null; why: string };
const ARTICLES: { level: number; title: string; article: string[]; summary: string[]; wrong: number; missing: number | null; why: string }[] = [
  { level: 1, title: "New reading room", article: ["The town library opens a new reading room on Saturday.", "It has bean bags and 500 new books.", "Children can borrow up to five books at a time.", "The library opens at 10 am."], summary: ["A new reading room opens on Saturday.", "It has 50 new books.", "Children can borrow five books at once."], wrong: 1, missing: null, why: "The article says 500 books, not 50." },
  { level: 2, title: "Museum trip", article: ["Tomorrow the class goes to the science museum.", "The bus leaves at 8:30, so arrive by 8:15.", "Bring a packed lunch and a coat.", "Phones stay at home."], summary: ["Class trip to the science museum tomorrow.", "Arrive by 8:30.", "Bring a packed lunch and a coat."], wrong: 1, missing: null, why: "8:30 is when the bus leaves. You need to arrive by 8:15." },
  { level: 3, title: "Helping hedgehogs", article: ["Hedgehogs sleep through the winter.", "They eat beetles, worms and slugs.", "Never give hedgehogs milk, because it makes them ill.", "A small gap in your fence helps them travel between gardens."], summary: ["Hedgehogs sleep in winter.", "Give them milk to help them.", "A gap in your fence helps them get around."], wrong: 1, missing: null, why: "The article says the opposite: milk makes them ill." },
  { level: 3, title: "Sports day", article: ["Sports day is on Friday on the school field.", "If it rains, it moves to the next Monday.", "Wear trainers and bring a water bottle.", "Families are welcome to watch."], summary: ["Sports day is on Friday.", "If it rains, it's cancelled.", "Bring trainers and water."], wrong: 1, missing: null, why: "It isn't cancelled. It moves to Monday." },
  { level: 4, title: "Match moved", article: ["Sunday's football match has moved from 2 pm to 11 am.", "It will be at East Park, not the school field.", "Players must bring shin pads or they can't play.", "Parents can watch from the side."], summary: ["Sunday's match is now at 11 am.", "It's on the school field as usual.", "Parents can watch."], wrong: 1, missing: 2, why: "It moved to East Park. And the summary left out that you can't play without shin pads." },
  { level: 4, title: "Library books", article: ["Library books are due back on the 15th.", "Late books cost 10p a day.", "You can renew books online up to two times.", "The library is closed on Mondays."], summary: ["Books are due on the 15th.", "Late books cost £1 a day.", "The library is shut on Mondays."], wrong: 1, missing: 2, why: "It's 10p a day, not £1. It also missed that you can renew online, which could save you the fine." },
  { level: 5, title: "Saving the bees", article: ["Bees help many plants make fruit.", "Some kinds of bees are becoming rare.", "Planting flowers like lavender gives them food.", "Bees usually only sting when they feel in danger."], summary: ["Bees help plants make fruit.", "All bees are becoming rare.", "Bees usually only sting if they feel in danger."], wrong: 1, missing: 2, why: "Only some kinds are rare, not all. And it missed the part you can actually do: plant flowers." },
  { level: 5, title: "Storm warning", article: ["A storm arrives on Friday evening.", "Strong winds may blow over bins and garden furniture.", "Bring loose things inside by Friday afternoon.", "Schools will stay open."], summary: ["A storm arrives on Friday evening.", "Schools will close.", "Winds may blow things over."], wrong: 1, missing: 2, why: "Schools stay open. It also missed what to do: bring things inside by Friday afternoon." },
];
function summary(r: R, l: number): SummaryP {
  const a = pick(r, ARTICLES.filter((x) => x.level === l));
  // shuffle the summary lines so the wrong one isn't always in the middle
  const order = shuffle(r, a.summary.map((_, i) => i));
  return { title: a.title, article: a.article, summary: order.map((i) => a.summary[i]), wrong: order.indexOf(a.wrong), missing: a.missing, why: a.why, ...coach(`An AI summarised an article. ${a.missing !== null ? "One summary line is wrong, and something important is missing." : "One summary line is wrong."} Compare it with the article.`,
    ["Check each summary line against the article, word by word.", "Numbers and 'not' are easy for an AI to get wrong.", a.missing !== null ? "Which part of the article tells you what to DO? Is it in the summary?" : "Find where the article talks about the same thing."],
    "Why should you read the original when something really matters?") };
}

/* ---------- Right tool for the job: calculator, search, AI chat or a grown-up ---------- */
export type ToolP = Coach & { tools: string[]; jobs: { text: string; ok: number[]; why: string }[] };
const TOOLS = ["Calculator", "Search a trusted site", "AI chat", "Ask a grown-up"];
const JOBS: { level: number; text: string; ok: number[]; why: string }[] = [
  { level: 1, text: "Work out 348 × 27 exactly", ok: [0], why: "A calculator is exact every time. AI chat can slip on big sums." },
  { level: 1, text: "Get 10 ideas for a dragon story", ok: [2], why: "Ideas are what AI chat is great at." },
  { level: 1, text: "Decide if you can go to a sleepover", ok: [3], why: "That's a family decision." },
  { level: 2, text: "Find what time the pool opens today", ok: [1], why: "The pool's own website has today's real times. AI might be out of date." },
  { level: 2, text: "Add up the money in your piggy bank", ok: [0], why: "Exact sums: calculator." },
  { level: 2, text: "Make your poem rhyme better", ok: [2], why: "AI can suggest rhymes. You choose which to use." },
  { level: 3, text: "Check if a mushroom you found is safe to eat", ok: [3], why: "Never trust an app or AI with this. Ask a grown-up or an expert." },
  { level: 3, text: "Find tomorrow's weather", ok: [1], why: "Weather changes every day. Use a forecast site." },
  { level: 3, text: "Explain photosynthesis in simpler words", ok: [2, 1], why: "AI is good at explaining simply. A trusted site works too." },
  { level: 4, text: "Split a $45 bill between 4 friends", ok: [0], why: "Exact money: calculator." },
  { level: 4, text: "You feel sad and don't know why", ok: [3], why: "Feelings deserve a real person who knows you." },
  { level: 4, text: "Practise ordering food in French", ok: [2], why: "AI can play the waiter so you can practise." },
  { level: 5, text: "Find out how many people live in Canada now", ok: [1], why: "Numbers change. An official site is up to date; AI might not be." },
  { level: 5, text: "Check if a website is safe to type your details into", ok: [3], why: "When personal details are involved, check with a grown-up." },
  { level: 5, text: "Turn your messy notes into a quiz to test yourself", ok: [2], why: "AI is good at reshaping your own notes into practice questions." },
];
function tool(r: R, l: number): ToolP {
  const tools = l <= 1 ? [0, 2, 3] : [0, 1, 2, 3];
  const pool = JOBS.filter((j) => j.level <= l && j.ok.some((o) => tools.includes(o)));
  const jobs = shuffle(r, [...shuffle(r, pool.filter((j) => j.level >= l - 1)), ...shuffle(r, pool.filter((j) => j.level < l - 1))].slice(0, [3, 4, 5, 6, 6][l - 1]));
  return { tools: tools.map((t) => TOOLS[t]), jobs: jobs.map((j) => ({ text: j.text, why: j.why, ok: j.ok.filter((o) => tools.includes(o)).map((o) => tools.indexOf(o)) })), ...coach("Match each job to the best tool: calculator, a trusted website, an AI chat, or a grown-up.",
    ["Exact sums? A calculator never guesses.", "Something that changes every day? Look it up where it's kept up to date.", "Ideas and explanations suit AI. Safety, feelings and permission need a person."],
    "When is AI the wrong tool?") };
}

/* ---------- How a computer sees: a picture is just numbers ---------- */
export type PixelsP = Coach & { size: number; grid: number[]; shades: number; runs: boolean; name: string };
const PICS: { name: string; rows: string[] }[] = [
  { name: "a heart", rows: [".#.#.", "#####", "#####", ".###.", "..#.."] },
  { name: "a smiley face", rows: [".....", ".#.#.", ".....", "#...#", ".###."] },
  { name: "an arrow", rows: ["..#..", ".###.", "#.#.#", "..#..", "..#.."] },
  { name: "a plus sign", rows: ["..#..", "..#..", "#####", "..#..", "..#.."] },
  { name: "a boat", rows: ["...#..", "..##..", ".###..", "...#..", "######", ".####."] },
  { name: "a key", rows: [".##...", "#..#..", ".##...", "..#...", "..##..", "..#..."] },
  { name: "a cup", rows: ["......", "#####.", "#...##", "#...##", "#####.", ".###.."] },
  { name: "a tree", rows: ["...#...", "..###..", ".#####.", "#######", "...#...", "...#...", "..###.."] },
  { name: "a rocket", rows: ["...#...", "..###..", "..#.#..", "..###..", "..###..", ".#####.", ".#...#."] },
  { name: "a house", rows: ["...#...", "..###..", ".#####.", "#######", ".#...#.", ".#.#.#.", ".#####."] },
];
const SHADED: { name: string; rows: string[] }[] = [
  { name: "the sun", rows: ["...+...", ".+...+.", "..###..", "+.###.+", "..###..", ".+...+.", "...+..."] },
  { name: "a tree with a trunk", rows: ["...+...", "..+++..", ".+++++.", "+++++++", "...#...", "...#...", "..###.."] },
  { name: "a flower", rows: ["..+.+..", ".+++++.", "..+#+..", ".+++++.", "..+.+..", "...#...", "..###.."] },
];
function pixels(r: R, l: number): PixelsP {
  const shaded = l === 5;
  const pool = shaded ? SHADED : PICS.filter((p) => p.rows.length === [5, 6, 6, 7, 7][l - 1]);
  const pic = pick(r, pool);
  const grid = pic.rows.join("").split("").map((ch) => (ch === "#" ? (shaded ? 2 : 1) : ch === "+" ? 1 : 0));
  return { size: pic.rows.length, grid, shades: shaded ? 3 : 2, runs: l === 3 || l === 4, name: pic.name, ...coach(`A computer stores a picture as numbers: 0 is white${shaded ? ", 1 is light, 2 is dark" : ", 1 is dark"}. Colour the squares to match the numbers and reveal the picture.`,
    ["Go one row at a time, left to right.", l === 3 || l === 4 ? "A 2 on a white tile means two white squares in a row." : "Every 1 is a square you colour in.", "Count carefully: one wrong square changes the picture."],
    "What does a computer really 'see' when it looks at a photo?") };
}
export function runsOf(row: number[]) {
  const out: [number, number][] = [];
  for (const v of row) { if (out.length && out[out.length - 1][0] === v) out[out.length - 1][1]++; else out.push([v, 1]); }
  return out;
}

/* ---------- Learn, don't copy: using AI to learn, not to do it for you ---------- */
export const LEARN_THINGS: { text: string; ok: boolean; why: string; hard: boolean }[] = [
  { text: "Ask AI to explain fractions with a pizza example", ok: true, why: "You still do the thinking. AI just explains.", hard: false },
  { text: "Ask AI to write your whole book report", ok: false, why: "Then it's AI's report, not yours, and you learn nothing.", hard: false },
  { text: "Ask AI to quiz you on your spelling words", ok: true, why: "Practice that makes you better.", hard: false },
  { text: "Copy AI's answers into your maths homework", ok: false, why: "Copying skips the learning, and the answers might be wrong.", hard: false },
  { text: "Ask AI for a hint, then try again yourself", ok: true, why: "A hint keeps the thinking yours.", hard: false },
  { text: "Get AI to draw your art homework", ok: false, why: "Your teacher wants to see your art.", hard: false },
  { text: "Ask AI why your answer was wrong", ok: true, why: "Understanding mistakes is how you learn.", hard: false },
  { text: "Have AI do your times-tables practice for you", ok: false, why: "Practice only works if you do it.", hard: false },
  { text: "Ask AI to check your story and say what to improve, then fix it yourself", ok: true, why: "Feedback plus your own fixing.", hard: true },
  { text: "Ask AI to rewrite your story so it sounds better, and hand that in", ok: false, why: "That's AI's writing with your name on it.", hard: true },
  { text: "Ask AI to make flashcards from your own notes", ok: true, why: "Turning your notes into practice helps you remember.", hard: true },
  { text: "Ask AI to solve the puzzle and show the answer straight away", ok: false, why: "You miss the fun and the learning of solving it.", hard: true },
  { text: "Ask AI for three ways to start a story, then write your own", ok: true, why: "Ideas to get going; the writing is yours.", hard: true },
  { text: "Ask AI to summarise a chapter so you don't have to read it", ok: false, why: "Summaries can miss things, and reading is the homework.", hard: true },
];
export type LearnP = Coach & { items: number[] };
function learn(r: R, l: number): LearnP {
  const hardN = [0, 1, 2, 3, 4][l - 1];
  const idx = LEARN_THINGS.map((_, i) => i);
  const items = shuffle(r, [...shuffle(r, idx.filter((i) => LEARN_THINGS[i].hard)).slice(0, hardN), ...shuffle(r, idx.filter((i) => !LEARN_THINGS[i].hard)).slice(0, [6, 6, 7, 7, 8][l - 1] - hardN)]);
  return { items, ...coach("Sort ways of using AI for schoolwork: does it help you learn, or does it do the work for you?",
    ["Who does the thinking in the end: you or the AI?", "Hints, explanations and quizzes help you learn.", "If you hand in what the AI made, you didn't learn it."],
    "What's one way you could use AI to learn something this week?") };
}

export const AI2 = { slip, sums, labels, fairdata, nextword, suggest, predict, tree, redflags, summary, tool, pixels, learn };
