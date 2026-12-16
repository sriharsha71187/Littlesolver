// Real-world rooms: money, data, fairness and chance, building and fixing, telling real from fake,
// plus Fermi estimates, planning and asking AI well. Same rules as every game: pure, seeded,
// level 1 to 5, and the answer key lives here so screens check answers and hints never give them.
import { int, num, pick, shuffle, type Coach, type R } from "./rand";

const coach = (brief: string, hints: string[], followup: string, forbid: (string | number)[] = []): Coach => ({
  brief, hints, followup, forbid: forbid.map((f) => (typeof f === "number" ? num(f) : f)),
});
export const money = (cents: number) => (cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`);

/* ===================== Money and choices ===================== */

// Best buy: which pack is better value? Answer by tapping; the screen then shows the price of one.
export type Deal = { count: number; price: number }; // price in cents
export type BestBuyP = Coach & { thing: string; things: string; img: string; rounds: { deals: Deal[]; best: number }[] };
function bestbuy(r: R, l: number): BestBuyP {
  const [thing, things, img] = pick(r, [["apple", "apples", "apple"], ["egg", "eggs", "egg"], ["cookie", "cookies", "cookie"], ["lemon", "lemons", "lemon"], ["crayon", "crayons", "crayon"]] as const);
  const rounds = Array.from({ length: 3 }, (_, i) => {
    for (;;) {
      let deals: Deal[];
      const unit = int(r, 2, 9) * (l >= 4 ? 10 : 100); // cents per item in the better deal
      if (l === 1) { const p = int(r, 3, 6) * 100; deals = [{ count: int(r, 2, 4), price: p }, { count: int(r, 5, 8), price: p }]; }
      else if (l === 2) { const c = int(r, 3, 6); deals = [{ count: c, price: c * unit }, { count: c, price: c * unit + int(r, 1, 3) * 100 }]; }
      else {
        const n = l === 5 ? 3 : 2;
        const counts = shuffle(r, [2, 3, 4, 5, 6, 8, 10, 12]).slice(0, n);
        deals = counts.map((c, k) => ({ count: c, price: c * unit + (k === 0 ? 0 : int(r, 1, l >= 4 ? 4 : 2) * (l >= 4 ? 10 : 100) * c) }));
      }
      deals = shuffle(r, deals);
      const per = deals.map((d) => d.price / d.count);
      const best = per.indexOf(Math.min(...per));
      if (per.filter((x) => x === per[best]).length === 1 && i >= 0) return { deals, best };
    }
  });
  return { thing, things, img, rounds, ...coach(`Compare packs of ${things} with different sizes and prices; pick the better value.`,
    ["Bigger isn't always cheaper. What does one cost in each pack?", "Divide the price by how many are in the pack.", "Make the counts match: if you bought enough packs of each to get the same number, which would cost less?"],
    "How did you work out which pack was the better buy?") };
}

// Change please: you run the stall; give the right change by tapping coins and notes.
export type ChangeP = Coach & { coins: number[]; rounds: { items: { name: string; price: number }[]; paid: number }[] };
function change(r: R, l: number): ChangeP {
  const coins = l >= 4 ? [5, 10, 25, 100, 500, 1000] : [100, 200, 500, 1000];
  const ITEMS = ["Lemonade", "Comic", "Cupcake", "Pencil", "Kite", "Toy car", "Stickers", "Muffin"];
  const rounds = Array.from({ length: 3 }, () => {
    const n = l === 1 ? 1 : int(r, 1, 2);
    const step = l >= 5 ? 5 : l >= 4 ? 25 : 100;
    const max = [900, 1800, 4500, 1900, 1900][l - 1];
    const items = shuffle(r, ITEMS).slice(0, n).map((name) => ({ name, price: Math.max(step, Math.round(int(r, 100, max / n) / step) * step) }));
    const total = items.reduce((s, x) => s + x.price, 0);
    const paid = [1000, 2000, 5000, 2000, 2000].find((p) => p > total) ?? 5000;
    return { items, paid };
  });
  return { coins, rounds, ...coach("A customer pays; the child gives back the right change by tapping coins and notes.",
    ["How much did they pay, and how much did it cost?", "Count up from the price to what they paid.", "Use the biggest coin that still fits first."],
    "How did you work out the change?") };
}

// Spend, save, share: split weekly money into three jars that meet every goal.
export type JarsP = Coach & { weekly: number; weeks: number; goal: number; item: string; img: string; shareMin: number; spendMin: number; spendFor: string };
function jars(r: R, l: number): JarsP {
  const weekly = [10, 12, 15, 20, 25][l - 1];
  const weeks = int(r, 3, 6);
  const savePer = int(r, 3, Math.floor(weekly / 2));
  const [item, img] = pick(r, [["a football", "ball"], ["a kite", "kite"], ["a book", "books"], ["a toy car", "car"]] as const);
  const shareMin = l >= 3 ? 2 : 1;
  const spendMin = l >= 2 ? int(r, 2, 3) : 0;
  return { weekly, weeks, goal: savePer * weeks, item, img, shareMin, spendMin, spendFor: pick(r, ["the bus to the pool", "a snack after school", "comics"]),
    ...coach(`$${weekly} a week, split into spend, save and share jars so ${item} ($${savePer * weeks}) is saved in ${weeks} weeks.`,
      ["Start with the goal. How much must go in Save each week?", `Divide the price by ${weeks} weeks.`, "All three jars together must add up to the weekly money."],
      "How did you decide how much goes in each jar?", [savePer]) };
}

/* ===================== Estimate it (Fermi) ===================== */

// Guess the size first, then work it out step by step with your own estimates for the unknowns.
export type FermiFactor = { label: string; value: number; given: boolean; lo: number; hi: number; step: number; unit: string; op: "×" | "÷" };
export type FermiP = Coach & { question: string; img: string; unit: string; factors: FermiFactor[]; answer: number; scale: number[] };
type Scenario = { q: string; img: string; unit: string; f: [string, number, number, number, number, string, "×" | "÷"][] }; // label, true, lo, hi, step, unit, op
const HOW_MANY: Scenario[][] = [
  [{ q: "How many apples are in the truck?", img: "apple", unit: "apples", f: [["crates in the truck", 20, 0, 0, 0, "crates", "×"], ["apples in one crate", 30, 10, 60, 5, "apples", "×"]] },
   { q: "How many eggs does the café use in a week?", img: "egg", unit: "eggs", f: [["days open", 7, 0, 0, 0, "days", "×"], ["eggs a day", 40, 10, 100, 10, "eggs", "×"]] }],
  [{ q: "How many pages are on the library's shelf?", img: "books", unit: "pages", f: [["books on the shelf", 30, 0, 0, 0, "books", "×"], ["pages in one book", 200, 50, 400, 50, "pages", "×"]] },
   { q: "How many times does your heart beat in an hour?", img: "brain", unit: "beats", f: [["minutes in an hour", 60, 0, 0, 0, "minutes", "×"], ["beats a minute", 80, 50, 120, 10, "beats", "×"]] }],
  [{ q: "How many slices of bread does your school eat in a week?", img: "bread", unit: "slices", f: [["children", 300, 0, 0, 0, "children", "×"], ["slices each a day", 2, 1, 4, 1, "slices", "×"], ["school days", 5, 0, 0, 0, "days", "×"]] },
   { q: "How many footsteps to walk to the next town?", img: "compass", unit: "steps", f: [["metres to the town", 6000, 0, 0, 0, "m", "×"], ["steps in a metre", 2, 1, 3, 1, "steps", "×"]] }],
  [{ q: "How many litres of water does a family use in a year?", img: "droplet", unit: "litres", f: [["people", 4, 0, 0, 0, "people", "×"], ["litres each a day", 150, 50, 300, 25, "L", "×"], ["days in a year", 365, 0, 0, 0, "days", "×"]] },
   { q: "How many hours of sleep do you get in a year?", img: "star", unit: "hours", f: [["hours a night", 10, 7, 12, 1, "hours", "×"], ["nights in a year", 365, 0, 0, 0, "nights", "×"]] }],
  [{ q: "How many grains of rice are in a big bag?", img: "basket", unit: "grains", f: [["grams in the bag", 5000, 0, 0, 0, "g", "×"], ["grains in one gram", 50, 20, 80, 10, "grains", "×"]] },
   { q: "How many hairs are on a person's head?", img: "brain", unit: "hairs", f: [["square cm of scalp", 600, 400, 800, 50, "cm²", "×"], ["hairs per square cm", 200, 100, 300, 25, "hairs", "×"]] }],
];
const HOW_LONG: Scenario[][] = [
  [{ q: "How many days to eat a jar of 60 cookies?", img: "cookie", unit: "days", f: [["cookies in the jar", 60, 0, 0, 0, "cookies", "×"], ["cookies a day", 3, 1, 6, 1, "a day", "÷"]] },
   { q: "How many weeks to read a 300-page book?", img: "books", unit: "weeks", f: [["pages", 300, 0, 0, 0, "pages", "×"], ["pages a week", 60, 20, 100, 10, "a week", "÷"]] }],
  [{ q: "How many hours to walk 20 km?", img: "compass", unit: "hours", f: [["km to walk", 20, 0, 0, 0, "km", "×"], ["km you walk in an hour", 4, 2, 6, 1, "km/h", "÷"]] },
   { q: "How many days for a snail to cross the park?", img: "leaf", unit: "days", f: [["metres across", 200, 0, 0, 0, "m", "×"], ["metres a day", 40, 10, 80, 10, "m/day", "÷"]] }],
  [{ q: "How many days to count to a million, out loud, 8 hours a day?", img: "glowing-star", unit: "days", f: [["numbers", 1000000, 0, 0, 0, "numbers", "×"], ["numbers you say a minute", 30, 10, 60, 5, "a min", "÷"], ["minutes in 8 hours", 480, 0, 0, 0, "min", "÷"]] }],
  [{ q: "How many days to walk around the Earth, 8 hours a day?", img: "globe", unit: "days", f: [["km around", 40000, 0, 0, 0, "km", "×"], ["km an hour", 5, 3, 6, 1, "km/h", "÷"], ["hours a day", 8, 0, 0, 0, "h", "÷"]] }],
  [{ q: "How many years to save $1,000,000 from pocket money?", img: "coin", unit: "years", f: [["dollars", 1000000, 0, 0, 0, "$", "×"], ["saved a week", 10, 5, 20, 5, "$/week", "÷"], ["weeks in a year", 52, 0, 0, 0, "weeks", "÷"]] }],
];
function fermiFrom(r: R, l: number, bank: Scenario[][], kind: string): FermiP {
  const s = pick(r, bank[l - 1]);
  const factors = s.f.map(([label, value, lo, hi, step, unit, op]) => ({ label, value, given: lo === 0 && hi === 0, lo, hi, step, unit, op }));
  const answer = factors.reduce((a, f) => (f.op === "×" ? a * f.value : a / f.value), 1);
  const top = Math.max(10, Math.pow(10, Math.ceil(Math.log10(answer)) + 1));
  const scale: number[] = [];
  for (let v = 1; v <= top; v *= 10) scale.push(v);
  return { question: s.q, img: s.img, unit: s.unit, factors, answer, scale: scale.length > 7 ? scale.slice(scale.length - 7) : scale,
    ...coach(`${kind}: ${s.q} Guess the size first, then estimate the missing numbers and work it out.`,
      ["Break it into smaller questions you can guess.", "Pick a sensible number for each unknown. It doesn't have to be exact.", "Multiply the pieces together. Round to make the maths easy."],
      "Which piece was hardest to guess, and how did you pick a number?") };
}
const fermi = (r: R, l: number) => fermiFrom(r, l, HOW_MANY, "Fermi estimate");
const howlong = (r: R, l: number) => fermiFrom(r, l, HOW_LONG, "How long would it take");

/* ===================== Data detective ===================== */

const SURVEYS = [
  { q: "Favourite fruit", cats: [["Apple", "apple"], ["Banana", "banana"], ["Grapes", "grapes"], ["Lemon", "lemon"], ["Orange", "tangerine"], ["Carrot", "carrot"]] },
  { q: "Favourite pet", cats: [["Dog", "dog"], ["Cat", "cat"], ["Fish", "fish"], ["Rabbit", "rabbit"], ["Bird", "bird"], ["Turtle", "turtle"]] },
  { q: "How we get to school", cats: [["Walk", "compass"], ["Car", "car"], ["Bus", "alarm-clock"], ["Bike", "kite"], ["Scooter", "rocket"], ["Train", "bolt"]] },
] as const;

// Read the chart: answer three questions about a bar chart from a class survey.
export type ChartQ = { kind: "most" | "least" | "diff" | "total"; text: string; answer: number; a?: number; b?: number };
export type ChartP = Coach & { title: string; cats: { name: string; img: string; n: number }[]; step: number; qs: ChartQ[] };
function chart(r: R, l: number): ChartP {
  const s = pick(r, SURVEYS);
  const nCats = [3, 4, 4, 5, 6][l - 1];
  const step = [1, 2, 2, 5, 10][l - 1];
  const max = [8, 16, 20, 40, 80][l - 1];
  let ns: number[];
  do {
    ns = Array.from({ length: nCats }, () => Math.max(step, Math.round(int(r, step, max) / (l >= 4 ? step / 2 : step)) * (l >= 4 ? step / 2 : step)));
  } while (new Set(ns).size < nCats);
  const cats = shuffle(r, [...s.cats]).slice(0, nCats).map(([name, img], i) => ({ name, img, n: ns[i] }));
  const hi = ns.indexOf(Math.max(...ns)), lo = ns.indexOf(Math.min(...ns));
  const [a, b] = shuffle(r, cats.map((_, i) => i)).slice(0, 2).sort((x, y) => ns[y] - ns[x]);
  const qs: ChartQ[] = [
    { kind: "most", text: "Which got the most votes? Tap its bar.", answer: hi },
    { kind: "diff", text: `How many more chose ${cats[a].name} than ${cats[b].name}?`, answer: ns[a] - ns[b], a, b },
    l >= 3 ? { kind: "total", text: "How many children answered altogether?", answer: ns.reduce((x, y) => x + y, 0) } : { kind: "least", text: "Which got the fewest votes? Tap its bar.", answer: lo },
  ];
  return { title: s.q, cats, step, qs, ...coach(`Bar chart of a class survey (${s.q}); questions about most, difference and total.`,
    ["Read along from the top of each bar to the numbers on the side.", `Each line on the side goes up by ${step}.`, "For 'how many more', take the smaller number away from the bigger one."],
    "How did you read the numbers off the chart?", qs.map((q) => q.answer)) };
}

// Make the chart: count the votes and build each bar to the right height.
export type TallyP = Coach & { title: string; cats: { name: string; img: string; n: number }[]; votes: number[]; each: number };
function tally(r: R, l: number): TallyP {
  const s = pick(r, SURVEYS);
  const nCats = [3, 3, 4, 4, 5][l - 1];
  const each = l >= 4 ? 2 : 1;
  const max = [5, 7, 8, 12, 14][l - 1];
  const cats = shuffle(r, [...s.cats]).slice(0, nCats).map(([name, img]) => ({ name, img, n: Math.round(int(r, each, max) / each) * each }));
  const votes = shuffle(r, cats.flatMap((c, i) => Array.from({ length: c.n / each }, () => i)));
  return { title: s.q, cats, votes, each, ...coach(`Count survey votes shown as pictures${each > 1 ? " (each picture is 2 votes)" : ""} and build a bar chart.`,
    ["Count one kind at a time. Tick them off as you go.", each > 1 ? "Each picture stands for 2 votes. Count pictures, then double." : "Look across every row so you don't miss one.", "Check your bars add up to the number of pictures."],
    "How did you make sure your count was right?", cats.map((c) => c.n)) };
}

// Is the graph fair? Spot charts that mislead: cut-off axis, tiny sample, uneven scale.
export type TrickRound = { claim: string; kind: "axis" | "sample" | "fair" | "scale"; bars: { name: string; n: number }[]; axisFrom: number; asked?: number; fair: boolean; reasons: string[]; reason: number; truth: string };
export type TrickP = Coach & { rounds: TrickRound[] };
function trick(r: R, l: number): TrickP {
  const T = (claim: string, kind: TrickRound["kind"], bars: TrickRound["bars"], axisFrom: number, fair: boolean, reason: number, truth: string, asked?: number): TrickRound => ({
    claim, kind, bars, axisFrom, fair, asked, truth, reason,
    reasons: ["The numbers at the side don't start at 0", "Only a few people were asked", "The chart is fair"],
  });
  const big = int(r, 50, 60), small = big - int(r, 2, 4);
  const pool: TrickRound[] = [
    T(`"Zoom Juice is MUCH more popular than Fizz!"`, "axis", [{ name: "Zoom", n: big }, { name: "Fizz", n: small }], small - 2, false, 0, `Zoom ${big}, Fizz ${small}. Only ${big - small} more. The axis starts at ${small - 2}, so the gap looks huge.`),
    T(`"4 out of 5 kids love Crunch cereal!"`, "sample", [{ name: "Love it", n: 4 }, { name: "Don't", n: 1 }], 0, false, 1, "Only 5 kids were asked. That's too few to say what most kids think.", 5),
    T(`"More kids walk to school than come by car."`, "fair", [{ name: "Walk", n: 18 }, { name: "Car", n: 12 }], 0, true, 2, "The axis starts at 0 and 30 kids were asked. 18 walk, 12 come by car. Fair.", 30),
    T(`"Our team scores way more goals than theirs!"`, "axis", [{ name: "Us", n: 21 }, { name: "Them", n: 19 }], 18, false, 0, "21 against 19. Close! The axis starts at 18, which makes 21 look like double."),
    T(`"Everyone in town prefers the new park."`, "sample", [{ name: "New park", n: 3 }, { name: "Old park", n: 0 }], 0, false, 1, "Only 3 people were asked. That isn't 'everyone in town'.", 3),
    T(`"Dogs are more popular than cats in our class."`, "fair", [{ name: "Dogs", n: 14 }, { name: "Cats", n: 9 }], 0, true, 2, "Axis from 0, the whole class asked: 14 to 9. Fair.", 23),
  ];
  const n = l <= 2 ? 3 : 4;
  const rounds = shuffle(r, pool).slice(0, n);
  if (!rounds.some((x) => !x.fair)) rounds[0] = pool[0];
  return { rounds, ...coach("Decide whether each chart and claim is fair or misleading, and why.",
    ["Look at the numbers on the side. Where do they start?", "How many people were asked? Is that enough?", "Read the real numbers off the bars and compare."],
    "What's one trick a chart can use to fool you?") };
}

/* ===================== Fair or not? ===================== */

// Make the spinner fair: colour the sections so every player has the same chance.
export type SpinnerP = Coach & { players: { name: string; color: string }[]; sizes: number[] };
const PLAYERS = [{ name: "Red", color: "var(--sauce)" }, { name: "Blue", color: "var(--g-core-deep)" }, { name: "Green", color: "var(--good)" }, { name: "Yellow", color: "var(--brass)" }];
function spinner(r: R, l: number): SpinnerP {
  const np = [2, 2, 3, 2, 3][l - 1];
  const players = PLAYERS.slice(0, np);
  let sizes: number[];
  if (l <= 3) sizes = Array.from({ length: np * int(r, 2, 3) }, () => 1);
  else {
    // unequal sizes that can still be split equally: build a share per player from pieces
    for (;;) {
      const share = l === 4 ? 4 : 6;
      const pieces = players.flatMap(() => { const a = int(r, 1, share - 1); return pick(r, [[a, share - a], [share]]); });
      if (pieces.length >= np + 2) { sizes = shuffle(r, pieces); break; }
    }
  }
  return { players, sizes, ...coach(`Colour the sections of a spinner so ${np} players each have the same chance.`,
    ["A fair spinner gives each colour the same amount of the circle.", "Count how much of the circle each colour has so far.", "Big sections count more than small ones. Add up the sizes."],
    "How do you know your spinner is fair now?") };
}

// Pick a bag: which bag gives you the best chance of pulling out your colour?
export type BagsP = Coach & { rounds: { bags: { red: number; blue: number }[]; best: number }[] };
function bags(r: R, l: number): BagsP {
  const rounds = Array.from({ length: 3 }, () => {
    for (;;) {
      const n = l === 5 ? 3 : 2;
      const bagsList = Array.from({ length: n }, () => {
        if (l === 1) return { red: int(r, 1, 6), blue: 4 };
        if (l === 2) return { red: 3, blue: int(r, 1, 7) };
        return { red: int(r, 1, 8), blue: int(r, 1, 8) };
      });
      const p = bagsList.map((b) => b.red / (b.red + b.blue));
      const best = p.indexOf(Math.max(...p));
      const sorted = [...p].sort((a, b) => b - a);
      const gap = l >= 4 ? 0.04 : 0.12;
      if (sorted[0] - sorted[1] >= gap && bagsList.every((b) => b.red + b.blue <= 12)) return { bags: bagsList, best };
    }
  });
  return { rounds, ...coach("Pick the bag with the best chance of drawing a red marble.",
    ["More red is good, but what about the blue ones?", "Out of all the marbles in each bag, how many are red?", "Compare red to total: 3 out of 4 is better than 4 out of 8."],
    "How did you decide which bag was best?") };
}

// Share the chores: give every chore to someone so each person works the same number of minutes.
export type ChoresP = Coach & { kids: string[]; chores: { name: string; img: string; min: number }[]; each: number };
const CHORES: [string, string][] = [["Wash dishes", "droplet"], ["Feed the cat", "cat"], ["Water plants", "seedling"], ["Tidy toys", "teddy-bear"], ["Sweep", "leaf"], ["Fold laundry", "feather"], ["Take out bins", "tool"], ["Set the table", "spoon"], ["Walk the dog", "dog"], ["Make beds", "star"]];
function chores(r: R, l: number): ChoresP {
  const kids = ["Mia", "Leo", "Ana"].slice(0, l >= 4 ? 3 : 2);
  const per = [2, 2, 3, 2, 3][l - 1];
  const each = [20, 30, 30, 30, 40][l - 1];
  const names = shuffle(r, CHORES);
  const chores = kids.flatMap((_, k) => {
    // split `each` minutes into `per` chores in multiples of 5
    const cuts = shuffle(r, Array.from({ length: each / 5 - 1 }, (_, i) => (i + 1) * 5)).slice(0, per - 1).sort((a, b) => a - b);
    const mins = [...cuts, each].map((c, i, a) => c - (i ? a[i - 1] : 0));
    return mins.map((min, i) => ({ name: names[k * 3 + i][0], img: names[k * 3 + i][1], min }));
  });
  return { kids, chores: shuffle(r, chores), each, ...coach(`Share ${chores.length} chores among ${kids.length} children so everyone works the same minutes.`,
    ["Add up all the minutes first.", `Share the total between ${kids.length}. That's each person's target.`, "Start with the longest chores, then fill the gaps with short ones."],
    "How did you make it fair?", [each]) };
}

/* ===================== Plan it (problem solving) ===================== */

// Ready on time: put the morning jobs in an order that works and fits before the bus.
export type MorningP = Coach & { start: number; bus: number; tasks: { id: string; name: string; img: string; min: number; must: boolean; after?: string }[] };
function morning(r: R, l: number): MorningP {
  const all = [
    { id: "up", name: "Get up", img: "alarm-clock", min: 5, must: true },
    { id: "wash", name: "Wash", img: "droplet", min: 10, must: true, after: "up" },
    { id: "dress", name: "Get dressed", img: "feather", min: 10, must: true, after: "wash" },
    { id: "eat", name: "Breakfast", img: "bread", min: 15, must: true, after: "up" },
    { id: "teeth", name: "Brush teeth", img: "star", min: 5, must: true, after: "eat" },
    { id: "bag", name: "Pack bag", img: "basket", min: 5, must: true },
    { id: "shoes", name: "Shoes on", img: "kite", min: 5, must: true, after: "dress" },
    { id: "game", name: "Play a game", img: "dice", min: 15, must: false },
    { id: "pet", name: "Feed the fish", img: "fish", min: 5, must: l >= 3, after: "up" },
    { id: "read", name: "Read a comic", img: "books", min: 10, must: false },
  ];
  const keep = ["up", "wash", "dress", "eat", "teeth", "bag", "shoes"].slice(0, [4, 5, 6, 7, 7][l - 1]).concat(l >= 3 ? ["pet"] : [], ["game", "read"].slice(0, l >= 2 ? 2 : 1));
  // Nothing happens before you get up.
  const tasks = shuffle(r, all.filter((t) => keep.includes(t.id)).map((t) => ({ ...t, after: t.after && keep.includes(t.after) ? t.after : t.id === "up" ? undefined : "up" })));
  const need = tasks.filter((t) => t.must).reduce((s, t) => s + t.min, 0);
  const spare = [20, 15, 10, 10, 5][l - 1];
  const start = 7 * 60 + pick(r, [0, 15, 30]);
  return { start, bus: start + need + spare, tasks, ...coach(`Order the morning jobs (some must come after others) to make the bus; optional fun only if time allows.`,
    ["Which jobs have to happen before others?", "Add up the must-do minutes. How much time is left over?", "Only add a fun job if it still fits before the bus."],
    "How did you decide the order?") };
}

// Pack for the trip: read the forecast and the plans; pack what covers every need without going over the weight.
export type PackItem = { id: string; name: string; img: string; kg: number; covers: string[] };
export type PackP = Coach & { days: { day: string; weather: string; img: string; plan: string; needs: string[] }[]; limit: number; items: PackItem[] };
function pack(r: R, l: number): PackP {
  const W = [
    { weather: "Sunny", img: "sun", needs: ["sun"] }, { weather: "Rain", img: "umbrella", needs: ["rain"] },
    { weather: "Cold", img: "ice-cube", needs: ["cold"] }, { weather: "Windy", img: "kite", needs: ["wind"] },
  ];
  const P = [{ plan: "Beach", needs: ["swim"] }, { plan: "Hike", needs: ["walk"] }, { plan: "Museum", needs: [] }, { plan: "Picnic", needs: [] }];
  const nd = [1, 2, 2, 3, 3][l - 1];
  const days = Array.from({ length: nd }, (_, i) => { const w = pick(r, W); const p = pick(r, P); return { day: ["Friday", "Saturday", "Sunday"][i], weather: w.weather, img: w.img, plan: p.plan, needs: [...w.needs, ...p.needs] }; });
  const items: PackItem[] = [
    { id: "hat", name: "Sun hat", img: "sun-with-face", kg: 1, covers: ["sun"] },
    { id: "coat", name: "Raincoat", img: "umbrella", kg: 2, covers: ["rain", "wind"] },
    { id: "umb", name: "Umbrella", img: "umbrella", kg: 2, covers: ["rain"] },
    { id: "jumper", name: "Warm jumper", img: "feather", kg: 2, covers: ["cold"] },
    { id: "swim", name: "Swimsuit", img: "duck", kg: 1, covers: ["swim"] },
    { id: "boots", name: "Walking boots", img: "rock", kg: 3, covers: ["walk"] },
    { id: "jacket", name: "Windproof jacket", img: "kite", kg: 2, covers: ["wind", "cold"] },
    { id: "games", name: "Board game", img: "dice", kg: 2, covers: [] },
    { id: "ball", name: "Football", img: "ball", kg: 1, covers: [] },
  ];
  // limit: the lightest set that covers everything, plus a little room depending on level
  const needs = [...new Set(days.flatMap((d) => d.needs))];
  let best = 99;
  for (let m = 0; m < 1 << items.length; m++) {
    const pick2 = items.filter((_, i) => m & (1 << i));
    if (needs.every((n) => pick2.some((it) => it.covers.includes(n)))) best = Math.min(best, pick2.reduce((s, it) => s + it.kg, 0));
  }
  const limit = best + [3, 2, 1, 1, 0][l - 1];
  return { days, limit, items: shuffle(r, items), ...coach(`Pack for ${nd} day${nd > 1 ? "s" : ""}: cover each day's weather and plans within ${limit} kg.`,
    ["Make a list of everything the weather and plans need.", "Some things cover two needs at once. Those save weight.", "Leave out anything that doesn't cover a need until the end."],
    "How did you choose what to pack?") };
}

