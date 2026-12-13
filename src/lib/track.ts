"use client";
// Anonymous usage counts for the website, through Vercel Web Analytics (no cookies, no user IDs).
// Rules, because this is a kids app (COPPA, India's DPDP): never send a nickname, badge, family code,
// free text or anything that could pick out a child. Only game ids, levels, counts and outcomes.
// Vercel Pro keeps at most 2 properties per event, so every event sends 2 or fewer.
// Only builds made on Vercel send anything (see next.config.ts): the Android and iOS apps,
// local runs and tests send nothing.
import { track as send } from "@vercel/analytics";

export const ANALYTICS_ON = process.env.NEXT_PUBLIC_ANALYTICS === "1";

type Events = {
  "Age picked": { age: number };
  "Visit started": { visit: number };
  "Visit finished": { visit: number; rooms: number };
  "Game started": { game: string; level: number };
  "Game finished": { game: string; outcome: "solved" | "solved with hints" | "not solved" };
  "Shuffle started": { room: string };
  "Shuffle stopped": { played: number; solved: number };
};

export function track<K extends keyof Events>(name: K, props: Events[K]) {
  if (!ANALYTICS_ON) return;
  try {
    send(name, props);
  } catch {
    // Analytics must never break a game.
  }
}

export const outcome = (r: { good: boolean; clues: number }): Events["Game finished"]["outcome"] =>
  !r.good ? "not solved" : r.clues > 0 ? "solved with hints" : "solved";
