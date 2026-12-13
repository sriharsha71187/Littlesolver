// Problem solving room: longer real-world problems with more than one step and no single trick.
// Same rules as every game: pure, seeded, level 1 to 5, answer keys live here.
import { int, num, pick, shuffle, type Coach, type R } from "./rand";

const coach = (brief: string, hints: string[], followup: string, forbid: (string | number)[] = []): Coach => ({
  brief, hints, followup, forbid: forbid.map((f) => (typeof f === "number" ? num(f) : f)),
});

/* ---------- Picnic on a budget: choose amounts so everyone eats, without overspending ---------- */
export type PicnicItem = { id: string; name: string; img: string; price: number; feeds: number; kind: "food" | "drink" | "treat" };
export type PicnicP = Coach & { kids: number; budget: number; items: PicnicItem[] };
function picnic(r: R, l: number): PicnicP {
  const kids = [4, 6, 8, 10, 12][l - 1];
  const items: PicnicItem[] = shuffle(r, [
    { id: "sand", name: "Sandwich pack", img: "bread", price: int(r, 3, 5), feeds: 2, kind: "food" as const },
    { id: "ban", name: "Bananas (bunch)", img: "banana", price: int(r, 2, 3), feeds: 4, kind: "food" as const },
    { id: "egg", name: "Boiled eggs (box)", img: "egg", price: int(r, 2, 4), feeds: 3, kind: "food" as const },
    { id: "lem", name: "Lemonade bottle", img: "lemon", price: int(r, 2, 3), feeds: 3, kind: "drink" as const },
    { id: "water", name: "Water pack", img: "droplet", price: int(r, 1, 2), feeds: 2, kind: "drink" as const },
    { id: "cookie", name: "Cookies", img: "cookie", price: int(r, 2, 4), feeds: 4, kind: "treat" as const },
  ]);
  // Budget: what the cheapest way to feed and water everyone costs, plus a little room.
  const best = (kind: "food" | "drink") => Math.min(...items.filter((i) => i.kind === kind).map((i) => Math.ceil(kids / i.feeds) * i.price));
  const budget = best("food") + best("drink") + [8, 6, 4, 3, 2][l - 1];
  return { kids, budget, items, ...coach(`Plan a picnic for ${kids} kids with $${budget}: everyone needs food and a drink; items feed different numbers of people.`,
    ["First work out what feeds everyone. Drinks come second.", "For each item, how many packs would you need for everyone? What would that cost?", "Compare cost per person. Which is the cheapest way to fill everyone up?"],
    "How did you decide what to buy?") };
}

/* ---------- Catch the bus: read a timetable and work backwards ---------- */
export type BusP = Coach & { first: number; every: number; ride: number; walk: number; mustArrive: number; place: string; buses: number[]; answerBus: number; answerLeave: number };
function bus(r: R, l: number): BusP {
  const every = pick(r, [[15, 20, 30], [10, 15, 20], [10, 12, 15], [12, 15, 25], [8, 12, 18]][l - 1]);
  const first = 8 * 60 + pick(r, [0, 5, 10, 15]);
  const buses = Array.from({ length: 8 }, (_, i) => first + i * every);
  const ride = int(r, 2, 6) * 5;
  const walk = int(r, 1, 3) * 5;
  const place = pick(r, ["the zoo", "the swimming pool", "the science fair", "Grandma's house"]);
  // Arrival deadline falls between two buses' arrival times, so the child has to compare.
  const k = int(r, 3, 5);
  const mustArrive = buses[k] + ride + int(r, 1, every - 1);
  const answerBus = buses.filter((b) => b + ride <= mustArrive).pop()!;
  const answerLeave = answerBus - walk;
  return { first, every, ride, walk, mustArrive, place, buses, answerBus, answerLeave, ...coach(`Timetable problem: get to ${place} by ${hm(mustArrive)}; ride ${ride} min; walk to stop ${walk} min.`,
    ["Work backwards from when you need to arrive.", `Each bus takes ${ride} minutes. When does each one get there?`, "Once you know your bus, how long before it must you leave home?"],
    "Why does working backwards help with time problems?", [hm(answerBus), hm(answerLeave)]) };
}
export const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

/* ---------- Fence the garden: perimeter and area with a fixed amount of fence ---------- */
export type FenceP = Coach & { fence: number; need: number; maxSide: number };
function fence(r: R, l: number): FenceP {
  const fenceLen = [12, 16, 20, 24, 28][l - 1] + 2 * int(r, 0, 1);
  const half = fenceLen / 2;
  const best = Math.floor(half / 2) * Math.ceil(half / 2);
  const need = best - [4, 3, 3, 2, 0][l - 1];
  return { fence: fenceLen, need, maxSide: half - 1, ...coach(`Build a rectangular rabbit pen with at most ${fenceLen} m of fence and at least ${need} square metres inside.`,
    ["Fence goes all the way round: two long sides and two short sides.", "Try a long thin pen, then a squarer one. Which has more room inside?", "Space inside is width times length."],
    "What did you notice about long thin pens and square pens?") };
}