/* ===================== Build and fix ===================== */

// Paper plane lab: change the design, test it, and land on the target distance.
export type PlaneP = Coach & { target: number; band: number; tests: number; vars: ("wing" | "clips" | "nose")[]; best: { wing: number; clips: number; nose: number } };
function plane(r: R, l: number): PlaneP {
  const vars: PlaneP["vars"] = l >= 3 ? ["wing", "clips", "nose"] : ["wing", "clips"];
  const band = [3, 2, 2, 1, 1][l - 1];
  // The plane starts with medium wings, no clips and a pointy nose; make sure that first test misses.
  let best = { wing: 1, clips: 0, nose: 0 };
  while (Math.abs(best.wing - 1) * 2 + best.clips * 1.5 + best.nose * 2 <= band + 1) best = { wing: int(r, 0, 2), clips: int(r, 0, 3), nose: l >= 3 ? int(r, 0, 1) : 0 };
  return { target: int(r, 6, 9), band, tests: [8, 7, 6, 6, 5][l - 1], vars, best,
    ...coach("Change a paper plane's wings, paper clips and nose fold, then test how far it flies.",
      ["Change just one thing between tests, so you know what made the difference.", "If it dives, it's too heavy at the front. If it stalls and drops, add a little weight.", "Bigger wings glide longer but wobble if there's no weight to steady them."],
      "Which change made the biggest difference, and how do you know?") };
}
export function flight(p: PlaneP, d: { wing: number; clips: number; nose: number }) {
  const off = Math.abs(d.wing - p.best.wing) * 2 + Math.abs(d.clips - p.best.clips) * 1.5 + Math.abs(d.nose - p.best.nose) * 2;
  const dist = Math.max(1, Math.round(p.target - off));
  const how = d.clips > p.best.clips ? "It nose-dived." : d.clips < p.best.clips ? "It stalled and dropped." : d.wing !== p.best.wing ? "It wobbled side to side." : d.nose !== p.best.nose ? "It curved off." : "A smooth, long glide!";
  return { dist, how };
}

