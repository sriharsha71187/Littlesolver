// Every game in the museum, by room. Each room has a pool; the daily floor walks through each pool
// in a shuffled order (a new shuffle every lap), so a room shows a different game each time it opens.
import type { GalleryId } from "./daily";
import { rng, shuffle } from "./rand";

export type GameInfo = { id: string; name: string; room: GalleryId; img: string; line: string; isNew?: boolean };

const g = (room: GalleryId, list: [string, string, string, string][], isNew = false): GameInfo[] =>
  list.map(([id, name, img, line]) => ({ id, name, room, img, line, isNew }));

export const GAMES: GameInfo[] = [
  ...g("warm", [["jar", "Guess the jar", "magnifier", "Estimate it"], ["tray", "The busy tray", "seedling", "Estimate it"]]),
  ...g("warm", [
    ["line", "Where does it go?", "compass", "Find the spot on the line"],
    ["ribbon", "How long is the ribbon?", "paperclip", "Measure with your eyes"],
    ["flash", "Quick look", "glowing-star", "How many did you see?"],
    ["fill", "Fill the glass", "droplet", "Pour to just the right level"],
  ], true),
  ...g("core", [["shares", "Fair shares", "pizza", "Share it fairly"], ["balance", "Level the scale", "balance-scale", "Balance it"]]),
  ...g("core", [
    ["target", "Make the number", "dice", "Hit the target number"],
    ["coins", "Pay exactly", "coin", "The right coins, no change"],
    ["wall", "The number wall", "puzzle", "Each brick adds the two below"],
    ["frog", "Frog hops", "frog", "Reach the lily pad"],
  ], true),
  ...g("logic", [["rules", "The rule machine", "gear", "Crack the rule"], ["pets", "Who has which pet?", "dog", "Use the clues"]]),
  ...g("logic", [
    ["garden", "Garden rows", "herb", "One of each in every row"],
    ["lights", "Switch them on", "light-bulb", "Light every bulb"],
    ["sequence", "What comes next?", "star", "Find the pattern"],
    ["heavy", "Lightest to heaviest", "balance-scale", "Read the scales"],
  ], true),
  ...g("space", [["crate", "Pack the crate", "basket", "No gaps allowed"]]),
  ...g("space", [
    ["mirror", "Mirror it", "crown", "Finish the picture"],
    ["turn", "Turn it", "kite", "Turn the shape in your head"],
    ["route", "Robot route", "robot", "Program the path"],
    ["cubes", "Count the cubes", "dice", "Count the ones you can't see"],
  ], true),
  ...g("memory", [["path", "Remember the path", "brain", "Watch, then repeat"]]),
  ...g("memory", [
    ["missing", "What's missing?", "magnifier", "Spot what went away"],
    ["pairs", "Find the pairs", "teddy-bear", "Remember where they hide"],
    ["places", "Put them back", "basket", "Remember where things were"],
    ["echo", "Number echo", "bell", "Hold the numbers in your head"],
  ], true),
  ...g("attention", [["spot", "Find them all", "fish", "Don't miss one"]]),
  ...g("attention", [
    ["changes", "Spot the changes", "magnifier", "Look twice"],
    ["ink", "Say the colour", "crayon", "Don't read, look"],
    ["switch", "Rule switch", "light-bulb", "Watch the colour, switch the rule"],
    ["trail", "Join the dots", "kite", "In order, fast and careful"],
  ], true),
  ...g("world", [["melt", "The melting race", "ice-cube", "Which melts first?"], ["dry", "The drying race", "droplet", "Which dries first?"], ["sprout", "The sprouting race", "seedling", "Which sprouts first?"]]),
  ...g("world", [
    ["float", "Sink or float", "duck", "Guess, then test"],
    ["shadow", "Shadow catcher", "sun", "Move the sun"],
    ["chain", "Who eats whom?", "fox", "Build a food chain"],
    ["ramp", "Ramp roll", "car", "Park the car on the spot"],
  ], true),
  ...g("ai", [["plan", "Who should do it?", "robot", "Me, AI or a grown-up?"], ["ask", "Ask it well", "speech-balloon", "Get AI to draw it"]]),
  ...g("ai", [
    ["teach", "Teach the robot", "robot", "AI learns from your examples"],
    ["chef", "Robot chef", "bread", "Give exact instructions"],
    ["isai", "Spot the AI", "light-bulb", "Which things use AI?"],
    ["share", "Safe to share?", "key", "What to tell a chatbot"],
  ], true),
];

export const GAME: Record<string, GameInfo> = Object.fromEntries(GAMES.map((x) => [x.id, x]));
export const poolOf = (room: GalleryId) => GAMES.filter((x) => x.room === room);

// The game shown in a room on a given day: walk the room's pool in a seeded shuffle, one step per day.
export function gameFor(room: GalleryId, dayNo: number): string {
  const pool = poolOf(room).map((x) => x.id);
  const lap = Math.floor(dayNo / pool.length);
  return shuffle(rng(`${room}:lap:${lap}`), pool)[dayNo % pool.length];
}