/* ---------- Saving up: repeated addition and a change of plan ---------- */
export type SaveP = Coach & { item: string; img: string; price: number; have: number; perWeek: number; bonus: number; weeks: number; weeksBonus: number };
function save(r: R, l: number): SaveP {
  const [item, img] = pick(r, [["a kite", "kite"], ["a football", "ball"], ["a teddy bear", "teddy-bear"], ["a toy car", "car"]]);
  const perWeek = int(r, 2, [3, 4, 5, 6, 8][l - 1]);
  const have = int(r, 0, 3) * [1, 1, 2, 2, 3][l - 1];
  const weeks0 = int(r, 4, 8);
  const price = have + perWeek * weeks0 - int(r, 0, perWeek - 1);
  const bonus = int(r, 1, 3);
  const weeks = Math.ceil((price - have) / perWeek);
  const weeksBonus = Math.ceil((price - have) / (perWeek + bonus));
  return { item, img, price, have, perWeek, bonus, weeks, weeksBonus, ...coach(`Saving: ${item} costs $${price}; have $${have}; earn $${perWeek} a week; extra chore adds $${bonus} a week.`,
    ["How much more money do you still need?", "Count up week by week until you reach it.", "If you're short by even $1, you need one more week."],
    "Is the extra chore worth it? Why?", [weeks, weeksBonus]) };
}

/* ---------- Party planning: division with remainders that matter ---------- */
export type PartyP = Coach & { guests: number; seats: number; pack: number; perGuest: number; tables: number; packs: number; leftover: number };
function party(r: R, l: number): PartyP {
  const seats = pick(r, [[4], [4, 6], [6, 8], [6, 8], [8, 10]][l - 1]);
  let guests = int(r, [9, 14, 20, 26, 34][l - 1], [15, 22, 32, 40, 58][l - 1]);
  if (guests % seats === 0) guests += 1;
  const pack = pick(r, [6, 8, 10]);
  const perGuest = l <= 2 ? 1 : 2;
  const tables = Math.ceil(guests / seats);
  const packs = Math.ceil((guests * perGuest) / pack);
  return { guests, seats, pack, perGuest, tables, packs, leftover: packs * pack - guests * perGuest, ...coach(`Party: ${guests} guests, tables seat ${seats}, cups come in packs of ${pack}, ${perGuest} cup${perGuest > 1 ? "s" : ""} each.`,
    ["Can anyone be left standing? What happens to the guests who don't fill a table?", "How many cups are needed altogether?", "You can't buy part of a pack."],
    "Why did you round up instead of down?", [tables, packs]) };
}

/* ---------- Recipe for more people: scaling with ratios ---------- */
export type RecipeLine = { name: string; img: string; amount: number; unit: string };
export type RecipeP = Coach & { dish: string; serves: number; cook: number; lines: RecipeLine[] };
const DISHES: { dish: string; lines: { name: string; img: string; unit: string; step: number; each: number }[] }[] = [
  // each = roughly how much one person's share needs
  { dish: "pancakes", lines: [{ name: "Eggs", img: "egg", unit: "", step: 1, each: 0.5 }, { name: "Flour", img: "bread", unit: "g", step: 25, each: 50 }, { name: "Milk", img: "droplet", unit: "ml", step: 50, each: 100 }] },
  { dish: "banana bread", lines: [{ name: "Bananas", img: "banana", unit: "", step: 1, each: 0.75 }, { name: "Flour", img: "bread", unit: "g", step: 25, each: 60 }, { name: "Eggs", img: "egg", unit: "", step: 1, each: 0.5 }] },
  { dish: "fruit smoothie", lines: [{ name: "Bananas", img: "banana", unit: "", step: 1, each: 1 }, { name: "Milk", img: "droplet", unit: "ml", step: 50, each: 150 }, { name: "Apples", img: "apple", unit: "", step: 1, each: 0.5 }] },
];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
function recipe(r: R, l: number): RecipeP {
  const pairs: [number, number][][] = [
    [[2, 4], [2, 6], [3, 6]],
    [[2, 6], [2, 8], [3, 9], [4, 8]],
    [[4, 6], [2, 3], [4, 12], [6, 9]],
    [[4, 6], [4, 10], [2, 5], [6, 9], [6, 4]],
    [[4, 10], [6, 9], [6, 4], [8, 12], [10, 4]],
  ];
  const [serves, cook] = pick(r, pairs[l - 1]);
  const D = pick(r, DISHES);
  // Every new amount must be a whole number. At levels 1-2 the amount for one person is whole too;
  // from level 3 it isn't (6 eggs for 4 people), so you have to think in groups, not just "per person".
  const q = l <= 2 ? serves : serves / gcd(serves, cook);
  let lines: RecipeLine[] = [];
  for (let tries = 0; tries < 50; tries++) {
    lines = shuffle(r, D.lines).slice(0, l <= 2 ? 2 : 3).map((x) => {
      const unit = q * x.step;
      const amount = Math.max(unit, Math.round((x.each * serves) / unit) * unit + (l >= 3 ? pick(r, [0, unit]) : 0));
      return { name: x.name, img: x.img, amount, unit: x.unit };
    });
    if (l <= 2 || q === 1 || q === serves || lines.some((x) => x.amount % serves !== 0)) break;
  }
  return { dish: D.dish, serves, cook, lines, ...coach(`Recipe for ${serves} people, cooking for ${cook}: scale every ingredient.`,
    [l <= 2 ? "How much is needed for just 1 person?" : `What's a group size that goes into both ${serves} and ${cook}? How much does that group need?`, `Then make it for ${cook}. Every ingredient changes in the same way.`, cook < serves ? "Fewer people means less of everything." : "Half of an amount is a good stepping stone."],
    "How did you work out the new amounts?", lines.map((x) => (x.amount * cook) / serves)) };
}

export const PROBLEMS = { picnic, bus, fence, save, party, recipe };