// Bridge test: choose material, shape and supports; hold the load for the least money.
export type BridgeP = Coach & { load: number; budget: number; mats: { name: string; cost: number; str: number }[]; shapes: { name: string; mult: number }[]; pillarCost: number };
function bridge(r: R, l: number): BridgeP {
  const mats = [{ name: "Paper", cost: 1, str: 1 }, { name: "Card", cost: 3, str: 2 }, { name: "Wood", cost: 8, str: 4 }];
  const shapes = [{ name: "Flat", mult: 1 }, { name: "Folded", mult: 2 }, { name: "Arch", mult: 3 }];
  const pillarCost = 2;
  const load = [3, 4, 6, 8, 12][l - 1];
  // budget: the cheapest design that holds, plus slack by level
  let cheapest = 99;
  for (const m of mats) for (const s of shapes) for (let p = 0; p <= 2; p++) if (m.str * s.mult * (1 + p) >= load) cheapest = Math.min(cheapest, m.cost + p * pillarCost);
  return { load, budget: cheapest + [6, 4, 2, 1, 0][l - 1], mats, shapes, pillarCost,
    ...coach(`Design a bridge that holds ${load} toy cars without going over budget.`,
      ["Test a design, then change one thing.", "Shape can matter as much as material. Folding or arching makes paper stronger.", "A pillar in the middle helps, but it costs money too."],
      "Which change made your bridge strong enough, and was it worth the cost?") };
}
export const strength = (p: BridgeP, m: number, s: number, pillars: number) => p.mats[m].str * p.shapes[s].mult * (1 + pillars);
export const bridgeCost = (p: BridgeP, m: number, pillars: number) => p.mats[m].cost + pillars * p.pillarCost;

