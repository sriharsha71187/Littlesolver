// Checks a usage event from the Android app before /api/track passes it on (see src/lib/track.ts).
// A known name, exactly the known property names, and values that can only be game ids, small
// numbers or fixed words. Anything else is dropped, so free text, a nickname, badge, family code or
// device ID can't get through.
import { GAME } from "./catalog";
import { ROOMS } from "./daily";
import { LAB_KEYS } from "./labs";

type Check = (v: unknown) => boolean;
const int = (lo: number, hi: number): Check => (v) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const oneOf = (list: readonly string[]): Check => (v) => typeof v === "string" && list.includes(v);
const game: Check = (v) => typeof v === "string" && (Object.hasOwn(GAME, v) || LAB_KEYS.has(v));

const EVENTS: Record<string, Record<string, Check>> = {
  "App opened": {},
  "Age picked": { age: int(7, 14) },
  "Day started": { day: int(1, 10000) },
  "Day finished": { day: int(1, 10000), games: int(0, 50) },
  "Game started": { game, level: int(1, 5) },
  "Game finished": { game, outcome: oneOf(["solved", "solved with hints", "not solved"]) },
  "Shuffle started": { room: oneOf(["all", ...ROOMS]) },
  "Shuffle stopped": { played: int(0, 10000), solved: int(0, 10000) },
};

export function clean(body: unknown): { name: string; props: Record<string, string | number> } | null {
  if (!body || typeof body !== "object") return null;
  const { name, props } = body as { name?: unknown; props?: unknown };
  if (typeof name !== "string" || !Object.hasOwn(EVENTS, name)) return null;
  const rules = EVENTS[name];
  const given = props && typeof props === "object" ? (props as Record<string, unknown>) : {};
  const keys = Object.keys(given);
  if (keys.length !== Object.keys(rules).length || !keys.every((k) => Object.hasOwn(rules, k) && rules[k](given[k]))) return null;
  return { name, props: given as Record<string, string | number> };
}
