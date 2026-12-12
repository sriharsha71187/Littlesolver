// A nickname and a badge, kept on this device only. No accounts, no email (COPPA).
import { changed } from "./storage";
import { startLevels, type Levels } from "./daily";
import { loadLog, today, type DayLog } from "./progress";

export type Profile = { name: string; badge: string; since: string; age: number; levels: Levels };
const KEY = "littlesolver.profile.v1";

export const BADGES = [
  { id: "compass", label: "Compass" },
  { id: "rocket", label: "Rocket" },
  { id: "magnet", label: "Magnet" },
  { id: "test-tube", label: "Test tube" },
  { id: "globe", label: "Globe" },
  { id: "seedling", label: "Seedling" },
  { id: "light-bulb", label: "Light bulb" },
  { id: "robot", label: "Robot" },
];

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Profile>;
    const age = p.age ?? 9;
    return { name: p.name ?? "Visitor", badge: p.badge ?? "compass", since: p.since ?? today(), age, levels: { ...startLevels(age), ...p.levels } };
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); changed(); } catch { /* optional */ }
}

export function clearProfile() {
  try { localStorage.removeItem(KEY); } catch { /* optional */ }
}

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// A visit counts once every room of the day is done. Older logs marked this with the lab wing.
export const finished = (d: DayLog) => Boolean(d.complete || d.lab);

export type Desk = {
  visits: number; streak: number; doneToday: boolean; startedToday: boolean;
  week: { label: string; date: string; visited: boolean; isToday: boolean }[];
  souvenirs: number; explained: number;
};

export function deskStats(): Desk {
  const log = loadLog();
  const done = new Set(log.filter(finished).map((d) => d.date));
  const t = today();
  const now = new Date();
  // Streak: consecutive finished days ending today, or yesterday if today is not done yet.
  let streak = 0;
  const cur = new Date(now);
  if (!done.has(t)) cur.setDate(cur.getDate() - 1);
  while (done.has(dayKey(cur))) { streak++; cur.setDate(cur.getDate() - 1); }
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    week.push({ label: d.toLocaleDateString("en-US", { weekday: "narrow" }), date: k, visited: done.has(k), isToday: i === 0 });
  }
  const todayLog = log.find((d) => d.date === t);
  return {
    visits: done.size, streak, doneToday: done.has(t), startedToday: Boolean(todayLog && !done.has(t)), week,
    souvenirs: done.size, explained: log.reduce((n, d) => n + (d.explained ?? 0), 0),
  };
}