// Fix the torch: test parts to find what's broken, using as few tests as you can.
export type TorchP = Coach & { parts: { id: string; name: string; img: string }[]; broken: string[] };
function torch(r: R, l: number): TorchP {
  const all = [{ id: "bat", name: "Battery", img: "bolt" }, { id: "bulb", name: "Bulb", img: "light-bulb" }, { id: "sw", name: "Switch", img: "key" }, { id: "wire", name: "Wire", img: "paperclip" }, { id: "spring", name: "Spring", img: "gear" }];
  const parts = all.slice(0, [3, 3, 4, 5, 5][l - 1]);
  const broken = shuffle(r, parts.map((p) => p.id)).slice(0, l >= 4 ? 2 : 1);
  return { parts, broken, ...coach(`A torch won't light. ${parts.length} parts; ${broken.length} broken. Find them with as few tests as possible.`,
    ["Test one part at a time.", "When a part tests fine, you can cross it off.", broken.length > 1 ? "Fixing one part might not be enough. Test the torch again." : "Once you've found the broken part, swap it and try the torch."],
    "How did you track down the fault?") };
}

/* ===================== Real or fake? ===================== */

// Warning signs: tap every part of a post that should make you check before you believe it.
export type FlagBit = { text: string; flag: boolean; why: string };
export type FlagsP = Coach & { posts: { who: string; bits: FlagBit[] }[] };
const POSTS: { level: number; who: string; bits: [string, boolean, string][] }[] = [
  { level: 1, who: "SuperDeals4U", bits: [["FREE PHONES FOR EVERY KID!!!", true, "Shouting and 'free' for everyone: too good to be true."], ["Click this link in the next 5 minutes", true, "Rushing you so you don't stop to think."], ["Posted Tuesday", false, "A date is normal."]] },
  { level: 1, who: "Town Library", bits: [["The library opens at 10 on Saturday", false, "A normal, checkable fact."], ["From the library's own page", false, "Comes straight from the source."]] },
  { level: 2, who: "unknown_user_8812", bits: [["Scientists say chocolate makes you fly", true, "Which scientists? No names, and it's impossible."], ["Share before they delete this!", true, "Pressure to share fast."], ["Photo of a smiling kid", false, "A photo alone doesn't prove anything either way."]] },
  { level: 3, who: "News for Kids", bits: [["Local school wins science prize", false, "Plain headline, no shouting."], ["Says who: the school's head teacher", false, "Names a real source you could check."], ["Posted 5 years ago", true, "Old news shared as if it's new."]] },
  { level: 3, who: "BestHealthTips", bits: [["Drink only juice for a week to get smarter", true, "A big health claim with no doctor or study behind it."], ["Thousands of likes", true, "Lots of likes doesn't make it true."], ["Written by 'a friend of a nurse'", true, "Second-hand source you can't check."]] },
  { level: 4, who: "City Zoo (blue tick)", bits: [["Baby giraffe born at the zoo", false, "Comes from the zoo itself."], ["Photo of a giraffe in deep snow, 'taken today', posted in July", true, "Snow in July? The photo is probably old or from somewhere else."], ["Visit times on our website", false, "Points you to a place to check."]] },
  { level: 5, who: "Daily_Facts_Official", bits: [["Sharks are older than trees", false, "Surprising, but true and checkable."], ["Account made last week", true, "Brand-new accounts with 'official' names can be fakes."], ["'Official' in the name", true, "Anyone can type 'official'. Look for the real source."], ["Links to a museum page", false, "A link to a trusted place you can check."]] },
];
function flags(r: R, l: number): FlagsP {
  const pool = POSTS.filter((p) => p.level <= l && p.level >= l - 2);
  const posts = shuffle(r, pool.length >= 2 ? pool : POSTS.slice(0, 3)).slice(0, l <= 2 ? 2 : 3).map((p) => ({ who: p.who, bits: shuffle(r, p.bits.map(([text, flag, why]) => ({ text, flag, why }))) }));
  return { posts, ...coach("Tap the parts of each post that are warning signs (shouting, rushing, no source, old news, too good to be true).",
    ["Who posted it? Could you check them?", "Is it trying to rush you or make you feel something fast?", "Some posts are fine. Not everything is a trick."],
    "What's the first thing you'd check next time you see a post like this?") };
}

// Who would know? For each question, pick the best place to check and the one to trust least.
// Some questions have two good sources or two bad ones: any of them counts.
export type SourceP = Coach & { rounds: { question: string; sources: string[]; best: number[]; worst: number[]; why: string }[] };
// level: 1 = plain experts vs plain guesses; 3 = sellers and old posts; 5 = paid promoters, look-alike "official" pages, screenshots.
const SOURCES: { level: number; q: string; s: string[]; best: number[]; worst: number[]; why: string }[] = [
  { level: 1, q: "How many legs does a spider have?", s: ["A nature encyclopedia", "A comment under a video", "A zoo's website", "Your friend's guess"], best: [0, 2], worst: [1, 3], why: "People who study animals, like an encyclopedia or a zoo, know best. A comment or a guess could say anything." },
  { level: 1, q: "Will it rain tomorrow?", s: ["The weather service", "A fortune-telling game", "A cloud you see today", "A TV weather report"], best: [0, 3], worst: [1], why: "Weather forecasters use real data. A game is just chance. One cloud today can't tell you about tomorrow." },
  { level: 2, q: "Is the swimming pool open on Sunday?", s: ["The pool's own website", "A post from last year", "Someone at school who 'thinks so'", "A map app's opening times"], best: [0], worst: [1, 2], why: "The pool itself knows its hours. A map app is often right but can be out of date. Old posts and guesses can be wrong." },
  { level: 2, q: "When was your school built?", s: ["The school office", "The town's history museum", "An older kid's guess", "A one-star review on a map"], best: [0, 1], worst: [2, 3], why: "The school and the museum keep records. A guess or a grumpy review isn't a record." },
  { level: 3, q: "Is this medicine safe for kids?", s: ["Your doctor or pharmacist", "An advert for the medicine", "A chatbot", "The label, read with a grown-up"], best: [0, 3], worst: [1], why: "A doctor knows you, and the label must say who it's for. Adverts want to sell. A chatbot can be wrong." },
  { level: 3, q: "Who won yesterday's big football match?", s: ["A sports news site", "A fan's post with lots of emojis", "The league's own website", "A video titled 'SHOCKING RESULT'"], best: [0, 2], worst: [3, 1], why: "The league and real news report results. Clickbait titles want clicks, not facts." },
  { level: 3, q: "Is this new cereal healthy?", s: ["The nutrition label on the box", "The cereal's TV advert", "A food scientist's article", "A poster of the cartoon mascot"], best: [0, 2], worst: [1, 3], why: "The label has to list what's inside, and a scientist isn't selling it. Adverts and mascots are there to sell." },
  { level: 4, q: "Is this new video game OK for an 8-year-old?", s: ["The age rating on the box", "The game company's advert", "A parents' guide that reviews games", "A streamer paid to play it"], best: [0, 2], worst: [1, 3], why: "Ratings and independent reviews have nothing to sell. The company and a paid streamer want you to buy it." },
  { level: 4, q: "How tall is Mount Everest?", s: ["An atlas", "A travel blogger who 'thinks it's about 5 km'", "A university geography page", "A meme with a mountain photo"], best: [0, 2], worst: [3, 1], why: "Atlases and universities use measurements. Memes and rough guesses don't." },
  { level: 5, q: "Did a famous singer really say this quote?", s: ["A screenshot in a group chat", "A news video of the singer saying it", "The singer's own verified account", "A fan page with no link"], best: [1, 2], worst: [0, 3], why: "Screenshots are easy to fake, and a fan page with no link can't be checked. Video from news, or the singer's own account, can." },
  { level: 5, q: "Is it safe to eat a mushroom you found in the park?", s: ["A mushroom expert at the nature centre", "A photo-matching app", "A friend who picks mushrooms sometimes", "A forum post saying 'looks fine'"], best: [0], worst: [3], why: "Mistakes can make you very ill. Only an expert looking at it in person should say. Apps and friends can get it wrong, and a stranger online can't even see it." },
  { level: 5, q: "Is the bank really asking you to change your password?", s: ["An email with the bank's logo and a link", "Calling the number on the back of the bank card", "Logging in on the bank's app yourself", "A text that says 'urgent, reply now'"], best: [1, 2], worst: [3, 0], why: "Logos are easy to copy. Go to the bank by a way you already trust, never through the link or reply in the message." },
];
function source(r: R, l: number): SourceP {
  // Easier rounds come from the child's level and the one below it; the top levels mix in the trickiest questions.
  const pool = SOURCES.filter((x) => x.level <= l && x.level >= l - 2);
  const rounds = shuffle(r, pool).slice(0, l <= 2 ? 2 : 3).map((x) => {
    // Always one good and one bad source on screen; the rest are drawn from what's left.
    const b = pick(r, x.best), w = pick(r, x.worst);
    const rest = shuffle(r, x.s.map((_, i) => i).filter((i) => i !== b && i !== w));
    const order = shuffle(r, [b, w, ...rest].slice(0, l <= 1 ? 3 : 4));
    const sources = order.map((i) => x.s[i]);
    const at = (set: number[]) => order.map((i, k) => (set.includes(i) ? k : -1)).filter((k) => k >= 0);
    return { question: x.q, sources, best: at(x.best), worst: at(x.worst), why: x.why };
  });
  return { rounds, ...coach("Pick the most trustworthy source for each question, and the one to trust least.",
    ["Who would actually know the answer?", "Is the source trying to sell, scare or get clicks?", "Is it up to date? Could it be faked?"],
    "How do you decide whether to trust a source?") };
}

// Before you share: a message arrives; choose what to do at each step, and see what happens.
export type ShareStep = { text: string; options: { label: string; good: boolean; then: string }[] };
export type ForwardP = Coach & { story: string; steps: ShareStep[] };
const STORIES: { story: string; steps: ShareStep[] }[] = [
  { story: "A friend forwards: \"School is closed tomorrow because of a storm!! Pass it on!\"", steps: [
    { text: "What do you do first?", options: [{ label: "Forward it to everyone", good: false, then: "If it's wrong, lots of families now think school is closed." }, { label: "Check the school's website", good: true, then: "The school site says it's open as normal." }, { label: "Stay home just in case", good: false, then: "You'd miss school because of a rumour." }] },
    { text: "The school says it's open. What now?", options: [{ label: "Tell your friend what you found", good: true, then: "Your friend stops forwarding it. Nice." }, { label: "Say nothing", good: false, then: "The rumour keeps spreading." }] },
  ] },
  { story: "A video says: \"Put your phone in the microwave to charge it faster!\"", steps: [
    { text: "Should you try it?", options: [{ label: "Try it quickly", good: false, then: "That could break the phone and start a fire." }, { label: "Ask a grown-up first", good: true, then: "Your grown-up says it's dangerous and false." }, { label: "Share it as a joke", good: false, then: "Someone younger might actually try it." }] },
    { text: "Now you know it's dangerous. What could you do?", options: [{ label: "Report the video", good: true, then: "Reporting helps stop others getting hurt." }, { label: "Leave a funny comment", good: false, then: "Comments push the video to more people." }] },
  ] },
  { story: "A message says: \"You won a game console! Send your address and your parent's card number to claim it.\"", steps: [
    { text: "What do you do?", options: [{ label: "Send the details", good: false, then: "That's how scammers steal money." }, { label: "Show a grown-up", good: true, then: "Your grown-up spots it's a scam right away." }, { label: "Reply to ask if it's real", good: false, then: "Replying tells scammers your account is active." }] },
    { text: "It's a scam. What next?", options: [{ label: "Block and delete it", good: true, then: "Safe. That's exactly right." }, { label: "Forward it to friends to warn them", good: false, then: "Better to tell them in your own words. Forwarding spreads the link." }] },
  ] },
];
function forward(r: R, l: number): ForwardP {
  const s = pick(r, STORIES);
  return { story: s.story, steps: s.steps.map((st) => ({ text: st.text, options: shuffle(r, [st.options.find((o) => o.good)!, ...shuffle(r, st.options.filter((o) => !o.good)).slice(0, l <= 1 ? 1 : 2)]) })),
    ...coach("A message arrives; choose what to do before sharing it.", ["Stop and think before you share.", "Who could you ask, or where could you check?", "What happens if it isn't true?"], "What would you do if a message like this came to you?") };
}

/* ===================== Ask AI well (AI room) ===================== */

// Build the prompt: choose the pieces that tell the AI exactly what you want.
export type PromptP = Coach & { goal: string; chips: { text: string; need: boolean; fills: string }[]; template: string[] };
const GOALS = [
  { goal: "A funny 4-line poem for your dog Max, who loves chasing sticks", chips: [["a poem", "kind", true], ["about my dog Max", "who", true], ["who loves chasing sticks", "detail", true], ["4 lines long", "length", true], ["make it funny", "tone", true], ["make it good", "", false], ["please", "", false], ["about animals", "", false]] },
  { goal: "A drawing idea: a red dragon reading a book in a library, cartoon style", chips: [["a picture idea", "kind", true], ["a red dragon", "who", true], ["reading a book", "detail", true], ["in a library", "where", true], ["cartoon style", "tone", true], ["something cool", "", false], ["a dragon", "", false], ["fast", "", false]] },
  { goal: "Help to understand fractions, without being told the homework answers", chips: [["explain fractions", "kind", true], ["for a 9-year-old", "who", true], ["with a pizza example", "detail", true], ["don't give me the answers", "rule", true], ["do my homework", "", false], ["fractions", "", false], ["quickly", "", false]] },
] as const;
function prompt(r: R, l: number): PromptP {
  const g = pick(r, GOALS);
  const need = g.chips.filter((c) => c[2]).slice(0, [3, 4, 4, 5, 5][l - 1]);
  const fake = g.chips.filter((c) => !c[2]).slice(0, [1, 2, 2, 3, 3][l - 1]);
  const chips = shuffle(r, [...need, ...fake].map(([text, fills, n]) => ({ text, need: n, fills })));
  return { goal: g.goal, chips, template: need.map((c) => c[1]), ...coach(`Build a prompt from pieces so an AI produces: ${g.goal}.`,
    ["What exactly do you want back? Say what kind of thing it is.", "Who or what is it about? Add the details only you know.", "Words like 'good' or 'cool' don't tell the AI anything specific."],
    "What did the AI get wrong when a piece was missing?") };
}

// Break it down: put the steps of a big job in order, then choose the one step AI is good for.
export type BreakP = Coach & { job: string; steps: { text: string; order: number; ai: boolean }[] };
const JOBS = [
  // [step, is it the AI step, phase]: steps in the same phase can go in either order.
  { job: "Run a cake sale for the school library", steps: [["Ask the teacher which day you can have a table", false, 0], ["Decide which cakes to bake and who bakes them", false, 1], ["Ask an AI for ideas for a catchy sign", true, 2], ["Bake the cakes with a grown-up", false, 3], ["Work out prices so you raise enough", false, 3], ["Count the money at the end", false, 5]] },
  { job: "Make a short comic for your little cousin's birthday", steps: [["Pick what the story is about", false, 0], ["Ask an AI for 5 funny names for the hero", true, 1], ["Sketch the panels", false, 2], ["Write the words in the speech bubbles", false, 3], ["Colour it in", false, 3], ["Give it to your cousin", false, 5]] },
  { job: "Plan a nature walk for your class", steps: [["Choose a safe park with your teacher", false, 0], ["Ask an AI for a list of things to spot in the park in spring", true, 1], ["Check the weather for the day", false, 2], ["Make a spotting checklist", false, 2], ["Go on the walk", false, 4], ["Share what everyone found", false, 5]] },
] as const;
function breakdown(r: R, l: number): BreakP {
  const j = pick(r, JOBS);
  const n = [4, 4, 5, 6, 6][l - 1];
  // The AI step plus the first n - 1 of the others, so there are always n steps.
  const others = j.steps.filter((s) => !s[1]);
  const keep = j.steps.filter((s) => s[1] || others.indexOf(s) < n - 1);
  return { job: j.job, steps: shuffle(r, keep.map(([text, ai, order]) => ({ text, ai, order }))), ...coach(`Order the steps of a project (${j.job}), then pick the one step where AI helps most.`,
    ["What has to happen before anything else can start?", "What's the very last thing you'd do?", "AI is good at ideas and wording. Choices about people, safety and money stay yours."],
    "Why is that the step where AI helps, and not the others?") };
}

export const REAL = { bestbuy, change, jars, fermi, howlong, chart, tally, trick, spinner, bags, chores, morning, pack, plane, bridge, torch, flags, source, forward, prompt, breakdown };
